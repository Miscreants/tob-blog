---
title: "The Challenges of Deploying Security Mitigations"
description: "This blog has promoted control flow integrity (CFI) as a game changing security mitigation and encouraged its use. We wanted to take our own security advice and start securing software we use. To that end, we decided to apply CFI to facebook’s osquery, a cross-platform codebase with which we are deeply familiar."
type: post
location: compilers
alsoIn: [tools, vulnerabilities/mitigations, systems]
authors: ["Artem Dinaburg"]
date: 2017-02-20
featured: false
---

This blog has promoted control flow integrity (CFI) as a game changing security mitigation and [encouraged](/compilers/lets-talk-about-cfi-clang-edition/) [its use](/compilers/lets-talk-about-cfi-microsoft-edition/). We wanted to take our own security advice and start securing software we use. To that end, we decided to apply CFI to [facebook’s osquery](https://github.com/facebook/osquery), a cross-platform codebase with which we are [deeply familiar](/company/windows-network-security-now-easier-with-osquery/). Using osquery, we could compare clang’s implementation of CFI (ClangCFI) against Visual Studio’s Control Flow Guard (CFGuard).

That comparison never happened.

Instead, this blog post is going to be about a very important but underappreciated aspect of security mitigations: development costs and ease of use. We will describe our adventures in applying control flow integrity protections to osquery, and how seemingly small tradeoffs in security mitigations have serious implications for usability.

## The Plan

The plan was simple: we would enable CFGuard for the Windows build of osquery, and ClangCFI for the Linux build of osquery. The difference between the protected and unprotected builds on osquery’s test suite would be the quantitative measurement. We’d contribute our patches back to the osquery code, resulting in a great blog post and a more secure osquery.

We got the Windows build of osquery running with CFGuard in about 15 minutes. [Here is the pull request to enable CFGuard on osquery for Windows](https://github.com/facebook/osquery/pull/2986). The changes are two lines in one CMake script.

Even after weeks of effort, we still haven’t managed to enable ClangCFI on the Linux build. The discrepancy is a direct result of well meaning security choices with surprisingly far reaching consequences. The effort wasn’t for naught; we reported two clang bugs ([the first](https://bugs.llvm.org/show_bug.cgi?id=31775) and [the second](https://reviews.llvm.org/D29545)), hit a [recently resolved issue](http://lists.llvm.org/pipermail/llvm-dev/2017-February/109848.html), and had very insightful conversations with clang developers. They very patiently explained details of ClangCFI, identified the issues we were seeing, and graciously offered debugging assistance.

Let’s take a step-by-step walk through each security choice and the resulting consequences.

## ClangCFI is stricter than CFGuard

For every protected indirect call, ClangCFI permits fewer valid destinations than CFGuard. This is good: fewer destinations means less ways to turn a bug into an exploit. ClangCFI also detects more potential errors than CFGuard (e.g. cast checks, ensuring virtual call destinations fall in the object hierarchy, etc.).

![Diagram comparing valid indirect call targets for ClangCFI and CFGuard, with true valid destinations in green and everything else in red](../../assets/posts/the-challenges-of-deploying-security-mitigations/8aa5559c6934cb6d4157e55eef629c97.png)

***Figure 1**: Example differences in the valid call targets for the indirect calls, using the icall examples ([ClangCFI](https://github.com/trailofbits/clang-cfi-showcase/blob/master/cfi_icall.c), [CFGuard](https://github.com/trailofbits/cfg-showcase/blob/master/cfg_icall.cpp)). The true valid destination are highlighted in green, and everything else is in red.*

The specifics of what each CFI scheme permits has critical usability implications. For ClangCFI, an indirect call destination **must match the type signature** at the call site. The ClangCFI virtual method call checks are even stricter. For example, ClangCFI checks that the destination method belongs to the same object hierarchy. For CFGuard, an indirect call destination can be a valid function entry point \[1\].

![Idealized diagram of the valid indirect call targets for ClangCFI and CFGuard, compared to the ideal set of valid indirect call targets](../../assets/posts/the-challenges-of-deploying-security-mitigations/985532494203cb247af4871a7200ff34.png)

***Figure 2**: An idealized view of the valid indirect call targets for ClangCFI, CFGuard, and how they compare to the (idealized) set of valid indirect call targets.*

ClangCFI’s type signature validation and virtual method call checks require whole-program analysis. The whole program analysis requirement results in two additional requirements:

1.  In general, every linked object and static library that comprise the final program must be built with CFI enabled \[2\].
2.  [Link-time optimization](https://github.com/facebook/osquery/pull/2920) (LTO) is required when using ClangCFI, because whole-program analysis is not possible until link time.

The new requirements are sensible: requiring CFI on everything ensures no part of the program is unprotected. LTO not only allows for whole-program analysis but also whole-program optimization, potentially offsetting CFI-related performance losses.

The looser validation standard used by CFGuard is less secure, but does not require whole-program analysis. Objects built with CFGuard validate indirect calls; objects built without CFGuard do not. Both objects can coexist in the same program. The linker, however, must be aware of CFGuard in order to emit a binary with appropriate tables and flags in the PE header.

## ClangCFI is all or nothing. CFGuard is incremental

In general, ClangCFI must be enabled for every object file and static library in a program: it is an error to link CFI-enabled code with non-CFI code \[2\]. The error is easy to make but difficult to identify because the linker does not inspect objects for ClangCFI protections. The linker will not report errors, but the resulting executable will fail runtime CFI checks.

![Table of valid linkages when using ClangCFI across object files, static libraries, and dynamic shared objects](../../assets/posts/the-challenges-of-deploying-security-mitigations/f52bae59f7276f526351a5f6be5dc7ad.png)

***Table 1**: Valid linkages when using ClangCFI. These linkages are what is valid in general, assuming there are indirect calls between the linked items. Calls across dynamic shared objects (DSOs) calls are valid assuming the use of the experimental [`-f[no-]sanitize-cfi-cross-dso` flag](https://clang.llvm.org/docs/ControlFlowIntegrityDesign.html#shared-library-support).*

Osquery, by design, statically links every dependency, including libc++. Those dependencies statically link other dependencies, and so on. To enable ClangCFI for osquery, we would have to enable ClangCFI for the [entire osquery dependency tree](https://github.com/facebook/osquery/tree/master/tools/provision/formula). As we’ll see in the next section, that is a difficult task. We could not justify that kind of time commitment for this blog post, although we would love to do this in the future.

CFGuard can be applied on a per-compilation unit level. The documentation for CFGuard explicitly mentions that it is permissible to mix and match CFG-enabled and non-CFG objects and libraries \[3\]. Calls across DSOs (i.e DLLs, in Windows terminology) are fully supported. This flexibility was critical for enabling CFGuard for osquery; we enabled CFGuard for osquery itself and linked against existing unprotected dependencies. Fortunately, Windows ships with CFGuard-protected system libraries that are utilized when the main program image supports CFGuard. The unprotected code is limited to static libraries used while building osquery.

## ClangCFI is too strict for some codebases

ClangCFI is too strict for some codebases. This is not clangs’ fault: some code uses [shortcuts and conveniences](https://github.com/strongswan/strongswan/blob/master/src/libstrongswan/utils/utils/object.h) that may not be strictly standards compliant. We ran into this issue when trying to enable ClangCFI for [strongSwan](https://www.strongswan.org/). Our goal was to attempt a smaller example than osquery, and to create a [security-enhanced version of strongSwan](https://github.com/trailofbits/algo/issues/194) for [Algo](https://github.com/trailofbits/algo), our VPN solution.

![Diagram showing how real existing code's indirect call targets relate to the domains defined by ClangCFI and CFGuard](../../assets/posts/the-challenges-of-deploying-security-mitigations/a1841524aad583ee30b14787e0f6f0ec.png)

***Figure 3**: How real existing code relates to the indirect call targets for ClangCFI and CFGuard. There are valid, programmer intended targets that fall outside the domains defined by ClangCFI and CFGuard.*

We were not able to create a CFI-enabled version of strongSwan because libstrongswan, the core component of strongSwan, uses an OOP-like system for C. This system [wraps most indirect calls](https://github.com/strongswan/strongswan/search?p=1&q=METHOD&type=Code&utf8=%E2%9C%93) with an interface that fails ClangCFI’s strict checks. ClangCFI is technically correct: the type signatures of caller and callee should match. In practice, there is shipping code where they do not.

Thankfully ClangCFI has a feature to relax strictness: the [CFI blacklist](https://clang.llvm.org/docs/ControlFlowIntegrity.html#cfi-blacklist). The blacklist will disable CFI checks for source files, functions, or types matching a regular expression. Unfortunately, in this case, almost every indirect call site would have to be blacklisted, making CFI effectively useless.

CFGuard is unlikely to cause the same issue: there is (probably) some code that indirect calls to the middle of a function, but such code is orders of magnitude more rare than mismatched type signatures.

## Conclusion

From a security perspective, ClangCFI is “better” than CFGuard. It is stricter, it requires the whole program to be protected, and it tests for more runtime errors. It is possible to utilize ClangCFI to protect large and complex codebases: [the excellent Google Chrome team does it](https://www.chromium.org/developers/testing/control-flow-integrity). However, the enhanced security comes with a steep cost. Enabling ClangCFI can turn into a complex undertaking that requires considerable developer time and rigorous testing.

Conversely, CFGuard is considerably more flexible. A program can mix guarded and unguarded code, and CFGuard is much less likely to break existing code. These compromises make CFGuard much easier to enable for existing codebases.

Our experience using ClangCFI and CFGuard reflects these tradeoffs. A ClangCFI-enabled osquery would be more secure than the CFGuard-enabled osquery. However, the CFGuard-enabled osquery for Windows exists right now. The ClangCFI-enabled osquery for Linux is still a work-in-progress after weeks of trial and error.

---

\[1\] This is not strictly true. For example, suppressed functions are function entry points but invalid indirect call destinations.

\[2\] Again, this not strictly true; there are specific exceptions to the mixing rule. For example, the CFI support library is not built with CFI. Linking CFI and non-CFI objects is fine if every function in the non-CFI object is only called directly. [See this comment by Evgeniy Stepanov](https://bugs.llvm.org/show_bug.cgi?id=31775#c4).

\[3\] from this [Microsoft Control Flow Guard documentation page](https://msdn.microsoft.com/en-us/library/windows/desktop/mt637065\(v=vs.85\).aspx): “… a mixture of CFG-enabled and non-CFG enabled code will execute fine.”
