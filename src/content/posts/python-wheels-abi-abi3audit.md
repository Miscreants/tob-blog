---
title: "ABI compatibility in Python: How hard could it be?"
description: "TL;DR: Trail of Bits has developed abi3audit, a new Python tool for checking Python packages for CPython application binary interface (ABI) violations. We’ve used it to discover hundreds of inconsistently and incorrectly tagged package distributions, each of which is a potential source of crashes and exploitable memory corruption due to undetected ABI differences."
type: review
location: secure-engineering/assurance
alsoIn: []
authors: ["William Woodruff"]
date: 2022-11-15
featured: false
---

**TL;DR:** *Trail of Bits has developed [abi3audit](https://github.com/trailofbits/abi3audit), a new Python tool for checking Python packages for CPython application binary interface (ABI) violations. We’ve used it to discover hundreds of inconsistently and incorrectly tagged package distributions, each of which is a potential source of crashes and exploitable memory corruption due to undetected ABI differences. It’s publicly available under a permissive open source license, so you can use it today!*

Python is one of the most popular programming languages, with a correspondingly large package ecosystem: over 600,000 programmers use [PyPI](https://pypi.org/) to distribute over 400,000 unique packages, powering much of the world’s software.

The age of Python’s packaging ecosystem also sets it apart: among general-purpose languages, it is predated only by Perl’s [CPAN](https://www.cpan.org/). This, combined with the mostly independent development of packaging tooling and standards, has made Python’s ecosystem among the more complex of the major programming language ecosystems. Those complexities include:

-   Two major current packaging formats (source distributions and wheels), as well as a smattering of domain-specific and legacy formats (zipapps, Python Eggs, [conda’s own format](https://docs.conda.io/projects/conda/en/latest/user-guide/concepts/packages.html), &c.);
-   A constellation of different packaging tools and package specification files: [setuptools](https://pypi.org/project/setuptools/), [flit](https://flit.pypa.io/), [poetry](https://python-poetry.org/), and [PDM](https://github.com/pdm-project/pdm), as well as [pip](https://pip.pypa.io/), [pipx](https://github.com/pypa/pipx), and [pipenv](https://pipenv.pypa.io/) for actually installing packages;
-   …and a corresponding constellation of package and dependency specification files: [pyproject.toml](https://pip.pypa.io/en/stable/reference/build-system/pyproject-toml/) (PEP 518-style), [pyproject.toml (Poetry-style)](https://python-poetry.org/docs/pyproject/), setup.py, setup.cfg, Pipfile, requirements.txt, MANIFEST.in, and so forth.

This post will cover just one tiny piece of Python packaging’s complexity: the CPython stable ABI. We’ll see what the stable ABI is, why it exists, how it’s integrated into Python packaging, and how **each piece goes terribly wrong** to make accidental ABI violations easy.

## The CPython stable API and ABI

Not unlike many other reference implementations, Python’s reference implementation (CPython) is written in C and provides two mechanisms for native interaction:

-   A C Application Programming Interface (API), allowing C and C++ programmers to compile against CPython’s public headers and use any exposed functionality;
-   An Application Binary Interface (ABI), allowing any language with C ABI support (like Rust or Golang) to link against CPython’s runtime and use the same internals

Developers can use the CPython API and ABI to write [CPython extensions](https://docs.python.org/3/extending/extending.html). These extensions behave exactly like ordinary Python modules but interact directly with the interpreter’s implementation details rather than the “high-level” objects and APIs exposed in Python itself.

CPython extensions are a cornerstone of the Python ecosystem: they provide an “escape hatch” for performance-critical tasks in Python, as well as enable code reuse from native languages (like the broader C, C++, and Rust packaging ecosystems).

At the same time, extensions pose a problem: CPython’s APIs change between releases (as the implementation details of CPython change), meaning that **it is unsound, by default**, to load a CPython extension into an interpreter of a different version. The implications of this unsoundness vary: a user might get lucky and have no problems at all, might experience crashes due to missing functions or, worst of all, **experience memory corruption** due to changes in function signatures and structure layouts.

To ameliorate the situation, CPython’s developers created the [stable API and ABI](https://docs.python.org/3/c-api/stable.html): a set of macros, types, functions, and data objects that are guaranteed to remain available and forward-compatible between minor releases. In other words: a CPython extension built for CPython 3.7’s stable API will also load and function correctly on CPython 3.8 and forwards, but is **not** guaranteed to load and function with CPython 3.6 or earlier.

At the ABI level, this compatibility is referred to as “`abi3`”, and is *optionally* tagged in the extension’s filename: `mymod.abi3.so`, for example, designates a loadable stable-ABI-compatible CPython extension module named `mymod`. Critically, the Python interpreter does not *do* anything with this tag — it’s simply ignored.

This is the first strike: CPython has no notion of whether an extension is **actually** stable-ABI-compatible. We’ll now see how this compounds with the state of Python packaging to produce even more problems.

## CPython extensions and packaging

On its own, a CPython extension is just a bare Python module. To be useful to others, it needs to be *packaged and distributed* like all other modules.

With [source distributions](https://packaging.python.org/specifications/source-distribution-format/), packaging a CPython extension is straightforward (for some definitions of straightforward): the source distribution’s build system (generally `setup.py`) describes the compilation steps needed to produce the native extension, and the package installer runs these steps during installation.

For example, here’s how we define [microx’s](https://github.com/lifting-bits/microx) native extension (microx\_core) using `setuptools`:

![Code screenshot of microx’s setup.py defining the microx\_core extension with setuptools.Extension](../../assets/posts/python-wheels-abi-abi3audit/6bcaf24119a574fb51d118f270d6a4aa-hu-a49db69fd0fc7f4b.webp)

Distributing a CPython extension via source distribution has advantages (✅) and disadvantages (❌):

-   ✅ API and ABI stability are **non-issues**: the package either builds during installation or it doesn’t and, when it does build, it runs against the same interpreter that it built against.
-   ✅ Source builds are **burdensome for users**: they require end-users of Python software to install the CPython development headers, as well as maintain a native toolchain corresponding to the language or ecosystem that the extension targets. That means requiring a C/C++ (and increasingly, Rust) toolchain on every deployment machine, adding size and complexity.
-   ❌ Source builds are **fundamentally fragile**: compilers and native dependencies are in constant flux, leaving end users (who are Python experts at best, not compiled language experts) to debug compiler and linker errors.

The Python packaging ecosystem’s solution to these problems is [wheels](https://packaging.python.org/en/latest/specifications/binary-distribution-format/). Wheels are a *binary distribution format*, which means that they can (but are not required to) provide **pre-compiled** binary extensions and other shared objects that can be installed as-is, without custom build steps. This is where ABI compatibility is **absolutely essential**: binary wheels are loaded blindly by the CPython interpreter, so any mismatch between the actual and expected interpreter ABIs can cause crashes (or worse, exploitable memory corruption).

Because wheels can contain pre-compiled extensions, they need to be tagged for the version(s) of Python that they support. This tagging is done with [PEP 425-style](https://peps.python.org/pep-0425/) “compatibility” tags: `microx-1.4.1-cp37-cp37m-macosx_10_15_x86_64.whl` designates a wheel that was built for CPython 3.7 on macOS 10.15 for x86-64, meaning that other Python versions, host OSes, and architectures should not attempt to install it.

On its own, this limitation makes wheel packaging for CPython extensions a bit of a hassle:

-   ❌ In order to support all valid combinations of {`Python Version, Host OS, Host Architecture`}, the packager must build a valid wheel for each. This means additional test, build, and distribution complexity, as well as exponential CI growth as a package’s support matrix expands.
-   ❌ Because wheels are (by default) tied to a single Python version, packagers are required to generate a new set of wheels on each Python minor version change. In other words: new Python versions start out `without access to a significant chunk of the packaging ecosystem` until packagers can play catch up.

This is where the stable ABI becomes critical: instead of building one wheel per Python, version packagers can build an “`abi3`” wheel for the lowest supported Python version. This comes with the guarantee that the wheel will work on all future (minor) releases, solving both the build matrix size problem *and* the ecosystem bootstrapping problem above.

Building an “*abi3*” wheel is a two-step process: the wheel is built locally (usually using the same build system as the source distribution) and then *retagged* with `abi3` as the [ABI tag](https://peps.python.org/pep-0425/#abi-tag) rather than a single Python version (like `cp37` for CPython 3.7).

Critically: **neither of these steps is validated**, because Python’s build tools **have no good way to validate them**. This leaves us with the second and third strikes:

-   To **correctly** build a wheel against the stable API and ABI, the build needs to set the [`Py_LIMITED_API`](https://docs.python.org/3/c-api/stable.html#c.Py_LIMITED_API) macro to the intended CPython support version (or, for Rust with PyO3, to use the correct build feature). This prevents Python’s C headers from using non-stable functionality or potentially inlining incompatible implementation details.

For example, to build a wheel as `cp37-abi3` (stable ABI for CPython 3.7+), the extension needs to either `#define Py_LIMITED_API 0x03070000` in its own source code, or use the `setuptools.Extension` construct’s `define_macros` argument to configure it. These are easy to forget, and produce no warning when forgotten!

Additionally, when using `setuptools`, the packager *may* choose to set `py_limited_api=True`. But this **does not enable any actual API restrictions**; it merely adds the `.abi3` tag to the built extension’s filename. As you’ll recall this is not currently checked by the CPython interpreter, so this is **effectively a no-op**.

-   To *tag* a wheel for the stable ABI, users of [the official wheel module and `bdist_wheel` subcommand](https://github.com/pypa/wheel) are expected to use the `--py-limited-api=cp37` flag, where 37 is the targeted minimum CPython version (3.7, here).
    
    This flag controls the wheel’s filename components, [as seen here](https://github.com/pypa/wheel/blob/43fcdfda8a224918eb846f8aa4f2dbe0d440889d/src/wheel/bdist_wheel.py#L294-L300):
    
    ![Code screenshot of microx’s setup.py defining the microx\_core extension with setuptools.Extension](../../assets/posts/python-wheels-abi-abi3audit/6bcaf24119a574fb51d118f270d6a4aa-hu-a49db69fd0fc7f4b.webp)
    

Critically, **it does not affect the actual wheel build**. The wheel is built however the underlying `setuptools.Extension` sees fit: it might be completely right, it might be a little wrong (stable ABI, but for the wrong CPython version), **or it might be completely wrong**.

This breakdown happens because of the devolved nature of Python packaging: the code that builds extensions is in [pypa/setuptools](https://github.com/pypa/setuptools), while the code that builds wheels is in [pypa/wheel](https://github.com/pypa/wheel) — two *completely separate* codebases. Extension building is designed as a black box, a fact that Rust and other language ecosystems take advantage of (there is no `Py_LIMITED_API` macro to sensibly define in a PyO3-based extension — it’s all handled separately by build features).

To summarize:

-   Stable ABI (“`abi3`”) wheels are the only reliable way to package native extensions without a massive build matrix.
-   **However**, none of the dials that control abi3-compatible wheel building talk to each other: it’s possibly to build an abi3-compatible wheel without tagging it as such, or to build a non-abi3 wheel and tag it incorrectly as compatible, or to tag an abi3-compatible wheel as compatible with the wrong CPython version.
-   Consequently, **the correctness of the current abi3-compatible wheel ecosystem is suspect**. ABI violations are capable of causing crashes and even exploitable memory corruption, so we **need** to quantify the current state of affairs.

## How bad is it, really?

This all seems pretty bad, but it’s just an abstract problem: it’s entirely possible that every Python packager gets their wheel builds right, and hasn’t published any incorrectly tagged (or completely invalid) abi3-style wheels.

To get a sense for how bad things really are, we developed [abi3audit](https://github.com/trailofbits/abi3audit). Abi3audit’s entire raison d’être is finding these kinds of ABI violation bugs: it scans individual extensions, Python wheels (which can contain multiple extensions), and entire package histories, reporting back anything that doesn’t match the specified stable ABI version or is entirely incompatible with the stable ABI.

To get a list of auditable packages to feed into abi3audit, I used [PyPI’s public BigQuery dataset](https://packaging.python.org/en/latest/guides/analyzing-pypi-package-downloads/) to generate a list of every abi3-wheel-containing package downloaded from PyPI in the last 21 days:

```sql
#standardSQL
SELECT DISTINCT file.project
FROM `bigquery-public-data.pypi.file_downloads`
WHERE file.filename LIKE '%abi3%'
  -- Only query the last 21 days of history
  AND DATE(timestamp)
    BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 21 DAY)
    AND CURRENT_DATE()
```

(I chose 21 because I blew through my BigQuery quota while testing. It’d be interesting to see the full list of downloads over a year or the entire history of PyPI, although I’d expect diminishing returns.)

From that query, I got 357 packages, which I’ve [uploaded as a GitHub Gist](https://gist.github.com/woodruffw/40b79cc09d26f74e2b0ed8e13d53db9e). With those packages saved, a JSON report from abi3audit was only a single invocation away:

![Terminal command running xargs abi3audit –verbose –report –output ~/tmp/abi3audit.json against the list of abi3 wheel packages](../../assets/posts/python-wheels-abi-abi3audit/d55d96790d391e8547c57571ea89b265-hu-a44e6f4daed6ac72.webp)

The JSON from that audit is [also available as a GitHub Gist](https://gist.github.com/woodruffw/db590d47cc671b6f4832ecdec8d13aeb).

First, some high-level statistics:

-   Of the **357** initial packages queried from PyPI, **339** actually contained auditable wheels. Some were 404s (presumably created and then deleted), while others were tagged with `abi3` but did not actually contain any CPython extension modules (which does, technically, make them abi3 compatible!). A handful of these were [ctypes](https://docs.python.org/3/library/ctypes.html)\-style modules, with either a vendored library or code to load a library that the host was expected to contain.
-   Those **339** remaining packages had a total of **13650** `abi3`\-tagged wheels between them. The largest (in terms of wheels) was [eclipse-zenoh-nightly](https://pypi.org/project/eclipse-zenoh-nightly/), with **1596** wheels (or nearly **12 percent** of all `abi3`\-tagged wheels on PyPI).
-   The **13650** abi3-tagged wheels had a total of **39544** shared objects, each a potential Python extension, between them. In other words: the average `abi3`\-tagged wheel has **2.9** shared objects in it, each of which was audited by `abi3audit`.
    -   Attempting to parse each shared object in each `abi3`\-tagged wheel produced all kinds of curious results: plenty of wheels contained invalid shared objects: ELF files that began with garbage (but contained a valid ELF later in the file), temporary build artifacts that weren’t cleaned up, and a handful of wheels that appeared to contain editor-style swap files for hand-modified binaries. Unfortunately, [unlike Moyix](https://moyix.blogspot.com/2022/09/someones-been-messing-with-my-subnormals.html?m=1), we did not [discover any catgirls](https://twitter.com/moyix/status/1566612152558944257).

Now, the juicy parts:

Of the 357 valid packages, 54 (15 percent) contained wheels with ABI version violations. In other words: roughly one in six packages had wheels that claimed support for a particular Python version, but actually used the ABI of a newer Python version.

More severely: of those same 357 valid packages, 11 (3.1 percent) contained outright ABI violations. In other words: roughly one in thirty packages had wheels that claimed to be stable ABI compatible, but weren’t at all!

In total, 1139 (roughly 3 percent) Python extensions had version violations, and 90 (roughly 0.02 percent) had outright ABI violations. This suggests two things: that the same packages tend to have ABI violations across multiple wheels and extensions, and that multiple extensions within the same wheel tend to have ABI violations at the same time (which makes sense, since they should share the same build).

Here are some that we found particularly interesting:

### PyQt6 and sip

[PyQt6](https://pypi.org/project/PyQt6/) and [sip](https://pypi.org/project/sip/) are both part of the [Qt project](https://qt-project.org/), and both had ABI version violations: multiple wheels were tagged for CPython 3.6 (`cp36-abi3`), but used APIs that were only stabilized with CPython 3.7.

![abi3audit terminal output showing PyQt6 wheels tagged for the Python 3.6 ABI that use the Python 3.7 API via the PyUnicode\_GetLength symbol](../../assets/posts/python-wheels-abi-abi3audit/4557cf2997f2ea2bea48b4148e82197b-hu-d9c53bec174eae3.webp)

sip additionally had a handful of wheels with outright ABI violations, all from the internal `_Py_DECREF API`:

![abi3audit terminal output showing sip wheels with ABI version mismatches and outright ABI violations using the internal \_Py\_DECREF, PyUnicode\_EncodeLocale, and PyUnicode\_DecodeLocale symbols](../../assets/posts/python-wheels-abi-abi3audit/ab92193ebbc22a1dd7fbc3ea5d4e393f-hu-76a080e7c87b7789.webp)

### refl1d

[refl1d](https://pypi.org/project/refl1d/) is a [NIST-developed](https://www.nist.gov/ncnr/data-reduction-analysis/reflectometry-software) reflectometry package. They did a couple of releases tagged for the stable ABI of Python 3.2 (the absolute lowest), while actually targeting the stable ABI of Python 3.11 (the absolute highest — not even released yet!).

![abi3audit terminal output showing refl1d wheels tagged for the Python 3.2 ABI that use the Python 3.11 API via the PyObject\_GetBuffer and PyBuffer\_Release symbols](../../assets/posts/python-wheels-abi-abi3audit/cf85270cd4074f8fc0b69c5f37fb3c53-hu-f7603083f43ca148.webp)

### hdbcli

[hdbcli](https://pypi.org/project/hdbcli/) appears to be a proprietary client for [SAP HANA](https://en.wikipedia.org/wiki/SAP_HANA), published by SAP themselves. It’s tagged as `abi3`, which is cool! Unfortunately, it isn’t *actually* abi3-compatible:

![abi3audit terminal output showing hdbcli wheels with non-ABI3 symbols \_Py\_XDECREF and \_Py\_DECREF](../../assets/posts/python-wheels-abi-abi3audit/89d0df240c2c7c74e8b9e078895e03f3-hu-6f5828def8a77ed8.webp)

This, again, suggests building without the correct macros. We’d be able to figure out more with the source code, but this package appears to be completely proprietary.

### gdp and pifacecam

These are two smaller packages, but they piqued my interest because both had stable ABI violations that weren’t just the reference/counting helper APIs:

![abi3audit terminal output showing gdp wheels with ABI version mismatches and non-ABI3 symbols PyObject\_GetBuffer, PyBuffer\_Release, and \_Py\_CheckRecursionLimit](../../assets/posts/python-wheels-abi-abi3audit/b2ce7dc84b24329daf87982dd33fb915-hu-e2d77b07f6a10cd1.webp)

![abi3audit terminal output showing the pifacecam wheel with a non-ABI3 symbol \_Py\_CheckRecursionLimit](../../assets/posts/python-wheels-abi-abi3audit/008ae2b61f1fa8da2717823bb6a37c23-hu-b257f1b8f4bbf9cd.webp)

### dockerfile

Finally, I liked this one because it turns out to be a Python extension written in Go, not C, C++, or Rust!

![abi3audit terminal output showing the dockerfile wheel with non-ABI3 symbols \_Py\_INCREF, \_Py\_DECREF, and \_Py\_XDECREF](../../assets/posts/python-wheels-abi-abi3audit/ea362dfc1bc7443ae2a8da1d3f87b6f4-hu-f1fdcf96fbb0e446.webp)

The maintainer had the right idea, but didn’t define Py\_LIMITED\_API to any particular value. So Python’s headers “helpfully” interpreted that as not limited at all:

![Code screenshot of dockerfile’s setup.py setting py\_limited\_api=True with no value defined for the Py\_LIMITED\_API macro](../../assets/posts/python-wheels-abi-abi3audit/1d2681e1d547e65797c555f3520c820b-hu-c92dad880dbbd7be.webp)

## The path forward

First, the silver lining: most of the extremely popular packages in the list had no ABI violations or version mismatches. [Cryptography](https://cryptography.io/) and [bcrypt](https://github.com/pyca/bcrypt) were spared, for example, indicating strong build controls on their side. Other relatively popular packages had version violations, but they were *generally* minor (for example: expecting a function that was only stabilized with 3.7, but has been present and the same since 3.3).

Overall, however, these results are not great: they indicate (1) that a significant portion of the “`abi3`” wheels on PyPI aren’t really abi3-compatible at all (or are compatible with a different version than they claim), and (2) that maintainers don’t fully understand the different knobs that control abi3 tagging (and that those knobs do not actually modify the build itself).

More generally, the results point to a need for better controls, better documentation, and better interoperation between Python’s different packaging components. In nearly all cases, the package’s maintainer has *attempted* to do the right thing, but seemingly wasn’t aware of the additional steps necessary to actually build an abi3-compatible wheel. In addition to improving the package-side tooling here, the auditing is also automatable: we’ve designed [`abi3audit`](https://github.com/trailofbits/abi3audit) in part to demonstrate that it would be possible for PyPI to catch these kinds of wheel errors before they become a part of the public index.
