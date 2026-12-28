---
title: "Magnifier: An Experiment with Interactive Decompilation"
description: "Today, we are releasing Magnifier, an experimental reverse engineering user interface I developed during my internship."
type: post
location: program-analysis/static-analysis
alsoIn: [programs/internships]
authors: ["Alan Chang"]
date: 2022-08-25
image: ../../assets/og/magnifier-an-experiment-with-interactive-decompilation.jpg
featured: false
---

Today, we are releasing Magnifier, an experimental reverse engineering user interface I developed during my internship. Magnifier asks, “What if, as an alternative to taking handwritten notes, reverse engineering researchers could interactively reshape a decompiled program to reflect what they would normally record?” With Magnifier, the decompiled C code isn’t the end—it’s the beginning.

Decompilers are essential tools for researchers. They transform program binaries from assembly code into source code, typically represented as C-like code. A researcher’s job starts where decompilers leave off. They must make sense of a decompiled program’s logic, and the best way to drill down on specific program paths or values of interest is often pen and paper. This is obviously tedious and cumbersome, so we chose to prototype an alternative method.

![The Magnifier UI in action](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/e7de1f209f7246eb611c7f69839b8feb-hu-11b1e395ce801cfc.webp)

*The Magnifier UI in action*

## Decompilation at Trail of Bits

Trail of Bits is working on multiple open-source projects related to program decompilation: [Remill](https://github.com/lifting-bits/remill), [Anvill](https://github.com/lifting-bits/anvill), [Rellic](https://github.com/lifting-bits/rellic), and now [Magnifier](https://github.com/trailofbits/magnifier). The Trail of Bits strategy for decompilation is to progressively lift compiled programs through a tower of intermediate representations (IRs); Remill, Anvill, and Rellic work together to achieve this. This multi-stage approach helps break down the problem into smaller components:

1.  Remill represents machine instructions in terms of LLVM IR.
2.  Anvill transforms machine code functions into LLVM functions.
3.  Rellic transforms the LLVM IR into C code via the Clang AST.

Theoretically, a program may be transformed at any pipeline stage, and Magnifier proves this theory. Using Magnifier, researchers can interactively transform Anvill’s LLVM IR and view the C code produced by Rellic instantaneously.

## It started as a REPL

Magnifier started its life as a command-line read-eval-print-loop (REPL) that lets users perform a variety of LLVM IR transformations using concise commands. [Here is an example of one of these REPL sessions.](https://asciinema.org/a/vFbEK6CcHoPhYkDpSn2XD3fwE) The key transformations exposed were:

-   Function optimization using LLVM
-   Function inlining
-   Value substitution with/without constant folding
-   Function pointer devirtualization

Magnifier’s first goal was to describe the targets being transformed; depending on the type of transformation, these targets could be instructions, functions, or other objects. To describe these targets consistently and hide some implementation details, Magnifier assigns a unique, opaque ID to all functions, function parameters, basic blocks, and IR instructions.

Magnifier’s next important goal was to track instruction provenance across transformations and understand how instructions are affected by operations. To accomplish this, it introduces an additional source ID. (For unmodified functions, source IDs are the same as current IDs.) Then during each transformation, a new function is created that propagates the source IDs but generates new, unique current IDs. This solution ensures that no function is mutated in place, facilitating before-and-after comparisons of transformations while tracking their provenance.

Lastly, for transformations such as value substitution, Magnifier enables the performance of additional transformations in the form of constant folding. These extra transformations are often desirable. To accommodate different use cases, Magnifier provides granular control over each transformation in the form of a universal substitution interface. This interface allows users to monitor all the transformations and selectively allow, reject, or modify substitution steps as they see fit.

Here’s an example of transformations in action using Magnifier REPL.

First, a few functions are defined as follows:

![C functions defined for the Magnifier REPL example](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/0151e6efab5d34e8e6d8c53d0f979120-hu-d8c67c7bab670bac.webp)

Here’s the same “mul2” function in annotated LLVM IR:

![Annotated LLVM IR for the mul2 function](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/5872994239d30fc1bfb4ac52c7745e07-hu-c68213ec8df84641.webp)

The opaque IDs and the provenance IDs are shown. “XX|YY” means “XX” is the current ID, and “YY” is the source ID. The IDs in this example are:

Function: 44  
Parameter “a”: 45  
Basic block (entry): 51  
Instruction “ret i32”: 50

Now, substitution takes place that sets the parameter “a” to 10:

![LLVM IR after substituting parameter a with 10](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/50e840376fffef170dc56145d8a15bb8-hu-b1ca8503c48b3dcf.webp)

The “perform substitution” message at the top shows that a value substitution has happened. Looking at the newly transformed function, each instruction has a new current ID, but the source IDs still track the original function and instructions. Also, a call to “@llvm.assume” is inserted to document the value substitution.

Next, the “b” parameter is substituted for 20, and the two calls to “addOne” are inlined:

![LLVM IR after substituting parameter b and inlining the addOne calls](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/d44601757a73665da64743b903d938f7-hu-3d930a27120d87f9.webp)

The end result is surprisingly simple. We now have a function that calls “@llvm.assume” on “a” and “b” then returns just 231. The constant folding here shows Magnifier’s ability to evaluate simple functions.

## MagnifierUI: A More Intuitive Interface

While the combination of a shared library plus REPL is a simple and flexible solution, it’s not the most ideal setup for researchers who just want to use Magnifier as a tool to reverse-engineer binaries. This is where the MagnifierUI comes in.

The MagnifierUI consists of a Vue.js front end and a C++ back end, and it uses multi-session WebSockets to facilitate communication between the two. The MagnifierUI not only exposes most of the features Magnifier has to offer, but it also integrates [Rellic](https://github.com/lifting-bits/rellic), the LLVM IR-to-C code decompiler, to show side-by-side C code decompilation results.

We can try performing the same set of actions as before using the MagnifierUI:

![Use the Upload button to open a file.](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/dee9aa2c22c09195bc5b8f9eec237f78-hu-85d4bc568aa4b3a3.webp)

*Use the Upload button to open a file.*

![The Terminal view exposes the same set of Magnifier commands, which we can use to substitute the value for the first argument.](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/fb51c8e09e22cfe8d206817598c63e61-hu-8b73e7f859e55940.webp)

*The Terminal view exposes the same set of Magnifier commands, which we can use to substitute the value for the first argument.*

![The C code view and the IR view are automatically updated with the new value. We can do the same for the second parameter.](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/95cd1748f5b786d23a8c5436fef89b31-hu-2e53381b61eadfc1.webp)

*The C code view and the IR view are automatically updated with the new value. We can do the same for the second parameter.*

![Clicking an IR instruction selects it and highlights the related C code. We can then inline the selected instruction using the Inline button. The same can be done for the other call instruction.](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/7f5055c112d87beba1ead28335db7fdc-hu-9ccd1fee3d90094f.webp)

*Clicking an IR instruction selects it and highlights the related C code. We can then inline the selected instruction using the Inline button. The same can be done for the other call instruction.*

![After inlining both function calls, we can now optimize the function using the Optimize button. This uses all the available LLVM optimizations.](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/826446f4139dd04260ce5c46764cbbac-hu-3f3293a5b1530229.webp)

*After inlining both function calls, we can now optimize the function using the Optimize button. This uses all the available LLVM optimizations.*

![Simplified the function down to returning a constant value](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/323c30675f876799b5c115ebed8ca8c6-hu-bceee3ea78baac8b.webp)

*Simplified the function down to returning a constant value*

Compared to using the REPL, the MagnifierUI is more visual and intuitive. In particular, the side-by-side view and instruction highlighting make reading the code a lot easier.

## Capturing the flag with LLVM optimizations

As briefly demonstrated above, we can leverage the LLVM library in various ways, including its fancy IR optimizations to simplify code. However, a new example is needed to fully demonstrate the power of Magnifier’s approach.

Here we have a “mystery” function that calls “fibIter(100)” to obtain a secret value:

![Mystery function that calls fibIter(100) to obtain a secret value](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/05adb384cbcdee4a0fd05865006b9504-hu-db86c517051acbd8.webp)

It would be convenient to find this secret value without running the program dynamically (which could be difficult if anti-debugging methods are in place) or manually reverse-engineering the “fibIter” function (which can be time-consuming). Using the MagnifierUI, we can solve this problem in just two clicks!

![Select the “fibIter” function call instruction and click the “Inline” button](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/a35acf0c76030103d685790e7ef6dfc3-hu-cf31e2a734abdcc7.webp)

*Select the “fibIter” function call instruction and click the “Inline” button*

![With the function inlined, we can now “Optimize”!](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/ff9057acdba1cc7ad0973a7e903592f6-hu-89de1450a480efca.webp)

*With the function inlined, we can now “Optimize”!*

![Rellic's decompiled result showing the 100th Fibonacci number as an unsigned integer](../../assets/posts/magnifier-an-experiment-with-interactive-decompilation/4854622c2241d858527761d02dcd9b72.jpg)

*Here’s our answer: 3314859971, the “[100th Fibonacci number](https://www.wolframalpha.com/input?i=100th+fibonacci+number)” that Rellic has tried to fit into an unsigned integer.*

This example shows Magnifier’s great potential for simplifying the reverse-engineering process and making researchers’ lives easier. By leveraging all the engineering wisdom behind LLVM optimizations, Magnifier can reduce even a relatively complex function like “fibIter,” which contains loops and conditionals, down to a constant.

## Looking toward the Future of Magnifier

I hope this blog post sheds some light on how Trail of Bits approaches the program decompilation challenge at a high level and provides a glimpse of what an interactive compiler can achieve with the Magnifier project.

Magnifier certainly needs additional work, from adding support for transformation types (with the hope of eventually expressing full patch sets) to integrating the MagnifierUI with tools like Anvill to directly ingest binary files. Still, I’m very proud of what I’ve accomplished with the project thus far, and I look forward to what the future holds for Magnifier.

I would like to thank my mentor Peter Goodman for all his help and support throughout my project as an intern. I learned a great deal from him, and in particular, my C++ skills improved a lot with the help of his informative and detailed code reviews. He has truly made this experience unique and memorable!
