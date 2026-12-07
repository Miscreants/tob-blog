// The blog's folder tree — the spine of every page. Posts live in exactly one
// folder (`location`) and may be cross-listed in others (`alsoIn`); both are
// paths into this tree, e.g. "fuzzing-testing/fuzzing".
//
// Folder names and blurbs are from the Figma directory boards. A blurb is one
// sentence: the folder header shows it as is, subfolder rows lowercase it. Post counts are
// never written here: lib/blog.ts derives them from the posts collection.

export interface Folder {
  /** Path segment, kebab-case. */
  slug: string;
  /** One-line summary shown in the folder header and subfolder rows. */
  blurb?: string;
  /** Display title for the folder page; falls back to the slug. */
  title?: string;
  children?: Folder[];
}

export interface FolderGroup {
  /** Uppercase heading in the tree. */
  label: string;
  /** Index groups are cross-cutting lists, marked @ in the tree (ls -F symlink). */
  kind: "topic" | "index" | "about";
  folders: Folder[];
  /** Pages that sit in the tree but aren't folders (authors@). Drawn as
   *  index rows after the folders; posts can't be filed in them. */
  links?: { slug: string; href: string }[];
}

export const directory: FolderGroup[] = [
  {
    label: "Topics",
    kind: "topic",
    folders: [
      {
        slug: "ai",
        title: "AI",
        blurb: "Machine learning security, AI-assisted auditing and agent tooling.",
        children: [
          { slug: "machine-learning", title: "Machine learning" },
          { slug: "agents-mcp", title: "Agents & MCP" },
        ],
      },
      { slug: "blockchain", title: "Blockchain", blurb: "Smart contracts, DeFi protocols and the tools we use to audit them." },
      {
        slug: "cryptography",
        title: "Cryptography",
        blurb: "Applied cryptography, protocol reviews and post-quantum migration.",
        children: [
          { slug: "applied", title: "Applied cryptography" },
          { slug: "post-quantum", title: "Post-quantum" },
          { slug: "zero-knowledge", title: "Zero-knowledge" },
          { slug: "confidential-computing", title: "Confidential computing" },
        ],
      },
      {
        slug: "program-analysis",
        title: "Program analysis",
        blurb: "Static and dynamic analysis, symbolic execution and reverse engineering.",
        children: [
          { slug: "static-analysis", title: "Static analysis" },
          { slug: "dynamic-analysis", title: "Dynamic analysis" },
          { slug: "symbolic-execution", title: "Symbolic execution" },
          { slug: "reverse-engineering", title: "Reverse engineering" },
        ],
      },
      {
        slug: "fuzzing-testing",
        title: "Fuzzing & testing",
        blurb: "Fuzzing, mutation testing and benchmarks.",
        children: [
          { slug: "fuzzing", title: "Fuzzing", blurb: "Coverage-guided, snapshot and differential fuzzing." },
          { slug: "mutation-testing", title: "Mutation testing", blurb: "Finding the gaps your test suite misses." },
        ],
      },
      { slug: "compilers", title: "Compilers", blurb: "Compiler internals, LLVM and the security properties of generated code." },
      {
        slug: "vulnerabilities",
        title: "Vulnerabilities",
        blurb: "Bugs we found, how we exploited them and how they were fixed.",
        children: [
          { slug: "exploits", title: "Exploits" },
          { slug: "disclosures", title: "Disclosures" },
          { slug: "mitigations", title: "Mitigations" },
        ],
      },
      {
        slug: "secure-engineering",
        title: "Secure engineering",
        blurb: "Building software that stays secure: AppSec, supply chain and assurance.",
        children: [
          { slug: "appsec", title: "AppSec" },
          { slug: "supply-chain", title: "Supply chain" },
          { slug: "assurance", title: "Assurance" },
        ],
      },
      { slug: "systems", title: "Systems", blurb: "Operating systems, firmware, hardware and the layers between." },
      {
        slug: "programs",
        title: "Programs",
        blurb: "Long-running initiatives and research programs.",
        children: [
          { slug: "patch-the-planet", title: "Patch the Planet" },
          { slug: "aixcc", title: "AIxCC" },
          { slug: "darpa", title: "DARPA" },
          { slug: "internships", title: "Internships" },
        ],
      },
    ],
  },
  {
    label: "Indexes",
    kind: "index",
    folders: [
      { slug: "tools", title: "Tools", blurb: "Every post that ships or extends one of our open-source tools." },
      { slug: "languages", title: "Languages", blurb: "Posts grouped by the language they target.", children: [{ slug: "go", title: "Go" }, { slug: "rust", title: "Rust" }, { slug: "c-cpp", title: "C/C++" }] },
    ],
  },
  {
    label: "About",
    kind: "about",
    folders: [{ slug: "company", title: "Company", blurb: "News from Trail of Bits: people, events and announcements." }],
    links: [{ slug: "authors", href: "/authors/" }],
  },
];

/** Post types, in filter-bar order. */
export const postTypes = ["post", "release", "guide", "essay", "talk", "news", "review", "log"] as const;
export type PostType = (typeof postTypes)[number];
