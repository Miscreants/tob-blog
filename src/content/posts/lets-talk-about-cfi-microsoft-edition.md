---
title: "Let’s talk about CFI: Microsoft Edition"
description: "We’re back with our promised second installment discussing control flow integrity. This time, we will talk about Microsoft’s implementation of control flow integrity. As a reminder, control flow integrity, or CFI, is an exploit mitigation technique that prevents bugs from turning into exploits."
type: post
location: compilers
alsoIn: [vulnerabilities/exploits, vulnerabilities/mitigations]
authors: ["Artem Dinaburg"]
date: 2016-12-27
image: ../../assets/og/lets-talk-about-cfi-microsoft-edition.png
featured: false
---

We’re back with our promised second installment discussing control flow integrity. This time, we will talk about Microsoft’s implementation of control flow integrity. As a reminder, control flow integrity, or CFI, is an exploit mitigation technique that prevents bugs from turning into exploits. For a more detailed explanation, please read the [first post in this series](/compilers/lets-talk-about-cfi-clang-edition/).

[Security researchers should study products that people use](/vulnerabilities/exploits/closing-the-windows-gap/), and Microsoft has an overwhelming share of the desktop computing market. New anti-exploitation measures in Windows and Visual Studio are a big deal. These can and do directly impact a very large number of people.

For the impatient who want to know about control flow guard right now: add `/guard:cf` to both your compiler and linker flags, and take a look at [our examples showing what CFG does and does not do](https://github.com/trailofbits/cfg-showcase).

## Microsoft’s CFI

Microsoft’s implementation of CFI is called Control Flow Guard (CFG), and it requires both operating system and compiler support. The minimum supported operating system is Windows 8.1 Update 3 and the minimum compiler version is Visual Studio 2015 (VS2015 Update 3 is recommended). All the examples in this blog post use Visual Studio 2015 and Windows 10 on x86-64.

Control Flow Guard is very well documented — there is an [official documentation page](https://msdn.microsoft.com/en-us/library/windows/desktop/mt637065\(v=vs.85\).aspx), the [documentation for the compiler option](https://msdn.microsoft.com/en-us/library/dn919635.aspx), and even a [blog post from when the feature was in development](https://blogs.msdn.microsoft.com/vcblog/2014/12/08/visual-studio-2015-preview-work-in-progress-security-feature/). CFG is a very straightforward implementation of CFI:

-   First, the compiler identifies all indirect branches in a program
-   Next, it determines which branches must be protected. For instance, indirect branches that have a statically identifiable target don’t need CFI checks.
-   Finally, the compiler inserts lightweight checks at potentially vulnerable branches to ensure the branch target is a valid destination.

As in the previous blog post, we will not explore the technical implementation of CFG. There is already plenty of excellent literature on the subject. Instead this blog post will focus on how to use CFG in your programs, and show what CFG does and does not protect. However, we will mention some important differences between CFG and Clang’s CFI implementation.

## Comparing CFG with Clang’s CFI

This comparison is meant to show the differences between how each implementation translates theoretical ideas behind control flow integrity into shipping application protection mechanisms. Neither implementation is better or worse than the other; they target different software ecosystems. Each works within real-world constraints (e.g. source availability, performance, ease of use, API/ABI stability, backwards compatibility, etc.) to achieve meaningful software protection.

### What’s protected?

Programs protected with Microsoft’s CFG or Clang’s CFI execute lightweight checks before indirect control flow transfers. The check validates that the target of the flow belongs to a pre-determined set of valid targets.

Windows programs have many indirect calls that cannot be hijacked. For instance, API calls are performed via an [indirect call through the IAT](https://msdn.microsoft.com/en-us/library/ms809762.aspx), which is set to read-only after program load. The Visual Studio compiler safely omits CFG checks for these calls.

Clang’s CFI also includes checks that are not exactly CFI related, such as runtime validation of pointer casts. See the [previous blog post](/compilers/lets-talk-about-cfi-clang-edition/) for more details and examples.

### What is a valid target?

Control Flow Guard has a single per-process mapping of all valid control flow targets. Anything in the mapping is considered a valid target (Figure 1b). CFG provides a way to adjust the valid target map at runtime, via the the aptly named [`SetProcessValidCallTargets`](https://msdn.microsoft.com/en-us/library/windows/desktop/dn934202\(v=vs.85\).aspx) API. This is especially helpful when dealing with JITted code or manually loading dynamic libraries.

CFG also provides three compiler directives that control CFG behavior in a specified method. These directives are defined in [ntdef.h in the Windows SDK](http://www.codemachine.com/downloads/win10/ntdef.h), but not well documented. We would like to thank Matt Miller from Microsoft for explaining what they do:

-   [`__declspec(guard(ignore))`](https://github.com/Microsoft/ChakraCore/blob/master/lib/Backend/JnHelperMethod.cpp#L164-L168) will disable CFG checks for all indirect calls inside a method, and ignore any function pointers referenced in the method.
-   [`__declspec(guard(nocf))`](https://github.com/adobe/avmplus/blob/858d034a3bd3a54d9b70909386435cf4aec81d21/AVMPI/MMgcPortWin.cpp#L54-L75) will disable CFG checks for all indirect calls inside a method, but track any function pointers referenced in the method and add those functions to the valid destination map.
-   [`__declspec(guard(suppress))`](http://www.codemachine.com/downloads/win10/ntdef.h) will prevent an exported function from being a valid CFG destination. This is used to prevent security sensitive functions from being called indirectly (for instance, [`SetProcessValidCallTargets`](https://msdn.microsoft.com/en-us/library/windows/desktop/dn934202\(v=vs.85\).aspx) is protected in this way).

Clang’s CFI is more fine grained in its protection. The target of each indirect control flow transfer must match an expected type signature (Figure 1a). Depending on the options enabled, calls to class member functions are also verified to be within the proper class hierarchy. Effectively, there is a valid target mapping per type signature and per class hierarchy. The target sets are fixed at compile time and cannot be changed.

<table><tbody><tr><td colspan="2"><strong>Figure 1</strong>: Differences in the valid call targets for the <code>cfg_icall</code> example. The true valid destination is in green, and everything else is in red.</td></tr><tr><td><img loading="lazy" src="/posts/lets-talk-about-cfi-microsoft-edition/cf027a97e2dde15551b3102f36c2b5d3.png" alt="Valid destinations at the indirect call for Clang's CFI, listing only functions matching the expected signature"></td><td><img loading="lazy" src="/posts/lets-talk-about-cfi-microsoft-edition/a97f922d47fe26a8529717f84d02322d.png" alt="Valid destinations at the indirect call for CFG using Visual Studio 2015, listing every legal function entry point"></td></tr><tr><td>(a) Valid destinations at the indirect call for Clang’s CFI. Only functions matching the expected function signature are in the list.</td><td>(b) Valid destinations at the indirect call for CFG using Visual Studio 2015. Every legal function entry point is in the list.</td></tr></tbody></table>

### How is protection enforced?

Control Flow Guard splits enforcement duties between the compiler and the operating system. The compiler inserts the checks and provides an initial valid target set, and the operating system maintains the target set and verifies destinations.

Clang’s CFI does all enforcement at the compiler level; the operating system is not aware of CFI.

### What about dynamic libraries, JITed code, and other edge cases?

Control Flow Guard supports cross-library calls, but enforcement only occurs if the library is also compiled with Control Flow Guard. Dynamically generated code pages can be added to or excluded from the valid target map. External functions retrieved via [`GetProcAddress`](https://msdn.microsoft.com/en-us/library/windows/desktop/ms683212\(v=vs.85\).aspx) are always valid call targets\*.

Clang’s CFI supports cross-library calls via the `-fsanitize-cfi-cross-dso` flag. Both the library and the application must be compiled with this flag. As far as we can tell, dynamically generated code does not receive CFI protection. External functions retrieved via [`dlsym`](https://linux.die.net/man/3/dlsym) are automatically added as a valid target when `-fsanitize-cfi-cross-dso` is used, otherwise these calls trigger a CFI violation.

\* The exception to this rule are functions protected with `__declspec(guard(suppress))`. These functions **must** be linked via the import table or they will not be callable.

## Using CFI with Visual Studio 2015

Using control flow guard with Visual Studio is extremely simple. There is a [fantastic documentation page on the MSDN website](https://msdn.microsoft.com/en-us/library/windows/desktop/mt637065\(v=vs.85\).aspx) that describes how to enable CFG, both via the GUI and via the command line. The quick and summary: add `/guard:cf` to you compiler and linker flags. That’s it.

There are a few caveats, which are only applicable if you are going to dynamically adjust valid indirect call targets via [`SetProcessValidCallTargets`](https://msdn.microsoft.com/en-us/library/windows/desktop/dn934202\(v=vs.85\).aspx). First, you will need a [new-ish version of the Windows SDK](https://developer.microsoft.com/en-us/windows/downloads/windows-10-sdk). The version that came by default with our Visual Studio 2015 install didn’t have the proper definitions, we had to install the latest (as of this writing) version 10.0.14393.0. Second, you must [set the SDK to target Windows 10](https://msdn.microsoft.com/en-us/library/6sehtctf.aspx) ([`#define _WIN32_WINNT 0x0A00`](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_valid_targets.cpp#L1-L2)). Third, you must link with `mincore.lib`, as it includes the necessary import definitions.

## Control Flow Guard Examples

We have [created samples with specially crafted bugs](https://github.com/trailofbits/cfg-showcase) to show how to use CFG, and some errors CFG protects against. The bugs that these examples have are not statically identified by the compiler, but are detected at runtime by CFG. Where possible, we simulate potential malicious behavior that CFG would prevent, and which malicious behavior CFG would not prevent.

These CFG examples are modified from the Clang CFI examples to show the different meaning of a valid call destination between the two implementations. Each example builds two binaries, one with CFG (e.g. `cfg_icall.exe`) and one without CFG (e.g. `no_cfg_icall.exe`). These binaries are built from the same source, and used to illustrate CFG features and protections.

We have provided the following examples:

### cfg\_icall

[This CFG example](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_icall.cpp) is an analogue of the `cfi_icall` example from the Clang CFI blog post, but modified slightly to work with Visual Studio 2015 and Control Flow Guard. The example binary accepts a single command line argument, with the valid values being 0-3. Each value demonstrates different aspects of indirect call protection.

-   **Option 0** is a normal, valid indirect call that should always work. This should run properly under any CFI scheme.
-   **Option 1** is an invalid indirect call (the destination is read from outside array bounds), but the destination is a function with the same function signature as a valid call. This works under both Clang’s CFI and CFG, but it could fail under some future scheme.
-   **Option 2** is an invalid indirect call, and the destination is a valid function entry but with a signature different than the caller expects. This call fails under Clang’s CFI but works under CFG.
-   **Option 3** is an invalid indirect call to a destination that is an invalid function entry point. This should fail under any CFI scheme, and this call fails under Clang’s CFI and CFG.
-   **All other options** should point to uninitialized memory, and correctly fail for both tested CFI implementations.

### cfg\_vcall

[The `cfg_vcall`](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_vcall.cpp) example (derived from the `cfi_icall` example from the previous post) shows that virtual calls are protected by CFG, when the destination is not a valid entry point. The example shows two simulated bugs: the first bug is an invalid cast to simulate something like a type confusion vulnerability. This will fail under Clang’s CFI, but succeed under CFG. The second bug simulates a use-after-free or similar memory corruption, where the object pointer is replaced by an attacker-created object, with a function pointer that points to the middle of a function. The bad call is blocked by both Clang’s CFI and CFG.

![WinDbg debugger showing a Control Flow Guard violation](../../assets/posts/lets-talk-about-cfi-microsoft-edition/3fbea14c898ca18d2d9064fff4007d90-hu-9d52d0eff56e784e.webp)

*Figure 2: A Control Flow Guard violation as seen in WinDbg.*

### cfg\_valid\_targets

[This cfg\_valid\_targets example](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_valid_targets.cpp) is `cfg_icall` but modified to show how to use `SetProcessValidCallTargets`. The CFG bitmap is manually updated to remove `bad_int_arg` and `float_arg` from the valid call target list. Only option 0 will work; every other option will return a CFG error.

### cfg\_guard\_ignore

Control flow guard can be disabled for certain methods; [this cfg\_guard\_ignore example](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_guard_ignore.cpp) shows how to use the [`__declspec(guard(ignore))`](https://github.com/Microsoft/ChakraCore/blob/master/lib/Backend/JnHelperMethod.cpp#L164-L168) compiler directive to completely disable CFG inside the specified method.

### cfg\_guard\_nocf

Control flow guard can be partially disabled for certain methods; [this cfg\_guard\_nocf example](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_guard_nocf.cpp) shows how to use the [`__declspec(guard(nocf))`](https://github.com/adobe/avmplus/blob/858d034a3bd3a54d9b70909386435cf4aec81d21/AVMPI/MMgcPortWin.cpp#L54-L75) compiler directive to disable CFG for indirect calls in a specified method, but still enable CFG for any referenced function pointers. The example compares the effects of `__declspec(guard(nocf))` to `__declspec(guard(ignore))`.

### cfg\_guard\_suppress and cfg\_suppressed\_export

Sometimes a library has security sensitive methods that should never be called indirectly. The `__declspec(guard(suppress))` directive will prevent exported functions from being called via function pointer. These two examples work together to show how suppressed exports work. [Cfg\_suppressed\_export](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_suppressed_export.cpp) is a DLL with a suppressed export and a normal export. [Cfg\_guard\_suppress](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_guard_suppress.cpp) tries to call both exports via a pointer retrieved via `GetProcAddress`.

## All flows must end

Now that you know what Control Flow Guard is and how it can protect your applications, go turn it on for your software! [Enabling CFG is very simple](https://msdn.microsoft.com/en-us/library/windows/desktop/mt637065\(v=vs.85\).aspx), just add `/guard:cf` to your compiler and linker flags. To see real examples of how CFG can protect your software, take look at our [CFG examples showcase](https://github.com/trailofbits/cfg-showcase). We hope that Microsoft continues to improve CFG with future Visual Studio releases.
