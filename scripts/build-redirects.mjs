// Writes public/_redirects: every URL of the old Hugo blog → its page here.
// Runs before `astro build`. Post targets are looked up from each post's
// current `location`, so re-filing a post never leaves a stale redirect.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTS = path.join(ROOT, "src/content/posts");

// Old category slug → folder. Categories with no folder of their own go to a
// search for the term.
const CATEGORIES = {
  "ai/agents-mcp": ["mcp", "prompt-injection", "multi-agent-systems"],
  "ai/machine-learning": ["machine-learning", "large-language-models"],
  ai: ["ai", "artificial-intelligence"],
  blockchain: ["blockchain", "ethereum", "stablecoins", "cold-storage", "invariant-development", "crytic"],
  "cryptography/post-quantum": ["post-quantum"],
  "cryptography/zero-knowledge": ["zero-knowledge"],
  "cryptography/confidential-computing": ["confidential-computing", "trusted-execution-environment"],
  "cryptography/applied": ["threshold-signatures"],
  cryptography: ["cryptography"],
  compilers: ["compilers", "llvm", "mlir", "vast"],
  "program-analysis/symbolic-execution": ["symbolic-execution"],
  "program-analysis/reverse-engineering": ["reversing", "binary-analysis"],
  "program-analysis/static-analysis": ["static-analysis"],
  "program-analysis/dynamic-analysis": ["dynamic-analysis"],
  "program-analysis": ["program-analysis"],
  "fuzzing-testing/fuzzing": ["fuzzing", "snapshot-fuzzing"],
  "fuzzing-testing/mutation-testing": ["mutation-testing"],
  "fuzzing-testing": ["testing", "benchmarking"],
  "vulnerabilities/exploits": ["exploits", "remote-code-execution", "capture-the-flag", "attacks", "malware"],
  "vulnerabilities/disclosures": ["vulnerability-disclosure"],
  "vulnerabilities/mitigations": ["mitigations", "memory-safety"],
  vulnerabilities: ["vulnerabilities"],
  "secure-engineering/supply-chain": ["supply-chain", "ecosystem-security"],
  "secure-engineering/assurance": ["audits", "threat-modeling", "design-review"],
  "secure-engineering/appsec": ["application-security", "authentication", "operational-security", "privacy", "testing-handbook"],
  "secure-engineering": ["engineering-practice"],
  systems: ["apple", "containers", "ebpf", "kernel", "kubernetes", "linux", "windows"],
  "programs/patch-the-planet": ["patch-the-planet"],
  "programs/aixcc": ["aixcc"],
  "programs/darpa": ["darpa", "cyber-grand-challenge", "safedocs"],
  "programs/internships": ["internship-projects"],
  "languages/go": ["go"],
  "languages/rust": ["rust"],
  "languages/c-cpp": ["c"],
  tools: ["tool-release", "open-source"],
  company: [
    "announcements", "careers", "conferences", "empire-hacking", "events", "meta", "people", "policy",
    "press-release", "products", "sponsorships", "training", "working-at-trail-of-bits", "year-in-review",
  ],
};
const SEARCHED = [
  "binary-ninja", "codeql", "echidna", "education", "guides", "iverify", "java", "manticore", "mcsema", "osquery",
  "paper-review", "podcast", "recursion", "research-practice", "ruby", "semgrep", "sinter", "slither",
];

// The old site kept accents in author URLs, and spelled two of them differently.
const AUTHORS = {
  "paweł-płatek": "pawel-platek",
  "emilio-lópez": "emilio-lopez",
  "maciej-domański": "maciej-domanski",
  "marek-surovič": "marek-surovic",
  "sophia-dantoine": "sophia-d-antoine",
  "anish-naik-marcelo-morales": "anish-naik",
};

const rules = new Map();
/** A directory URL, matched with and without its trailing slash. */
const dir = (from, to) => {
  const bare = encodeURI(from).replace(/\/$/, "");
  rules.set(`${bare}/`, to);
  rules.set(bare, to);
};

// ---- Posts ----
const target = new Map();
for (const file of fs.readdirSync(POSTS)) {
  const id = file.replace(/\.mdx?$/, "");
  const location = fs.readFileSync(path.join(POSTS, file), "utf8").match(/^location:\s*["']?([^"'\s]+)/m)?.[1];
  if (!location) throw new Error(`${file}: no location`);
  target.set(id, `/${location}/${id}/`);
}
const legacy = fs.readFileSync(path.join(ROOT, "scripts/import-posts/legacy-redirects.txt"), "utf8");
for (const line of legacy.split(/\r?\n/).filter((l) => l.startsWith("/"))) {
  const [from, to] = line.split(/\s+/);
  const id = to.split("/").filter(Boolean).at(-1);
  if (!target.has(id)) throw new Error(`legacy-redirects.txt: ${from} points at "${id}", which is not a post`);
  dir(from, target.get(id));
}

// Files the old posts served beside themselves, linked from elsewhere.
const FILES = {
  "/2022/06/21/are-blockchains-decentralized/7539c81d4b8e441403714a6c53dc14d3.pdf": "are-blockchains-decentralized",
  "/2022/06/24/managing-risk-in-blockchain-deployments/52da49b8dc3e0713b824ee9c0219bc80.pdf": "managing-risk-in-blockchain-deployments",
  "/2019/08/06/better-encrypted-group-chat/18595291f1a79e121efc81b38a773ccf.zip": "better-encrypted-group-chat",
  "/2019/08/06/better-encrypted-group-chat/384f0709b68758811f92ea39f00ea806.jpg": "better-encrypted-group-chat",
  "/2017/11/06/hands-on-the-ethernaut-ctf/e47b0159cb19af5fd06e89b13625a400.zip": "hands-on-the-ethernaut-ctf",
  "/2013/05/13/elderwood-and-the-department-of-labor-hack/f4a370150e70340b23c2e43b67d8b7f4.zip": "elderwood-and-the-department-of-labor-hack",
};
for (const [from, id] of Object.entries(FILES)) rules.set(from, `/posts/${id}/${path.posix.basename(from)}`);

// ---- Listings, authors, feeds ----
for (const [folder, cats] of Object.entries(CATEGORIES)) for (const c of cats) dir(`/categories/${c}/`, `/${folder}/`);
for (const c of SEARCHED) dir(`/categories/${c}/`, `/search/?q=${c.replaceAll("-", "+")}`);
dir("/categories/", "/");
dir("/tags/", "/");
dir("/tags/patch-the-planet/", "/programs/patch-the-planet/");
for (const [from, to] of Object.entries(AUTHORS)) dir(`/authors/${from}/`, `/authors/${to}/`);
for (let y = 2012; y <= 2026; y++) dir(`/${y}/`, `/archive/${y}/`);
dir("/feed/", "/rss.xml");
rules.set("/index.xml", "/rss.xml");
rules.set("/sitemap.xml", "/sitemap-index.xml");

// Placeholders count against Cloudflare's 100-rule dynamic limit; keep these
// few, and last. /category/ is the WordPress-era form some old posts link to.
const dynamic = [
  "/categories/:category/index.xml /rss.xml 301",
  "/categories/:category/page/* /categories/:category/ 301",
  "/category/:category/ /categories/:category/ 301",
  "/category/:category /categories/:category/ 301",
  "/authors/:author/index.xml /rss.xml 301",
];

if (rules.size > 2000) throw new Error(`${rules.size} static redirects; Cloudflare allows 2000`);
const body = [
  "# GENERATED by scripts/build-redirects.mjs — edit that file, not this one.",
  ...[...rules].map(([from, to]) => `${from} ${to} 301`),
  ...dynamic,
].join("\n");
fs.writeFileSync(path.join(ROOT, "public/_redirects"), `${body}\n`);
console.log(`[redirects] ${rules.size} static, ${dynamic.length} dynamic`);
