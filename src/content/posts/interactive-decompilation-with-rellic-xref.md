---
title: "Interactive decompilation with rellic-xref"
description: "Rellic is a framework for analyzing and decompiling LLVM modules into C code, implementing the concepts described in the original paper presenting the Dream decompiler and its successor, Dream++."
type: post
location: compilers
alsoIn: [program-analysis/static-analysis]
authors: ["Francesco Bertolaccini"]
date: 2022-05-17
featured: false
---

Rellic is a framework for analyzing and decompiling LLVM modules into C code, implementing the concepts described in [the original paper presenting the Dream decompiler](https://net.cs.uni-bonn.de/fileadmin/ag/martini/Staff/yakdan/dream_ndss2015.pdf) and [its successor, Dream++](https://net.cs.uni-bonn.de/fileadmin/ag/martini/Staff/yakdan/dream_oakland2016.pdf). It recently made an appearance on this blog when I presented [`rellic-headergen`](/compilers/c-your-data-structures-with-rellic-headergen/), a tool for extracting debug metadata from LLVM modules and turning them into compilable C header files. In this post, I am presenting a tool I developed for exploring the relationship between the original LLVM module and its decompiled C version: `rellic-xref`.

![rellic-xref’s interface](../../assets/posts/interactive-decompilation-with-rellic-xref/3cb8243c30ec600edf4354ea3743a7af-hu-843c962f66dc7a96.webp)

*rellic-xref’s interface*

## rellic-xref

I was tasked with improving the quality of the “provenance information” (i.e., information about how each LLVM instruction relates to the final decompiled code) produced by Rellic. However, the main front end for Rellic (a tool called `rellic-decomp` that produces C source code in a “batch processing” style) does not give much information about what is happening under the hood. Most importantly, it does not print any of the provenance info I was interested in.

To solve this problem, I developed `rellic-xref` as a web interface so that Rellic can be used in an interactive and graphical way. `rellic-xref` spins up a local web server and serves as an interface to the underlying decompiler. When a user uploads an LLVM module, a textual representation of the module is presented in the right-hand pane. The user can then run a variety of preprocessing steps on the LLVM bitcode or proceed to the decompilation step. Preprocessing is sometimes required when the module contains instructions that are not yet supported by the decompilation engine.

Once the module has been decompiled, the original module and decompiled source code are shown side by side:

![Original module and decompiled source code](../../assets/posts/interactive-decompilation-with-rellic-xref/0805d05bc9550b510107152f2caf85ed-hu-4d8e5a5ec9b9939c.webp)

*Original module and decompiled source code*

The main attraction of the tool is already available at this point: hovering your mouse over parts of the decompiled source code will highlight the instructions that led to its generation, and vice versa.

## The refinement process

The source code that’s produced straight out of the decompiler is not quite as pretty as it could be. To fix this, Rellic offers a series of refinement passes that make the code more readable. These refinement passes are normally executed iteratively, and the order in which these passes are executed is hard-coded in `rellic-decomp`. For example, pressing the “Use default chain” button loads `rellic-decomp`’s default pass configuration into `rellic-xref`.

![Refinement passes offered by Rellic](../../assets/posts/interactive-decompilation-with-rellic-xref/3932a3c55c23116af3141df81eb48edb-hu-2e063f38d08857d1.webp)

*Refinement passes offered by Rellic*

The default chain consists of passes that are executed only once and passes that are computed iteratively to search for a fixed point. However, `rellic-xref` gives users the ability to change the order and the way in which the refinement passes are run: passes can be removed (using the “x” buttons in the figure above) and inserted at will.

Although the Rellic passes operate on the Clang abstract syntax tree (AST), they are not suitable for any generic C program, as they rely on assumptions about how the decompilation process generates them. In particular, the decompiled code is initially in a form similar to single static assignment (SSA), reflecting the fact that it is directly generated from LLVM bitcode, which is itself in SSA form.

## Refinement passes

For those who are unfamiliar with Rellic’s refinement passes, we provide descriptions of these passes followed by an example of how they refine the code.

**Dead statement elimination**  
This pass removes statements from the AST that do not cause any side effects. For example, “null” statements (lone semicolons) and several types of expressions can be safely removed.

<table>
<thead><tr><th>Original</th><th>Refined</th></tr></thead>
<tbody>
<tr><td>

```text marks
void foo() {
    int a;
    a = 3;
    <s class="tint-red">a;</s>
    bar(a);
}
```

</td><td>

```
void foo() {
    int a;
    a = 3;
    bar(a);
}
```

</td></tr>
</tbody>
</table>

**Z3 condition simplification**  
This pass uses the Z3 SMT solver to improve the quality of `if` and `while` conditions by reducing their size as much as possible. It works in a recursive manner by inspecting the syntax tree of each condition and pruning any branch that it finds to be trivially true or false.

<table>
<thead><tr><th>Original</th><th>Refined</th></tr></thead>
<tbody>
<tr><td>

```text marks
if(<s class="tint-red">1U &&</s> x == 3) {
    foo(x);
}
```

</td><td>

```
if(x == 3) {
    foo(x);
}
```

</td></tr>
<tr><td>

```text marks
if(<s class="tint-red">x != 3 || x == 3</s>) {
    foo(x);
}
```

</td><td>

```text marks
if(<span class="tint-green">1U</span>) {
    foo(x);
}
```

</td></tr>
</tbody>
</table>

**Nested condition propagation**  
As the name suggests, this pass propagates conditions from parent statements to their children. In practical terms, this means that conditions in parent `if` and `while` statements are assumed to be true in nested `if` and `while` statements.

<table>
<thead><tr><th>Original</th><th>Refined</th></tr></thead>
<tbody>
<tr><td>

```text marks
if(x == 0) {
    if(<s class="tint-red">x == 0</s> && y == 1) {
        bar();
    }
}
```

</td><td>

```text marks
if(x == 0) {
    if(<span class="tint-green">1U</span> && y == 1) {
        bar();
    }
}
```

</td></tr>
</tbody>
</table>

**Nested scope combination**  
This one is pretty simple: any statement that appears in a compound statement or in a trivially true `if` statement can be extracted and put into the parent scope. This pass works on the assumption that all local variables have been declared at the beginning of the function.

<table>
<thead><tr><th>Original</th><th>Refined</th></tr></thead>
<tbody>
<tr><td>

```text marks
void foo() {
    int x;
    int y;
    <s class="tint-red">{</s>
        x = 1;
    <s class="tint-red">}</s>
    <s class="tint-red">if(1U) {</s>
        y = 1;
    <s class="tint-red">}</s>
}
```

</td><td>

```
void foo() {
    int x;
    int y;
    x = 1;
    y = 1;
}
```

</td></tr>
</tbody>
</table>

**Condition-based refinement**  
This pass recognizes when a scope contains two adjacent `if` statements that have opposite conditions and merges them into an `if-else` statement.

<table>
<thead><tr><th>Original</th><th>Refined</th></tr></thead>
<tbody>
<tr><td>

```text marks
if(a == 42) {
    foo();
}
<s class="tint-red">if(!(a == 42))</s> {
    bar();
}
```

</td><td>

```text marks
if(a == 42) {
    foo();
} <span class="tint-green">else</span> {
    bar();
}
```

</td></tr>
</tbody>
</table>

**Reachability-based refinement**  
Similar to the condition-based refinement pass, this one recognizes when successive `if` statements have exclusive but not opposite reaching conditions and rearranges them into `if-else-if` statements.

<table>
<thead><tr><th>Original</th><th>Refined</th></tr></thead>
<tbody>
<tr><td>

```text marks
if(a == 42) {
    foo();
}
if(<s class="tint-red">!(a == 42) &&</s> b == 13) {
    bar();
}
```

</td><td>

```text marks
if(a == 42) {
    foo();
} <span class="tint-green">else</span> if(b == 13) {
    bar();
}
```

</td></tr>
</tbody>
</table>

**Loop refinement**  
This pass recognizes `if` statements that should be responsible for terminating infinite `while` loops. It refactors the code to create loops with conditions.

<table>
<thead><tr><th>Original</th><th>Refined</th></tr></thead>
<tbody>
<tr><td>

```text marks
while(<s class="tint-red">true</s>) {
    <s class="tint-red">if(a == 42) {</s>
        <s class="tint-red">break;</s>
    <s class="tint-red">}</s>
    foo();
}
```

</td><td>

```text marks
while(<span class="tint-green">!(a == 42)</span>) {
    foo();
}
```

</td></tr>
</tbody>
</table>

**Expression combination**  
This pass performs a number of simplifications, such as turning pointer arithmetic into array accesses and removing superfluous casts.

| Original | Refined |
| --- | --- |
| `*&x` | `x` |
| `!(x == 5)` | `x != 5` |
| `(&expr)->field` | `expr.field` |

**Condition normalization**  
This is the only pass that is not used in the default refinement chain. The purpose of this pass is to turn conditions into conjunctive normal form to reveal more opportunities for simplification. Unfortunately, it also tends to produce exponentially large conditions—literally!—so it is best used sparingly and only as a very last step before applying a final simplification using Z3.

## I’m sold! How do I use it?

Just follow the instructions in the [README](https://github.com/lifting-bits/rellic/blob/master/tools/xref/README.md) and you’ll have an instance of `rellic-xref` running in no time.

## Closing thoughts

`rellic-xref` turns the traditionally batch-oriented Rellic into a more interactive tool that provides insight into the decompilation and refinement process. It is also a glimpse into what the Rellic framework could be used for. For instance, what if the user had more control over the underlying Clang AST? Allowing custom variable renaming and retyping, for example, would go a long way in making Rellic feel like a proper component of a reverse engineering suite. Further work on `rellic-xref` (or development of a similar tool) could give users more control over the Clang AST in this way.

Rellic’s passes operate directly at the C AST level and heavily use Clang’s APIs. This was both a blessing and a curse as I worked with Rellic. For instance, calling the Clang AST “abstract” is a bit of a misnomer, as it has characteristics of both an abstract and a concrete syntax tree. For example, it contains information about positions of tokens and comments but also things that are not actually present in the source code text, like implicit casts. My experience with Rellic has taught me that the Clang AST interface is not really meant to be used as a mutable resource, and it has more of a write-once, read-many semantics. We have plans to migrate Rellic for use in an upcoming project featuring MLIR, which may help in this regard. However, that is beyond the scope of this blog post.

I’d like to thank my mentor, Peter Goodman, for his guidance during my internship and Marek Surovič for his precious feedback on my work with Rellic. Working at Trail of Bits continues to prove to be a great experience full of gratifying moments.
