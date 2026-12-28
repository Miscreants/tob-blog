---
title: "Shin GRR: Make Fuzzing Fast Again"
description: "We’ve mentioned GRR before – it’s our high-speed, full-system emulator used to fuzz program binaries. We developed GRR for DARPA’s Cyber Grand Challenge (CGC), and now we’re releasing it as an open-source project! Go check it out."
type: post
location: fuzzing-testing/fuzzing
alsoIn: [tools, program-analysis/symbolic-execution, programs/darpa]
authors: ["Peter Goodman"]
date: 2016-11-02
image: ../../assets/og/shin-grr-make-fuzzing-fast-again.png
featured: false
---

[![Illustration of the GRR mascot, a tank-tracked cartoon dinosaur spraying water cannons](../../assets/posts/shin-grr-make-fuzzing-fast-again/2a21c07848a3d1582b6373356c376ac7-hu-d2a0809902044a7c.webp)](https://github.com/trailofbits/grr)

We’ve [mentioned](/programs/darpa/engineering-solutions-to-hard-program-analysis-problems/) GRR before – it’s our high-speed, full-system emulator used to fuzz program binaries. We developed GRR for DARPA’s [Cyber Grand Challenge](/programs/darpa/how-we-fared-in-the-cyber-grand-challenge/) (CGC), and now we’re releasing it as an open-source project! Go [check it out](https://github.com/trailofbits/grr).

## Fear GRR

Bugs aren’t afraid of slow fuzzers, and that’s why GRR was designed with unique and innovative features that make it tread scarily fast.

-   GRR emulates x86 binaries within a 64-bit address space using [dynamic binary translation](https://en.wikipedia.org/wiki/Binary_translation) (DBT). As a 64-bit program, GRR can use more hardware registers and memory than the original program. This enabled easy implementation of perfect isolation without complex register-rescheduling or memory remapping logic. The translated program never sees GRR coming.
-   GRR is fast. [Existing](https://software.intel.com/en-us/articles/pin-a-dynamic-binary-instrumentation-tool) [DBTs](http://dynamorio.org/) re-translate the same program on every execution. They specialize in translating long-running programs, where the translation cost is amortized over time, and “hot” code is reorganized to improve performance. Fuzzing campaigns execute the same program over and over again, so *all* code is hot, and re-translating the same code is wasteful. GRR’s avoids re-translating code by caching it to disk, and it optimizes its the cached code over the lifetime of the fuzzing campaign.
-   GRR eats JIT compilers and self-modifying code for breakfast. GRR translates one [basic block](https://en.wikipedia.org/wiki/Basic_block) at a time, and indexes the translated blocks in its cache using “version numbers.” A block’s version number is a [Merkle hash](https://en.wikipedia.org/wiki/Merkle_signature_scheme) of the contents of executable memory. Modifying the contents of an executable page in memory invalidates its hash, thereby triggering re-translation of its code when next executed.
-   GRR is efficient. GRR uses program snapshotting to skip over irrelevant setup code that executes before the first input byte is ever read. This saves a lot cycles in a fuzzing campaign with millions or billions of program executions. GRR also avoids kernel roundtrips by emulating system calls and performing all I/O within memory.
-   GRR is extensible. GRR supports pluggable input mutators, including [Radamsa](https://github.com/aoh/radamsa), and code coverage metrics, which allows you to tune GRR’s behavior to the program being fuzzed. In the CGC, we didn’t know ahead of time what binaries we would get. There is no one-size fits all way of measuring code coverage. GRR’s flexibility let us change how code coverage was measured over time. This made our fuzzer more resilient to different types of programs.

## Two fists in the air

Take a look at GRR demolishing this CGC challenge that has six binaries communicating over IPC. GRR detects the crash in the 3rd binary.

[![Screenshot of an asciinema terminal recording of GRR snapshotting and analyzing the six binaries of a CGC challenge](../../assets/posts/shin-grr-make-fuzzing-fast-again/e58487a3afe944e3b92188c94ef6b5d2-hu-77cecc07f9db51c8.webp)](https://asciinema.org/a/3vnoeyh2zcpdnh0lzhd41hi2s)

This demo shows off two nifty features of GRR:

1.  GRR can print out the trace of system calls performed by the translated binary.
2.  GRR can print out the register state on entry to every basic block executed. Instruction-granularity register traces are available when the maximum basic block size is set to a one instruction.

## Dig deeper

I like to think of GRR as an excavator for bugs. It’s a lean, mean, bug-finding machine. It’s also now open-source, and [permissively](https://github.com/trailofbits/grr/blob/master/LICENSE) licensed. You should [check it out](https://github.com/trailofbits/grr) and we welcome contributions.
