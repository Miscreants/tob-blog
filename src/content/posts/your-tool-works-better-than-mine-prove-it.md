---
title: "Your tool works better than mine? Prove it."
description: "No doubt, DARPA’s Cyber Grand Challenge (CGC) will go down in history for advancing the state of the art in a variety of fields: symbolic execution, binary translation, and dynamic instrumentation, to name a few."
type: post
location: programs/darpa
alsoIn: []
authors: ["Dan Guido"]
date: 2016-08-01
featured: false
---

No doubt, [DARPA’s Cyber Grand Challenge](https://www.cybergrandchallenge.com/) (CGC) will go down in history for advancing the state of the art in a variety of fields: symbolic execution, binary translation, and dynamic instrumentation, to name a few. But there is one contribution that we believe has been overlooked so far, and that may prove to be the most useful of them all: the dataset of challenge binaries.

Until now, if you wanted to ‘play along at home,’ you would have had to install [DECREE](https://blog.legitbs.net/2016/05/what-is-decree.html), a custom Linux-derived operating system that has no signals, no shared memory, no threads, and only seven system calls. Sound like a hassle? We thought so.

## One metric for all tools

Competitors in the Cyber Grand Challenge identify vulnerabilities in challenge binaries (CBs) written for DECREE on the 32-bit Intel x86 architecture. Since 2014, DARPA has released the [source code](https://github.com/CyberGrandChallenge/samples) for over 100 of these vulnerable programs. These programs were specifically designed with vulnerabilities that represent a wide variety of software flaws. They are more than [simple](https://github.com/trailofbits/cb-multios/tree/master/original-challenges/NRFIN_00034) [test](https://github.com/trailofbits/cb-multios/tree/master/original-challenges/KPRCA_00047) [cases](https://github.com/trailofbits/cb-multios/tree/master/original-challenges/CROMU_00037), they approximate real software with enough complexity to stress both manual and automated vulnerability discovery.

If the CBs become widely adopted as benchmarks, they could change the way we solve security problems. This mirrors the rapid evolution of the [SAT](http://www.satcompetition.org/) and [ML](http://image-net.org/challenges/LSVRC/2016/index) communities once standardized benchmarks and regular competitions were established. The challenge binaries, valid test inputs, and sample vulnerabilities create an industry standard benchmark suite for evaluating:

-   Bug-finding tools
-   Program-analysis tools (e.g. automated test coverage generation, value range analysis)
-   Patching strategies
-   Exploit mitigations

The CBs are a more robust set of tests than previous approaches to measuring the quality of software analysis tools (e.g. SAMATE tests, NSA Juliet tests, or the STONESOUP test cases). First, the CBs are complex programs like games, content management systems, image processors, and so on, instead of just snippets of vulnerable code. After all, to be effective, analysis tools must process real software with a fairly low bug density, not direct snippets of vulnerable code. Second, unlike open source projects with added bugs, we have very high confidence all the bugs in the CBs have been found, so analysis tools can be compared to an objective standard. Finally, the CBs also come with extensive functionality tests, triggers for introduced bugs, patches, and performance monitoring tools, enabling benchmarking of patching tools and bug mitigation strategies.

Creating an industry standard benchmarking set will solve several problems that hamper development of future program analysis tools:

First, the absence of standardized benchmarks prevents an objective determination of which tools are “best.” Real applications don’t come with triggers for complex bugs, nor an exhaustive list of those bugs. The CBs provide metrics for comparison, such as:

-   Number of bugs found
-   Number of bugs found per unit of time or memory
-   Categories of bugs found and missed
-   Variances in performance from configuration options

Next, which mitigations are most effective? CBs come with inputs that stress original program functionality, inputs that check for the presence of known bugs, and performance measuring tools. These allow us to explore questions like:

-   What is the potential effectiveness and performance impact of various bug mitigation strategies (e.g. Control Flow Integrity, Code Pointer Integrity, Stack Cookies, etc)?
-   How much slower does the resulting program run?
-   How good is a mitigation compared to a real patch?

## Play Along At Home

The teams competing in the CGC have had years to hone and adapt their bug-finding tools to the peculiarities of DECREE. But the real world doesn’t run on DECREE; it runs on Windows, Mac OS X, and Linux. We believe that research should be guided by real-world challenges and parameters. So, we decided to port\* the challenge binaries to run in those environments.

It took us several attempts to find the best porting approach to minimize the amount of code changes, while preserving as much original code as possible between platforms. The eventual solution was fairly straightforward: build each compilation unit without standard include files (as all CBs are statically linked), implement CGC system calls using their native equivalents, and perform various minor fixes to make the code compatible with more compilers and standard libraries.

We’re excited about the potential of multi-platform CBs on several fronts:

-   Since there’s no need to set up a virtual machine just for DECREE, you can run the CBs on the machine you already have.
-   With that hurdle out of the way, we all now have an industry benchmark to evaluate program analysis tools. We can make comparisons such as:
    -   How good are the CGC tools vs. existing program analysis and bug finding tools
    -   When a new tool is released, how does it stack up against the current best?
    -   Do static analysis tools that work with source code find more bugs than dynamic analysis tools that work with binaries?
    -   Are tools written for Mac OS X better than tools written for Linux, and are they better than tools written for Windows?
-   When researchers [open](http://dslab.epfl.ch/pubs/cpi.pdf) [source](https://www.reddit.com/r/netsec/comments/3q3sfs/rap_rip_roppdf/) their code, we can evaluate how well their findings work for a particular OS or compiler.

Before you watch the competitors’ CRSs duke it out, explore the challenges that the robots will attempt to solve in an environment you’re familiar with.

[Get the CGC’s Challenge Binaries in the most common operating systems.](https://github.com/trailofbits/cb-multios)

\* Big thanks to our interns, Kareem El-Faramawi and Loren Maggiore, for doing the porting, and to Artem, Peter, and Ryan for their support.
