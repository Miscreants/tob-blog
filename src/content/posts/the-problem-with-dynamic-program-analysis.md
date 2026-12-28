---
title: "The Problem with Dynamic Program Analysis"
description: "Developers have access to tools like AddressSanitizer and Valgrind that will tell them when the code that they’re running accesses uninitialized memory, leaks memory, or uses memory after it’s been freed. Despite the availability of these excellent tools, memory bugs still persist, still get shipped to users, and still get exploited in the wild."
type: post
location: program-analysis/static-analysis
alsoIn: [program-analysis/dynamic-analysis, programs/darpa]
authors: ["Peter Goodman"]
date: 2016-03-09
image: ../../assets/og/the-problem-with-dynamic-program-analysis.png
featured: false
---

Developers have access to tools like [AddressSanitizer](https://github.com/google/sanitizers/wiki/AddressSanitizer) and [Valgrind](http://valgrind.org/info/tools.html#memcheck) that will tell them when the code that they’re running accesses uninitialized memory, leaks memory, or uses memory after it’s been freed. Despite the availability of these excellent tools, memory bugs still persist, still get shipped to users, and still get [exploited](http://blog.trendmicro.com/trendlabs-security-intelligence/new-zero-day-vulnerability-cve-2015-5123-in-adobe-flash-emerges-from-hacking-team-leak/) in the wild.

Most of today’s bug-finding finding tools are *dynamic*: they identify bugs in programs while those programs are running. This is great because all programs have massive test suites that exercise every line of code… right? Wrong. Large test suites are the exception, not the rule. Test suites definitely help find and reduce bugs, but bugs [still](https://lcamtuf.blogspot.ca/2015/04/finding-bugs-in-sqlite-easy-way.html) get through.

Perhaps the solution is to pay to have your code audited by professionals. More eyes on your code is a good thing™, but the underlying issue remains. Analyses run inside the heads of experts are still “dynamic”: thinking through every code path is just not tractable.

So dynamic analyses can miss bugs because they can’t check every possible program path. What *can* check every possible program path?

## Finding use-after-frees in millions of lines of code

> My stock advice for 2016: SELL integer overflow, BUY use-after-free, and HOLD type confusion [pic.twitter.com/UVaxHXA99U](https://t.co/UVaxHXA99U)
> 
> — John Lambert (@JohnLaTwC) [January 6, 2016](https://twitter.com/JohnLaTwC/status/684768459717148672)

We use [static analysis](https://en.wikipedia.org/wiki/Static_program_analysis) to analyze millions of lines of code, without ever running the code. The analysis technique, called [data-flow tracking](https://en.wikipedia.org/wiki/Data-flow_analysis), enables us to analyze and summarize properties about every possible program path. This solves the aforementioned problem of missing bugs that occur when certain program paths are not exercised.

How does an analysis that sees everything actually work? Below we describe the 1-2-3 of an actual whole-program static analysis tool that we developed and regularly use. The tool, PointsTo, finds and reports on potential use-after-free bugs in large codebases.

### Step 1: Convert to LLVM bitcode

PointsTo operates on the [LLVM bitcode](http://llvm.org/docs/BitCodeFormat.html) representation of a program. We chose LLVM bitcode because it is a convenient intermediate representation for performing program analyses. Unsurprisingly, the first stage of our analysis pipeline converts a program’s source code into an LLVM bitcode database. We use an internal tool named CompInfo to produce these databases. An alternative, open-source tool for doing something similar is [whole-program-llvm](https://github.com/travitch/whole-program-llvm).

[![Diagram of CompInfo converting source code to LLVM IR and combining it into a single combined IR](../../assets/posts/the-problem-with-dynamic-program-analysis/aaf66048e0440cc77598bc8cac43f9cf-hu-6fdbfccf73d2973f.webp)](https://github.com/travitch/whole-program-llvm)

### Step 2: Create the data-flow graph

The key idea behind PointsTo is to analyze how pointers to allocated objects flow through the program. What we care about are assignments to and copies of pointers, pointer dereferences, and frees of pointers. These operations on pointers are represented using a [data-flow](https://en.wikipedia.org/wiki/Data-flow_analysis) graph.

[![Four steps to creating a data-flow graph: source code, transformed code, SSA form, and the resulting data-flow graph](../../assets/posts/the-problem-with-dynamic-program-analysis/acb60da1734f0bc386f7b32c8e5ac8df-hu-9bcef6f2b0a6f07f.webp)](https://en.wikipedia.org/wiki/Data-flow_analysis)

The most interesting step in the process is the why and how of transforming allocations and frees into special assignments. The “why” is that this transformation lets us repurpose an [existing](https://en.wikipedia.org/wiki/Reaching_definition) program analysis to find paths from FREE definitions to pointer dereferences. The how is more subtle: how does PointsTo know that it should change “new A” into an ALLOC and “delete a” into a FREE?

Imagine a hypothetical embedded system where programs are starved for memory and so the natural choice is to use a custom memory allocator called ration\_memory. We created a Python modelling language to feed PointsTo information about higher-level function behaviors. Our modelling scripts tell PointsTo that “new A” returns a new object, and so we can use it to say the same thing about ration\_memory.

#### Segue: Hidden data flows

The transformation from source code into a data flow graph looked pretty simple, but that was because the source code we started with was simple. It had no function calls, and more importantly, it had no function pointers or method calls! What happens if callback below is a function pointer? What happens if callback frees x?

```c
int *x = malloc(4);
callback(x);
*x += 1;
```

This is the secret sauce and namesake of PointsTo: we perform a context- and path-sensitive [pointer analysis](https://en.wikipedia.org/wiki/Pointer_analysis) that tells us which function pointers point to which functions and when. Altogether, we can produce an error report that follows x through callback and back again.

### Step 3: Dénouement

It’s time to report potential errors for [expert analysis](https://www.trailofbits.com/services/). PointsTo searches through the data-flow graph, looking for flows from assignments to FREE down to dereferences. These flows are converted into a [program slice](https://en.wikipedia.org/wiki/Program_slicing) of the source code lines, showing the path that execution needs to follow in order to produce a use-after-free. Here’s an example program slice of a [real bug](https://web.nvd.nist.gov/view/vuln/detail?vulnId=CVE-2013-4560):

[![Program slice showing the use-after-free bug path through lighttpd’s stat\_cache.c (CVE-2013-4560)](../../assets/posts/the-problem-with-dynamic-program-analysis/2e1351d3565153ee0bf6b59563cc1860-hu-86eb52bf877ac263.webp)](https://web.nvd.nist.gov/view/vuln/detail?vulnId=CVE-2013-4560)

When describing this system to compiler folks, the usual first question is: but what about false-positives? What if we get a report about a use-after-free and it isn’t one? Here is where the priorities of program analysis for compilers and for vulnerabilities diverge.

False-positives in a compiler analysis can introduce bugs, and so compilers are [usually](https://en.wikipedia.org/wiki/Stalin_\(Scheme_implementation\)) conservative. That is, they trade false-positives for false-negatives. They might miss some optimization opportunities because they can’t prove something, but at least the program will be compiled correctly \*[cough](http://sigops.org/sosp/sosp13/talks/wang_stack_se05_04.pdf)\*.

For vulnerability analysis, this is a bad trade. False-positives in a vulnerability analysis are inconvenient, but they’re a drop in the ocean when millions of lines of code need to be looked at. False-negatives, however, are unacceptable. A false-negative is a bug that is missed and might make it to production. A tool that always finds the bug and sometimes warns you about sketchy but correct code is an investment that saves time and money during code audits.

### In summary, we conclude

Analyzing programs for bugs is hard. Industry best-practices like having extensive test suites should be followed. Developers should regularly run their programs through dynamic analysis tools to pick the low-hanging fruit. But more importantly, developers should understand that test suites and dynamic analyses are not a panacea. Bugs have a nasty habit of hiding behind rarely executed code paths. That’s why all paths need to be looked at. That’s why we made PointsTo.

PointsTo was a topic of discussion at a recent [Empire Hacking](/company/empire-hacking/), a bi-monthly meetup in NYC. The talk I gave there includes more information about the design and implementation of PointsTo and, for curious readers, the [slides](https://docs.google.com/presentation/d/15hUyPugdyfjrxom2XR3P1T0VFW6OdASB9K_FRdCvM5M/edit?usp=sharing) and [video](https://vimeo.com/142430885) are reproduced below. We hope to release more videos from Empire Hacking in the future.

PointsTo was originally produced for Cyber Fast Track and we would like to thank DARPA for funding our work. Consultants at Trail of Bits use PointsTo and other internal tools for application security reviews. [Contact us](mailto:info@trailofbits.com) if you’re interested in a detailed audit of your code supported by tools like PointsTo and [our CRS](/programs/darpa/hacking-for-charity-automated-bug-finding-in-libotr/).

<iframe src="https://docs.google.com/presentation/d/15hUyPugdyfjrxom2XR3P1T0VFW6OdASB9K_FRdCvM5M/embed?start=false&amp;loop=false&amp;delayms=60000" title="Embedded content" loading="lazy" allowfullscreen=""></iframe>

<iframe src="https://player.vimeo.com/video/142430885" title="Embedded content" loading="lazy" allowfullscreen=""></iframe>
