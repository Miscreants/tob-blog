---
title: "High-fidelity build instrumentation with blight"
description: "TL;DR: We’re open-sourcing a new framework, blight, for painlessly wrapping and instrumenting C and C++ build tools. We’re already using it on our research projects, and have included a set of useful actions."
type: post
location: compilers
alsoIn: []
authors: ["William Woodruff"]
date: 2020-11-25
image: ../../assets/og/high-fidelity-build-instrumentation-with-blight.png
featured: false
---

**TL;DR:** We’re open-sourcing a new framework, [`blight`](https://github.com/trailofbits/blight), for painlessly wrapping and instrumenting C and C++ build tools. We’re already using it on our research projects, and have included a set of [useful actions](https://trailofbits.github.io/blight/actions/index.html). You can [use it today](https://github.com/trailofbits/blight#blight) for your own measurement and instrumentation needs:

![Terminal showing the commands pip install blight and blight-env](../../assets/posts/high-fidelity-build-instrumentation-with-blight/bf84be3f7281b86b55f140a2e0660259-hu-9cd906758ba967a4.webp)

## Why would you ever want to wrap a build tool?

As engineers, we tend to treat our build tools as monoliths: `gcc`, `clang++`, et al. are black boxes that we shove inputs into and get outputs out of.

We then encapsulate our build tools in even higher-level build systems ([Make](https://www.gnu.org/software/make/manual/make.html), [Ninja](https://ninja-build.org/)) or build system generators ([CMake](https://cmake.org/)) to spare ourselves the normal hassles of C and C++ compilation: linking individual outputs together, maintaining consistent flags between invocations, supplying the correct linker and including directories, etc.

This all works well enough for everyday development, but falls short for a few specific use cases. We’ll cover some of them below.

### Caching

Most build systems have their own caches and intermediate management mechanisms (with [varying degrees](https://apenwarr.ca/log/20181113) of soundness). What normal build systems *can’t* do is cache intermediates between *separate* projects: Each project’s build is hermetic, even when two projects build nearly identical source dependencies.

That’s where tools like [`ccache`](https://ccache.dev/) and [`sccache`](https://github.com/mozilla/sccache) come in: both supply a global intermediate cache by wrapping individual build tools and diverting from a normal tool invocation if a particular input’s output already exists[<sup>1</sup>](#fn1).

### Static analysis

Modern C and C++ compilers support a variety of language standards, as well as customization flags for allowing or disallowing language features. Static analysis tools like [`clang-tidy`](https://clang.llvm.org/extra/clang-tidy/) need to be at least partially aware of these parameters to provide accurate results; for instance, they shouldn’t be recommending `snprintf` for versions of C prior to C99. Consequently, these tools need an accurate record of *how* the program was compiled.

`clang-tidy` and a few other tools support a [Compilation Database](https://clang.llvm.org/docs/JSONCompilationDatabase.html) format, which is essentially just a JSON-formatted array of “command objects,” each of contains the command-line, working directory, and other metadata associated with a build tool invocation. CMake knows how to generate these databases when using its Make generator; there’s also a tool called [Bear](https://github.com/rizsotto/Bear) that does the same through some `LD_PRELOAD` trickery.

Similarly: LLVM is a popular static analysis target, but it can be difficult to generically instrument pre-existing build systems to emit a single LLVM IR module (or individual bitcode units) in lieu of a single executable or object intermediates. Build tool wrappers like [WLLVM](https://github.com/travitch/whole-program-llvm) and [GLLVM](https://github.com/SRI-CSL/gllvm) exist for precisely this purpose.

### Performance profiling

C and C++ builds get complicated quickly. They also tend to accumulate compilation performance issues over time:

-   Expensive standard headers (like `<regex>`) get introduced and included in common headers, bloating compilation times for individual translation units.
-   Programmers get clever and write complex templates and/or recursive macros, both of which are traditional sore points in compiler performance.
-   Performance-aiding patterns (like forward declarations) erode as abstractions break.

To fix these performance problems, we’d like to time each individual tool invocation and look for sore points. Even better, we’d like to *inject* additional profiling flags, like [`-ftime-report`](https://aras-p.info/blog/2019/01/12/Investigating-compile-times-and-Clang-ftime-report/), into each invocation without having to fuss with the build system too much. Some build systems allow the former by setting `CC=time cc` or similar, but this [gets hairy](https://stackoverflow.com/questions/5962285/cmake-compilation-statistics) with multiple build systems tied together. The latter is easy enough to do by modifying `CFLAGS` in Make or [`add_compile_options`](https://cmake.org/cmake/help/latest/command/add_compile_options.html) /[`target_compile_options`](https://cmake.org/cmake/help/latest/command/target_compile_options.html) in CMake, but becomes similarly complicated when build systems are chained together or invoke each other.

### Build and release assurance

C and C++ are complex languages that are [hard, if not impossible, to write safe code in](https://robert.ocallahan.org/2017/07/confession-of-cc-programmer.html).

To protect us, we have our compilers add mitigations (ASLR, W^X, Control Flow Integrity) and additional instrumentation ([ASan](https://clang.llvm.org/docs/AddressSanitizer.html), [MSan](https://clang.llvm.org/docs/MemorySanitizer.html), [UBSan](https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html)).

Unfortunately, build complexity gets in our way once again: when stitching multiple builds together, it’s easy to accidentally drop (or incorrectly add, for release configurations) our hardening flags[<sup>2</sup>](#fn2). So, we’d like a way to predicate a particular build’s success or failure on the presence (or absence) of our desired flags, no matter how many nested build systems we invoke. That means injecting and/or removing flags just like with performance profiling, so wrapping is once again an appealing solution.

## Build tools are a mess

We’ve come up with some potential use cases for a build tool wrapper. We’ve also seen that a *useful* build tool wrapper is one that knows a decent bit about the *command-line syntax* of the tool that it’s wrapping: how to reliably extract its inputs and outputs, as well as correctly model a number of flags and options that change the tool’s behavior.

Unfortunately, this is easier said than done:

-   GCC, historically the dominant open-source C and C++ compiler, has [thousands of command-line options](https://gcc.gnu.org/onlinedocs/gcc/Option-Index.html), including hundreds of OS- and CPU-specific options that can affect code generation and linkage in subtle ways. Also, because nothing in life should be easy, the GCC frontends have no less than *four* different syntaxes for an option that takes a value:
    
    -   `-oVALUE` (examples: `-O{,0,1,2,3}`, `-ooutput.o`, `-Ipath`)
    -   `-flag VALUE` (examples: `-o output.o`, `-x c++`)
    -   `-flag=VALUE` (examples: `-fuse-ld=gold`, `-Wno-error=switch`, `-std=c99`)
    -   `-Wx,VALUE` (examples: `-Wl,--start-group`, `-Wl,-ereal_main`)
    
    Some of these overlap consistently, while others only overlap in a few select cases. It’s up to the tool wrapper to handle each, at least to the extent required by the wrapper’s expected functionality.
    
-   Clang, the (relative) newcomer, makes a [strong effort](https://clang.llvm.org/docs/DriverInternals.html#gcc-compatibility) to be compatible with the `gcc` and `g++` compiler frontends. To that end, *most* of the options that need to be modeled for correctly wrapping GCC frontends are the same for the Clang frontends. That being said, `clang` and `clang++` add their *own* options, some of which overlap in functionality with the common GCC ones. By way of example: The `clang` and `clang++` frontends support `-Oz` for aggressive code size optimization beyond the (GCC-supported) `-Os`.
    
-   Finally, the weird ones: There’s Intel’s [ICC](https://en.wikipedia.org/wiki/Intel_C%2B%2B_Compiler), which apparently likewise [makes an effort](https://software.intel.com/sites/default/files/m/d/4/1/d/8/icc.txt) to be GCC-compatible. And then there’s Microsoft’s [`cl.exe`](https://docs.microsoft.com/en-us/cpp/build/reference/compiler-options?view=msvc-160) frontend for MSVC which, to the best of my understanding, is functionally incompatible[<sup>3</sup>](#fn3).
    

Closer inspection also reveals a few falsehoods that programmers frequently believe about their C and C++ compilers:

### *“Compilers only take one input at a time!”*

This is admittedly less believed: Most C and C++ programmers realize early on that these invocations…

```bash
cc -c -o foo.o foo.c
cc -c -o bar.o bar.c
cc -c -o baz.o baz.c
cc -o quux foo.o bar.o baz.o
```

…can be replaced with:

```bash
cc -o quux foo.c bar.c baz.c
```

This is nice for quickly building things on the command-line, but is less fruitful to cache (we no longer have individual intermediate objects) and is harder for a build tool wrapper to model (we have to suss out the inputs, even when interspersed with other compiler flags).

### *“Compilers only produce one output at a time!”*

Similar to the above: C and C++ compilers will happily produce a single intermediate output for every input, as long as you don’t explicitly ask them for a single executable output via `-o`:

```bash
cc -c foo.c bar.c baz.c
```

…produces `foo.o`, `bar.o`, and `baz.o`. This is once again nice for caching, but with a small bit of extra work. To correctly cache each output, we need to transform each input’s filename into the appropriate implicit output name. This *ought* to be as simple as replacing the source extension with `.o`, but it isn’t guaranteed:

-   Windows hosts (among others) use `.obj` rather than `.o`. Annoying.
-   As we’ll see, not all source inputs are required to have an extension.

Yet more work for our tool wrapper.

### *“cc only compiles C sources and c++ only compiles C++ sources!”*

This is a popular misconception: that `cc` and `c++` (or `gcc` and `g++`, or …) are *completely different* programs that happen to share a great deal of command-line functionality.

In reality, even if they’re separate binaries, they’re usually just thin shims over a common compiler frontend. In particular, `c++` corresponds to `cc -x c++` and `cc` corresponds to `c++ -x c`:

```bash
# compile a C++ program using cc
cc -x c++ -c -o foo.o foo.cpp
```

The `-x <language>` option enables one particularly ~annoying~ useful feature: being able to compile files as a particular language even if their suffix doesn’t match. This comes in handy when doing, say, code generation:

```bash
# promise the compiler that junk.gen is actually a C source file
cc -x c junk.gen
```

### *“Compilers only compile one language at a time!”*

Even with the above, programmers assume that each input to the compiler frontend has to be of the same language, i.e., that you can’t mix C and C++ sources in the same invocation. But this just isn’t true:

```bash
# compile a C source and a C++ source into their respective object files
cc -c -x c foo.c -x c++ bar.cpp
```

You don’t even need the `-x <language>` modifiers when the frontend understands the file suffixes, as it does for `.c` and `.cpp`:

```bash
# identical to the above
cc -c foo.c bar.cpp
```

### Not every build tool is a compiler frontend

We’ve omitted a critical fact above: Not every build tool shares the *general* syntax of the C and C++ compiler frontends. Indeed, there are five different groups of tools that we’re interested in:

-   “Compiler tools” like `cc` and `c++`, normally overriden with `CC` and `CXX`. We’re focusing our efforts on C and C++ for the time being; it’s common to see similar variables for Go (`GO`), Rust (`RUSTC`), and so forth.
-   The C preprocessor (`cpp`), normally overriden with `CPP`. Most builds invoke the C preprocessor through the compiler frontend, but some invoke it directly.
-   The system linker (`ld`), normally overriden with `LD`. Like the preprocessor, the linker is normally interacted with through the frontend, but occasionally makes an appearance of its own when dealing with custom toolchains and [linker scripts](https://sourceware.org/binutils/docs/ld/Scripts.html).
-   The system assembler (`as`), normally overriden with `AS`. Can be used via the frontend like the preprocessor and linker, but is also seen independently.
-   The system archiver (`ar`), normally overriden with `AR`. Unlike the last three, the archiver is **not** integrated into the compiler frontend for, e.g., static library construction; users are expected to invoke it directly.

## blight’s architecture

![Diagram of the blight.action.Action class hierarchy, showing which blight.tool class each blight.action class runs](../../assets/posts/high-fidelity-build-instrumentation-with-blight/0de2bab933dd586904741cf9f8e22123-hu-3a5f0afb40b14eda.webp)

We’ve seen some of the complexities that arise when wrapping and accurately modeling the behavior of a build tool. So now let’s take a look at how `blight` mitigates those complexities.

Like most (all?) build tool wrappers, `blight`’s wrappers take the place of their wrapped counterparts. For example, to run a build with `blight`’s C compiler wrapper:

```bash
# -e tells make to always give CC from the environment precedence
CC=blight-cc make -e
```

Setting each `CC`, `CXX`, etc. manually is tedious and error-prone, so the `blight` CLI provides a bit of shell code generation magic to automate the process:

```bash
# --guess-wrapped searches the $PATH to find a suitable tool to wrap
eval "$(blight-env --guess-wrapped)"
make -e
```

Under the hood, each `blight` wrapper corresponds to a concrete subclass of `Tool` (e.g., `blight.tool.AS` for the assembler), each of which has at least the following:

-   The argument vector (`args`) that the wrapped tool will be run with.
-   The working directory (`cwd`) that the wrapped tool will be run from.
-   A list of `Action`s, each of which can register two separate events on each tool run:
    -   `before_run(tool)`—Run before each tool invocation.
    -   `after_run(tool)`—Run after each *successful* tool invocation.

Individual subclasses of `Tool` are specialized using a mixin pattern. For example, `blight.tool.CC`…

[![Python source defining the CC class as a specialization of CompilerTool](../../assets/posts/high-fidelity-build-instrumentation-with-blight/2a7947945a51b157e7b200073f5a81a0-hu-a49fe3ad854eda7d.webp)](https://github.com/trailofbits/blight/blob/f2fe09712d3cf015a2bcd212ce15b4ce4dd76a2f/src/blight/tool.py#L664-L670)

…specializes `CompilerTool`, which is a doozy of mixins:

[![Python source defining the CompilerTool class and its mixins](../../assets/posts/high-fidelity-build-instrumentation-with-blight/aa2e99da6c67775b8bd5b6d78a7bb92f-hu-53dc5cc93e8aeabf.webp)](https://github.com/trailofbits/blight/blob/f2fe09712d3cf015a2bcd212ce15b4ce4dd76a2f/src/blight/tool.py#L576-L661)

Each mixin, in turn, provides some modeled functionality common between one or more tools.

`ResponseFileMixin`, for example, specializes the behavior of `Tool.args` for tools that support the `@file` syntax for supplying additional arguments via an on-disk file (in particular, `CC`, `CXX`, and `LD`):

[![Python source defining the ResponseFileMixin class](../../assets/posts/high-fidelity-build-instrumentation-with-blight/5ecd4bd1f8459850d16c9b55582ecf96-hu-639bc1073848b4bb.webp)](https://github.com/trailofbits/blight/blob/f2fe09712d3cf015a2bcd212ce15b4ce4dd76a2f/src/blight/tool.py#L408-L467)

Other mixins make heavy use of Python 3’s `Enum` class to strictly model the expected behavior of common tool flags, like `-std=STANDARD`…

![Python source defining the StdMixin class](../../assets/posts/high-fidelity-build-instrumentation-with-blight/410eeeb19b9246840d9902a5dc97c1b4-hu-73ccdba8de54ccb8.webp)

…where `Std`:

![Python source defining the Std enum listing supported language standards](../../assets/posts/high-fidelity-build-instrumentation-with-blight/d0b0495ff5977c7a9b79909a34bce113-hu-5819e0bf952b1554.webp)

### Taking action

By default, `blight` does absolutely nothing: it’s just a framework for wrapping build tools. The magic happens when we begin to inject **actions** before and after each tool invocation.

Internally, the actions API mirrors the tool API: Each tool has a corresponding class under `blight.action` (e.g., `CC` → `CCAction`):

![Diagram of the blight.action.Action class hierarchy, showing which blight.tool class each blight.action class runs](../../assets/posts/high-fidelity-build-instrumentation-with-blight/0de2bab933dd586904741cf9f8e22123-hu-3a5f0afb40b14eda.webp)

To add an action, you just specify its name in the `BLIGHT_ACTIONS` environment variable. Multiple actions can be specified with `:` as the delimiter, and will be executed in a left-to-right order. Only actions that “match” a particular tool are run, meaning that an action with `CCAction` as its parent will **never** (incorrectly) run on a `CXX` invocation.

To bring the concepts home, here’s `blight` running with two stock actions: `IgnoreWerror` and `InjectFlags`:

![Shell commands setting BLIGHT\_ACTIONS to IgnoreWerror:InjectFlags and configuring InjectFlags before running make](../../assets/posts/high-fidelity-build-instrumentation-with-blight/1680d9cee306e36848d3dbe82aaa8a51-hu-42badd4431717c0e.webp)

In this case, `IgnoreWerror` strips any instances of –`Werror` that it sees in compiler tools (i.e., CC and CXX), while `InjectFlags` injects a configurable set of arguments via a set of nested variables. We’ll see how that configuration works in a bit.

For example, here’s `InjectFlags`:

[![Python source defining the InjectFlags action, which injects CFLAGS, CXXFLAGS, and CPPFLAGS from its configuration](../../assets/posts/high-fidelity-build-instrumentation-with-blight/0c5ed229e9d097fb397d6e7fadb197a9-hu-97f09ffe3c950fd8.webp)](https://github.com/trailofbits/blight/blob/f2fe09712d3cf015a2bcd212ce15b4ce4dd76a2f/src/blight/actions/inject_flags.py)

In particular, note that `InjectFlags` is a `CompilerAction`, meaning that its events (in this case, just `before_run`) are *only* executed if the underlying tool is `CC` or `CXX`.

### Writing and configuring your own actions

Writing a new action is straightforward: They live in the `blight.actions` module, and all inherit from one of the specializations of `blight.action.Action`.

For example, here’s an action that prints a friendly message before and after every invocation of `tool.AS` (i.e., the standard assembler)…

![Python source defining the SayHello action, which prints a message before and after running the assembler](../../assets/posts/high-fidelity-build-instrumentation-with-blight/8f8e4e1e049890d6c84cbd2e69ab9687-hu-5f81ce67486813ed.webp)

…and `blight` will take care of the rest—all you need to do is specify `SayHello` in `BLIGHT_ACTIONS`!

#### Configuration

What about actions that need to be configured, such as a configurable output file?

Remember the `InjectFlags` action above: Every loaded action can opt to receive configuration settings via the `self._config` dictionary, which the action API parses behind the scenes from `BLIGHT_ACTION_ACTIONNAME` where `ACTIONNAME` is the uppercase form of the actual action name.

How is that environment variable parsed? Very simply:

[![Python source parsing the BLIGHT\_ACTION\_ACTIONNAME environment variable into a configuration dictionary](../../assets/posts/high-fidelity-build-instrumentation-with-blight/46342f0bd57fb3496e8ee285d662a31c-hu-f5425f86888a9e63.webp)](https://github.com/trailofbits/blight/blob/f2fe09712d3cf015a2bcd212ce15b4ce4dd76a2f/src/blight/util.py#L160-L165)

Spelled out, the configuration string is split according to shell lexing rules, and then once again split from `KEY=VALUE` pairs.

This should be a suitable base for most configuration needs. However, because `blight`’s actions are just plain old Python classes, they can implement their own configuration approaches as desired.

## A new paradigm for build instrumentation

`blight` is the substrate for a new generation of build wrapping and instrumentation tools. Instead of modeling the vagaries of a variety of tool CLIs themselves, new wrapping tools can rely on `blight` to get the modeling right and get directly to their actual tasks.

Some ideas that we’ve had during `blight`’s development:

-   An action that provides real-time build statistics via [WebSockets](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API), allowing developers to track the progress of arbitrary builds.
-   A rewrite of tools like WLLVM and GLLVM, enabling higher-fidelity tracking of troublesome edge cases (e.g., in-tree assembly files and builds that generate explicit assembly intermediates).
-   A feedback mechanism for trying performance options. Choosing between optimization flags can be fraught, so a `blight` action that parametrizes builds across a matrix of potential options could help engineers select the appropriate flags for their projects.

We’ve already written [some actions](https://trailofbits.github.io/blight/blight/actions.html) for our own use cases, but we believe `blight` can be useful to the wider build tooling and instrumentation communities. If you’re interested in working with us on it or porting your existing tools to `blight`’s framework, [contact us](https://www.trailofbits.com/contact/)!

---

[^1]: This, it turns out, is nontrivial: Compilation flags can affect the ABI, so a sound compilation cache must correctly model the various flags passed to the compiler and only hit the intermediate cache if two (likely different) sets of flags from separate invocations are not incompatible.[↩︎](#fnref1)
[^2]: Another use case: Companies usually want to strip their application binaries of all symbol and debug information before release, to hamper reverse engineering. Doing so is usually part of a release checklist and *should* be enforced by the build system, and yet companies [repeatedly](https://kobyk.wordpress.com/2008/10/29/oops-microsoft-private-symbols-accidently-leaked-in-visual-studio-2010-ctp-vm-image/) [manage](https://www.retroreversing.com/xbox-game-debug-symbols) to leak debug and symbol information. A build tool wrapper could provide another layer of assurance.[↩︎](#fnref2)
[^3]: In a rare divergence for Microsoft, `cl.exe` *does* allow you to use `-opt` instead of `/opt` for all command-line options. Unfortunately, most of `cl.exe`’s options bear no resemblance to GCC or Clang’s, so it doesn’t make much of a difference.[↩︎](#fnref3)
