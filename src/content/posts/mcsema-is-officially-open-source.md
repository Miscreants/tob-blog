---
title: "McSema is Officially Open Source!"
description: "We are proud to announce that McSema is now open source! McSema is a framework for analyzing and transforming machine-code programs to LLVM bitcode. It supports translation of x86 machine code, including integer, floating point, and SSE instructions. We previously covered some features of McSema in an earlier blog post and in our talk at ReCON 2014."
type: talk
location: compilers
alsoIn: [tools, program-analysis/reverse-engineering, programs/darpa]
authors: ["Artem Dinaburg"]
date: 2014-08-07
featured: false
---

We are proud to announce that [McSema is now open source](https://github.com/trailofbits/mcsema)! McSema is a framework for analyzing and transforming machine-code programs to LLVM bitcode. It supports translation of x86 machine code, including integer, floating point, and SSE instructions. We previously covered some features of McSema in [an earlier blog post](/compilers/a-preview-of-mcsema/) and in [our talk at ReCON 2014](https://www.trailofbits.com/resources/McSema.pdf).

<iframe src="https://www.youtube-nocookie.com/embed/nW9bE5tUVYg" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

*Our talk at ReCON where we first described McSema*

[Build instructions](https://github.com/trailofbits/mcsema/blob/master/docs/BUILDING.md) and [demos](https://github.com/trailofbits/mcsema/blob/master/docs/DEMOS.md) are available in the repository and we encourage you to try them on your own. We have created a mailing list, [mcsema-dev@googlegroups.com](https://groups.google.com/forum/#!forum/mcsema-dev), dedicated to McSema development and usage. Questions about licensing or integrating McSema into your commercial project may be directed to [opensource@trailofbits.com](mailto:opensource@trailofbits.com).

McSema is permissively licensed under a three-clause BSD license. Some code and utilities we incorporate (e.g. [Intel PIN](https://software.intel.com/en-us/articles/pin-a-dynamic-binary-instrumentation-tool) for semantics testing) have their own licenses and need to be downloaded separately.

Finally, we would like to thank [DARPA](http://www.darpa.mil/) for their sponsorship of McSema development and their continued support. This project would not have been possible without them.
