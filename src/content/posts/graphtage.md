---
title: "Graphtage: A New Semantic Diffing Tool"
description: "Graphtage is a command line utility and underlying library for semantically comparing and merging tree-like structures such as JSON, JSON5, XML, HTML, YAML, and TOML files. Its name is a portmanteau of “graph” and “graftage” (i.e., the horticultural practice of joining two trees together so they grow as one). Read on for what Graphtage does differently and better, why we developed it, how it works, and directions for using it as a library."
type: post
location: programs/darpa
alsoIn: []
authors: ["Evan Sultanik"]
date: 2020-08-28
image: ../../assets/og/graphtage.png
featured: false
---

Graphtage is a command line utility and underlying library for semantically comparing and merging tree-like structures such as JSON, JSON5, XML, HTML, YAML, and TOML files. Its name is a portmanteau of “graph” and “graftage” (i.e., the horticultural practice of joining two trees together so they grow as one). Read on for:

-   What Graphtage does differently and better
-   Why we developed it
-   How it works
-   Directions for using it as a library

## All sorts of good

Graphtage lets you see what’s different between two files quickly and easily, but it *isn’t* a standard line-oriented comparison tool like `diff`. Graphtage is semantically aware, which allows it to map differences across unordered structures like JSON dicts and XML element tags. You can even compare files that are in two different formats! And when paired with our [PolyFile tool](/program-analysis/dynamic-analysis/two-new-tools-that-tame-the-treachery-of-files/), you can semantically diff arbitrary file formats.

Tree-like file formats are becoming increasingly common as a means for transmitting and storing data. If you’ve ever wrangled a gnarly REST API, disentangled the output of a template-generated webpage, or confabulated a config file (and subsequently needed to figure out which specific change was the one that made things work), you’ve probably fought with—and been disappointed by—the current state of open-source semantic diffing tools.

Graphtage solves these problems. It’s available today. To install the utility, run:

```bash
pip3 install graphtage
```

[Grab the source code here.](https://github.com/trailofbits/graphtage)

## How are existing diff tools insufficient?

Ordered nodes in the tree (e.g., JSON lists) and, in particular, mappings (e.g., JSON dicts) are challenging. Most extant diffing algorithms and utilities assume that the structures are ordered. Take this JSON as an example:

```json
# original.json
{
    "foo": [1, 2, 3, 4],
    "bar": "testing"
}
```

```json
# modified.json
{
    "foo": [2, 3, 4, 5],
    "zab": "testing",
    "woo": ["foobar"]
}
```

Existing tools effectively canonicalize the JSON (e.g., sort dictionary elements by key and format lists with one item per line), and then perform a traditional diff. We don’t need no fancy tools for that! Here’s effectively what they do:

```bash
cat original.json | jq -M --sort-keys > original.canonical.json
cat modified.json | jq -M --sort-keys > modified.canonical.json
diff -u original.canonical.json modified.canonical.json
```

```diff
    {
    -  "bar": "testing",
       "foo": [
    -    1,
         2,
         3,
    -    4
    -  ]
    +    4,
    +    5
    +  ],
    +  "woo": [
    +    "foobar"
    +  ],
    +  "zab": "testing"
    }
```

That result is not very useful, particularly if the input files are large. The problem is that changing dict keys breaks the diff: Since “bar” was changed to “zab,” the canonical representation changed, and the traditional diff algorithm considered them separate edits (lines 2 and 15 of the diff).

In contrast, here is Graphtage’s output for the same pair of files:

![Terminal screenshot of Graphtage’s diff output comparing original.json and modified.json, with the “bar”/“zab” key rename, the “1” removal and “5” addition in the foo list, and the new “woo” key all highlighted in red and green](../../assets/posts/graphtage/458000e91373d426987598e7d58b955f-hu-78955ac3f8e80b28.webp)

## Why hasn’t this been done before?

In general, optimally mapping one graph to another [cannot be executed in polynomial time](https://en.wikipedia.org/wiki/Graph_isomorphism_problem), and is therefore not tractable for graphs of any useful size (unless P=NP). This is true even for restricted classes of graphs like [DAGs](https://en.wikipedia.org/wiki/Directed_acyclic_graph). However, trees and forests are special cases that can be mapped in polynomial time, with reasonable constraints on the types of edits possible. Graphtage exploits this.

## How do it know?

Graphtage’s diffing algorithms operate on an [intermediate representation](https://en.wikipedia.org/wiki/Intermediate_representation) rather than on the data structures of the original file format. This allows Graphtage to have generic comparison algorithms that can work on any input file type. Therefore, to add support for a new file type, all one needs to do is “lift” it to the intermediate representation. Likewise, one only needs to implement support for a new type of edit once, and it will immediately be available to apply against all supported filetypes. Using an intermediate representation has the added benefit of allowing cross-format comparisons and formatting translations: Graphtage will happily diff a JSON file against a YAML file, formatting the diff output in TOML syntax.

Graphtage matches ordered sequences like lists using an “[online](https://en.wikipedia.org/wiki/Online_algorithm)” “[constructive](https://en.wikipedia.org/wiki/Constructive_proof)” implementation of the [Levenshtein distance metric](https://en.wikipedia.org/wiki/Levenshtein_distance), similar to the [Wagner–Fischer algorithm](https://en.wikipedia.org/wiki/Wagner%E2%80%93Fischer_algorithm). The algorithm starts with an unbounded mapping and iteratively improves it until the bounds converge, at which point the optimal edit sequence is discovered.

Dicts are matched by solving the [minimum weight matching problem](https://en.wikipedia.org/wiki/Assignment_problem) on the complete bipartite graph from key/value pairs in the source dict to key/value pairs in the destination dict.

Graphtage is a command line utility, but it can just as easily be used as a library. One can [interact with Graphtage directly from Python](https://trailofbits.github.io/graphtage/latest/library.html), and extend it to support new file formats and edit types.

## Next up for Graphtage

We think Graphtage is pretty nifty. You can also use Graphtage in conjunction with our [PolyFile tool](/program-analysis/dynamic-analysis/two-new-tools-that-tame-the-treachery-of-files/) to semantically diff arbitrary file formats, even if they aren’t naturally tree-based. Try it, and [let us know](https://empireslacking.herokuapp.com/) how you use it.

We also plan to extend Graphtage to work on abstract syntax trees, which will allow your source code diffs to tell you things like which variables were changed and whether code blocks were reordered. If you have a similarly nifty idea for a new feature, [please share it with us](https://github.com/trailofbits/graphtage/issues)!

*Note: This tool was partially developed with funding from the Defense Advanced Research Projects Agency (DARPA) on the SafeDocs project. The views, opinions, and/or findings expressed are those of the authors and should not be interpreted as representing the official views or policies of the Department of Defense or the U.S. Government.*
