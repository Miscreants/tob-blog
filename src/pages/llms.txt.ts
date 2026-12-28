// /llms.txt — a guide to the blog for AI agents (https://llmstxt.org). Copy
// carried over from the old blog; links and topic counts come from the posts.
import type { APIRoute } from "astro";
import { folderCounts, folderHref, folders, getPosts, postHref } from "../lib/blog";
import { site } from "../data/site";

const FEATURED: [id: string, note: string][] = [
  ["ecdsa-handle-with-care", "Widely-cited guide to cryptographic pitfalls in ECDSA implementations"],
  ["announcing-the-trail-of-bits-testing-handbook", "Comprehensive methodology for security testing"],
  ["our-audit-of-pypi", "Security assessment of Python's package infrastructure"],
  ["unleashing-medusa-fast-and-scalable-smart-contract-fuzzing", "Fast, parallelized smart contract fuzzing"],
  ["threat-modeling-the-trail-of-bits-way", "Our systematic approach to identifying security risks"],
  ["prompt-injection-to-rce-in-ai-agents", "How prompt injection can lead to code execution"],
];

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const counts = folderCounts(posts);
  const abs = (path: string) => new URL(path, site.url).href;

  const featured = FEATURED.map(([id, note]) => {
    const post = posts.find((p) => p.id === id);
    if (!post) throw new Error(`llms.txt: featured post "${id}" not found`);
    return `- [${post.data.title}](${abs(postHref(post))}): ${note}`;
  });
  const topics = [...folders.values()]
    .filter((f) => counts[f.path] > 0)
    .map((f) => `${"  ".repeat(f.depth)}- [${f.title}](${abs(folderHref(f.path))}): ${counts[f.path]} ${counts[f.path] === 1 ? "post" : "posts"}`);

  const body = `# ${site.name}

> Trail of Bits is a security research and consulting firm. This blog publishes technical content on software security, cryptography, blockchain security, program analysis, and secure software development.

Trail of Bits has been publishing security research since 2012. The blog covers:

- Vulnerability research and disclosure
- Security tools and techniques (fuzzing, static analysis, symbolic execution)
- Blockchain and smart contract security
- Cryptography implementation and analysis
- AI/ML security
- Secure software development practices
- Open source security tool releases

## Contact

- X/Twitter: [@trailofbits](https://x.com/trailofbits)
- Mastodon: [@trailofbits@infosec.exchange](https://infosec.exchange/@trailofbits)
- LinkedIn: [trail-of-bits](https://www.linkedin.com/company/trail-of-bits/)
- Website: [trailofbits.com](https://www.trailofbits.com)

## Open Source Tools

Trail of Bits develops and maintains security tools used across the industry:

**Smart Contract Security** (github.com/crytic):
- [Slither](https://github.com/crytic/slither): Static analyzer for Solidity and Vyper smart contracts
- [Echidna](https://github.com/crytic/echidna): Property-based fuzzer for Ethereum smart contracts
- [Medusa](https://github.com/crytic/medusa): Parallelized, coverage-guided smart contract fuzzer
- [Building Secure Contracts](https://github.com/crytic/building-secure-contracts): Guidelines and training for secure smart contract development

**Program Analysis** (github.com/trailofbits):
- [Buttercup](https://github.com/trailofbits/buttercup): AI-powered vulnerability detection and patching
- [Fickling](https://github.com/trailofbits/fickling): Python serialization decompiler and static analyzer for ML security
- [It-Depends](https://github.com/trailofbits/it-depends): Dependency graph and SBOM generator
- [Semgrep Rules](https://github.com/trailofbits/semgrep-rules): Security-focused static analysis queries

## Featured Posts

Foundational posts that define our approach to security:

${featured.join("\n")}

## Feeds

- [RSS Feed](${abs("/rss.xml")}): The 50 newest posts
- [JSON Index](${abs("/search.json")}): Machine-readable index of every post, folder and author

## Topics

${topics.join("\n")}

## Optional

- [Authors](${abs("/authors/")}): Browse posts by author
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
