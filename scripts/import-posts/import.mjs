// Imports every post from blog.trailofbits.com (Hugo-rendered HTML) into
// src/content/posts as Markdown, with images under src/assets/posts/<slug>/.
//
//   node import.mjs            convert everything (HTML and images are cached)
//   node import.mjs --dry      classify and report only, write nothing
//   node import.mjs --only=N   convert the first N posts (pilot)
//
// Folder, cross-listing and type come from the live site's categories through
// RULES below — a first pass for an editor to review, see report.json.
// Posts already in the repo by hand (SKIP) are left alone.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const CACHE = path.join(HERE, ".cache/html");
const POSTS = path.join(ROOT, "src/content/posts");
const ASSETS = path.join(ROOT, "src/assets/posts");
const MEDIA = path.join(ROOT, "public/posts");
const ORIGIN = "https://blog.trailofbits.com";
const UA = { "User-Agent": "Mozilla/5.0 (content migration)" };

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const ONLY = Number(args.find((a) => a.startsWith("--only="))?.split("=")[1]) || Infinity;

// Live posts that were imported by hand before this script existed.
const SKIP = new Set([
  "/2026/04/29/extending-ruzzy-with-libafl/",
  "/2026/05/12/go-fuzzing-was-missing-half-the-toolkit.-we-forked-the-toolchain-to-fix-it./",
  "/2026/07/02/field-reports-from-patch-the-planet/",
  "/2026/06/22/introducing-patch-the-planet/",
  "/2026/07/08/mutation-testing-comes-to-daml/",
  "/2026/07/13/rust-proof-your-code-with-our-new-testing-handbook-chapter/",
  "/2026/06/30/shipping-post-quantum-cryptography-to-python/",
  "/2024/03/22/why-fuzzing-over-formal-verification/",
  "/2026/07/30/building-secure-uniswap-v4-hooks/",
]);
// Where those nine live now, so links to them from imported posts resolve.
const HAND = {
  "/2026/04/29/extending-ruzzy-with-libafl/": "/fuzzing-testing/fuzzing/extending-ruzzy-with-libafl/",
  "/2026/05/12/go-fuzzing-was-missing-half-the-toolkit.-we-forked-the-toolchain-to-fix-it./": "/fuzzing-testing/fuzzing/gosentry-brings-libafl-grade-fuzzing/",
  "/2026/07/02/field-reports-from-patch-the-planet/": "/fuzzing-testing/fuzzing/gpt-5-5-cyber-built-a-zlib-fuzzing-lab/",
  "/2026/06/22/introducing-patch-the-planet/": "/programs/patch-the-planet/introducing-patch-the-planet/",
  "/2026/07/08/mutation-testing-comes-to-daml/": "/fuzzing-testing/mutation-testing/mutation-testing-comes-to-daml/",
  "/2026/07/13/rust-proof-your-code-with-our-new-testing-handbook-chapter/": "/secure-engineering/appsec/rust-proof-your-code/",
  "/2026/06/30/shipping-post-quantum-cryptography-to-python/": "/cryptography/post-quantum/shipping-post-quantum-cryptography-to-python/",
  "/2024/03/22/why-fuzzing-over-formal-verification/": "/fuzzing-testing/fuzzing/why-fuzzing-over-formal-verification/",
  "/2026/07/30/building-secure-uniswap-v4-hooks/": "/blockchain/building-secure-uniswap-v4-hooks/",
};

// ---- Classification -------------------------------------------------------
// Live category → folder, most telling first. The first rule a post matches
// is its location; later matches become cross-listings (alsoIn).
const RULES = [
  ["press-release", "company"], ["sponsorships", "company"], ["people", "company"], ["careers", "company"],
  ["working-at-trail-of-bits", "company"], ["year-in-review", "company"], ["meta", "company"], ["announcements", "company"],
  ["patch-the-planet", "programs/patch-the-planet"], ["aixcc", "programs/aixcc"],
  ["cyber-grand-challenge", "programs/darpa"], ["safedocs", "programs/darpa"],
  ["mutation-testing", "fuzzing-testing/mutation-testing"],
  ["post-quantum", "cryptography/post-quantum"], ["zero-knowledge", "cryptography/zero-knowledge"],
  ["confidential-computing", "cryptography/confidential-computing"], ["trusted-execution-environment", "cryptography/confidential-computing"],
  ["threshold-signatures", "cryptography/applied"],
  ["mcp", "ai/agents-mcp"], ["prompt-injection", "ai/agents-mcp"], ["multi-agent systems", "ai/agents-mcp"],
  ["machine-learning", "ai/machine-learning"], ["ai", "ai/machine-learning"], ["artificial-intelligence", "ai/machine-learning"],
  ["large-language-models", "ai/machine-learning"],
  ["blockchain", "blockchain"], ["ethereum", "blockchain"], ["stablecoins", "blockchain"], ["cold-storage", "blockchain"],
  ["invariant-development", "blockchain"], ["slither", "blockchain"], ["echidna", "blockchain"], ["crytic", "blockchain"],
  ["fuzzing", "fuzzing-testing/fuzzing"], ["snapshot fuzzing", "fuzzing-testing/fuzzing"],
  ["cryptography", "cryptography/applied"],
  ["compilers", "compilers"], ["llvm", "compilers"], ["mlir", "compilers"], ["vast", "compilers"],
  ["symbolic-execution", "program-analysis/symbolic-execution"], ["manticore", "program-analysis/symbolic-execution"],
  ["reversing", "program-analysis/reverse-engineering"], ["binary-ninja", "program-analysis/reverse-engineering"],
  ["mcsema", "program-analysis/reverse-engineering"], ["binary-analysis", "program-analysis/reverse-engineering"],
  ["static-analysis", "program-analysis/static-analysis"], ["semgrep", "program-analysis/static-analysis"],
  ["codeql", "program-analysis/static-analysis"],
  ["dynamic-analysis", "program-analysis/dynamic-analysis"],
  ["program-analysis", "program-analysis/static-analysis"],
  ["exploits", "vulnerabilities/exploits"], ["remote-code-execution", "vulnerabilities/exploits"],
  ["capture-the-flag", "vulnerabilities/exploits"],
  ["vulnerability-disclosure", "vulnerabilities/disclosures"],
  ["mitigations", "vulnerabilities/mitigations"], ["memory-safety", "vulnerabilities/mitigations"],
  ["attacks", "vulnerabilities/exploits"], ["malware", "vulnerabilities/exploits"], ["vulnerabilities", "vulnerabilities/disclosures"],
  ["supply-chain", "secure-engineering/supply-chain"], ["ecosystem-security", "secure-engineering/supply-chain"],
  ["audits", "secure-engineering/assurance"], ["threat-modeling", "secure-engineering/assurance"],
  ["design-review", "secure-engineering/assurance"],
  ["application-security", "secure-engineering/appsec"], ["authentication", "secure-engineering/appsec"],
  ["testing-handbook", "secure-engineering/appsec"], ["engineering-practice", "secure-engineering/appsec"],
  ["operational security", "secure-engineering/appsec"], ["privacy", "secure-engineering/appsec"],
  ["osquery", "systems"], ["linux", "systems"], ["apple", "systems"], ["windows", "systems"], ["kernel", "systems"],
  ["ebpf", "systems"], ["containers", "systems"], ["kubernetes", "systems"], ["iverify", "systems"],
  ["darpa", "programs/darpa"],
  ["internship-projects", "programs/internships"],
  ["products", "company"], ["conferences", "company"], ["events", "company"], ["empire-hacking", "company"],
  ["training", "company"], ["podcast", "company"], ["policy", "company"],
  ["testing", "fuzzing-testing/fuzzing"], ["benchmarking", "fuzzing-testing/fuzzing"],
  ["go", "languages/go"], ["rust", "languages/rust"], ["c/c++", "languages/c-cpp"],
  ["tool-release", "tools"],
];
// Categories too general to place a post on their own. A post with nothing
// else lands in LAST_RESORT and is flagged for review.
const LAST_RESORT = [
  ["research-practice", "secure-engineering/assurance"], ["paper-review", "secure-engineering/assurance"],
  ["guides", "secure-engineering/appsec"], ["education", "company"], ["open-source", "tools"],
];
// Our own tools: cross-listed under the tools@ index.
const TOOL_CATS = new Set(["tool-release", "osquery", "manticore", "slither", "echidna", "crytic", "sinter", "mcsema", "vast"]);
const TYPE_RULES = [
  [["tool-release"], "release"],
  [["press-release", "sponsorships", "announcements", "people", "careers", "meta", "products", "working-at-trail-of-bits", "events"], "news"],
  [["guides", "testing-handbook", "education", "training"], "guide"],
  [["paper-review", "audits", "year-in-review"], "review"],
  [["policy"], "essay"],
  [["podcast", "empire-hacking", "conferences"], "talk"],
];

function classify(cats) {
  const hits = [];
  for (const [cat, folder] of RULES) if (cats.includes(cat) && !hits.includes(folder)) hits.push(folder);
  let weak = false;
  if (!hits.length) {
    weak = true;
    for (const [cat, folder] of LAST_RESORT) if (cats.includes(cat) && !hits.includes(folder)) hits.push(folder);
  }
  if (!hits.length) hits.push("company");
  const [location, ...rest] = hits;
  if (cats.some((c) => TOOL_CATS.has(c)) && location !== "tools" && !rest.includes("tools")) rest.unshift("tools");
  const type = TYPE_RULES.find(([list]) => list.some((c) => cats.includes(c)))?.[1] ?? "post";
  return { location, alsoIn: rest.slice(0, 3), type, weak };
}

// ---- Helpers --------------------------------------------------------------
const slugify = (s) =>
  decodeURIComponent(s)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
// Same rule as src/lib/blog.ts authorSlug.
const authorSlug = (n) => slugify(n.replace(/ł/g, "l"));
const yaml = (s) => JSON.stringify(s);
const fileSafe = (name) => {
  const ext = path.extname(name).toLowerCase();
  return (slugify(path.basename(name, path.extname(name))) || "image").slice(0, 80) + ext;
};
// Old excerpts end mid-sentence in "[…]": keep the whole sentences.
const wholeSentences = (d) => {
  const tail = /\s*(\[…\]|\[\.\.\.\]|…|\.\.\.)$/;
  if (!tail.test(d)) return d;
  const cut = d.replace(tail, "");
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > 60 ? cut.slice(0, end + 1) : `${cut}…`;
};
const IMAGE_EXT =/\.(png|jpe?g|gif|webp|svg|avif)$/i;

async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return true;
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(String(r.status));
      const buf = Buffer.from(await r.arrayBuffer());
      if (!buf.length) throw new Error("empty");
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
      return true;
    } catch {
      await new Promise((res) => setTimeout(res, 800 * (t + 1)));
    }
  }
  return false;
}

const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-", emDelimiter: "*", hr: "---" });
turndown.use(gfm);
turndown.keep(["iframe", "video", "audio", "details", "summary", "sub", "sup", "kbd"]);
turndown.addRule("fencedWithLang", {
  filter: (node) => node.nodeName === "PRE",
  replacement: (_c, node) => {
    const lang = node.getAttribute("data-lang") || "";
    const text = node.textContent.replace(/\n+$/, "");
    const fence = "`".repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((m) => m[0].length + 1)));
    return `\n\n${fence}${lang}\n${text}\n${fence}\n\n`;
  },
});
// Markers the footnote pass plants; turndown must not escape them.
turndown.addRule("footnoteRef", {
  filter: (node) => node.nodeName === "SPAN" && node.getAttribute("data-fn"),
  replacement: (_c, node) => `[^${node.getAttribute("data-fn")}]`,
});

// ---- Pass 1: metadata for every post -------------------------------------
const files = fs.readdirSync(CACHE).filter((f) => f.endsWith(".html")).sort().reverse();
const posts = [];
// Re-runs replace the previous run's output: the manifest lists what this
// script wrote, so those files are removed first and never count as taken.
const MANIFEST = path.join(HERE, ".cache/written.json");
const previous = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : [];
if (!DRY) for (const slug of previous) fs.rmSync(path.join(POSTS, `${slug}.md`), { force: true });
const mine = new Set(previous);
const taken = new Set(fs.readdirSync(POSTS).map((f) => f.replace(/\.mdx?$/, "")).filter((slug) => !mine.has(slug)));
const handWritten = new Set(taken);
taken.add("page");

for (const file of files) {
  const html = fs.readFileSync(path.join(CACHE, file), "utf8");
  const $ = cheerio.load(html);
  const url = $('meta[property="og:url"]').attr("content") ?? "";
  const oldPath = new URL(url).pathname;
  if (SKIP.has(oldPath)) continue;
  const cats = $("a[rel=category]").map((_, a) => $(a).text().trim()).get();
  const date = ($("time.meta__text").attr("datetime") ?? $('meta[property="article:published_time"]').attr("content") ?? "").slice(0, 10);
  let slug = slugify(oldPath.split("/").filter(Boolean).pop());
  if (taken.has(slug)) slug = `${slug}-${date.slice(0, 4)}`;
  if (taken.has(slug)) slug = `${slug}-${date.slice(5, 7)}${date.slice(8, 10)}`;
  taken.add(slug);
  const authors = [...new Set($("a[rel=author]").map((_, a) => $(a).text().trim()).get())];
  posts.push({
    file, url, oldPath, slug, date, cats,
    title: $("h1.post__title").first().text().trim(),
    description: wholeSentences(($('meta[name="description"]').attr("content") ?? "").replace(/\s+/g, " ").trim()),
    authors: authors.length ? authors : ["Trail of Bits"],
    noAuthor: !authors.length,
    ...classify(cats),
  });
}
const newPath = new Map(posts.map((p) => [p.oldPath, `/${p.location}/${p.slug}/`]));
for (const [k, v] of Object.entries(HAND)) newPath.set(k, v);

// ---- Pass 2: bodies -------------------------------------------------------
async function convert(p) {
  const $ = cheerio.load(fs.readFileSync(path.join(CACHE, p.file), "utf8"));
  const body = $(".post__content").first();
  const flags = [];
  const abs = (u) => {
    try {
      return new URL(u, p.url).href;
    } catch {
      return null;
    }
  };

  // Embedded gists become a link; every other script goes.
  body.find("script").each((_, el) => {
    const src = $(el).attr("src") ?? "";
    const gist = src.match(/^(https:\/\/gist\.github\.com\/[^?#]+?)\.js/);
    if (gist) $(el).replaceWith(`<p><a href="${gist[1]}">View the code on GitHub Gist</a></p>`);
    else $(el).remove();
  });
  body.find("style, noscript, .post__toc, a.anchor, .footnote-backref").remove();

  // Cloudflare's email obfuscation: decode back to the address.
  const cfDecode = (hex) => {
    const key = parseInt(hex.slice(0, 2), 16);
    let out = "";
    for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
    return out;
  };
  body.find("[data-cfemail]").each((_, el) => {
    $(el).replaceWith(cfDecode($(el).attr("data-cfemail")));
  });
  body.find("a[href*='/cdn-cgi/l/email-protection']").each((_, el) => {
    const hex = ($(el).attr("href") ?? "").split("#")[1];
    if (hex) $(el).attr("href", `mailto:${cfDecode(hex)}`);
    else $(el).replaceWith($(el).text());
  });

  // Hugo's highlighter: keep the code, drop the spans and line-number column.
  body.find("div.highlight").each((_, el) => {
    const code = $(el).find("td.lntd:last-child code, code").last();
    const lang = code.attr("data-lang") ?? (code.attr("class") ?? "").match(/language-([\w+#-]+)/)?.[1] ?? "";
    const pre = $("<pre></pre>").attr("data-lang", lang === "fallback" ? "" : lang);
    pre.text(code.text());
    $(el).replaceWith(pre);
  });
  body.find("pre").each((_, el) => {
    if ($(el).attr("data-lang") !== undefined) return;
    const cls = $(el).find("code").attr("class") ?? $(el).attr("class") ?? "";
    $(el).attr("data-lang", cls.match(/language-([\w+#-]+)/)?.[1] ?? "");
  });

  // Footnotes → Markdown footnotes.
  const notes = [];
  body.find("sup[id^='fnref']").each((_, el) => {
    const n = ($(el).find("a").attr("href") ?? "").match(/fn:?(\w+)/)?.[1];
    if (n) $(el).replaceWith(`<span data-fn="${n}">x</span>`);
  });
  body.find(".footnotes li[id^='fn']").each((_, el) => {
    const n = ($(el).attr("id") ?? "").match(/fn:?(\w+)/)?.[1];
    if (n) notes.push([n, $(el).html() ?? ""]);
  });
  body.find(".footnotes").remove();

  body.find("h1").each((_, el) => {
    el.tagName = "h2";
  });

  // Images: copy next to the post and point at the copy. A linked image
  // whose link is just the full-size file loses the link.
  const imgs = body.find("img").get();
  for (const el of imgs) {
    const img = $(el);
    const src = abs(img.attr("data-src") ?? img.attr("src") ?? "");
    img.removeAttr("srcset").removeAttr("sizes").removeAttr("loading").removeAttr("class").removeAttr("style");
    const parent = img.parent("a");
    if (parent.length && IMAGE_EXT.test((parent.attr("href") ?? "").split("?")[0])) parent.replaceWith(img);
    if (!src || src.startsWith("data:")) {
      flags.push("inline-image");
      continue;
    }
    const clean = new URL(src).pathname;
    if (!IMAGE_EXT.test(clean)) {
      flags.push(`image-kept-remote:${src}`);
      continue;
    }
    const name = fileSafe(path.basename(clean));
    const ok = DRY || (await download(src, path.join(ASSETS, p.slug, name)));
    if (ok) img.attr("src", `../../assets/posts/${p.slug}/${name}`);
    else {
      flags.push(`image-failed:${src}`);
      img.attr("src", src);
    }
    if (!img.attr("alt")) {
      const cap = img.closest("figure").find("figcaption").text().replace(/\s+/g, " ").trim();
      img.attr("alt", cap);
    }
  }
  // Visible captions: an italic line under the figure.
  body.find("figure").each((_, el) => {
    const fig = $(el);
    const cap = fig.find("figcaption");
    const text = cap.html();
    cap.remove();
    fig.replaceWith(`<div>${fig.html()}</div>${text?.trim() ? `<p><em>${text.trim()}</em></p>` : ""}`);
  });

  // Self-hosted video/audio: copy to public/, since raw HTML isn't bundled.
  const media = body.find("video, audio, source").get();
  for (const el of media) {
    const src = $(el).attr("src");
    if (!src) continue;
    const full = abs(src);
    if (!full || !full.startsWith(ORIGIN)) continue;
    const name = fileSafe(path.basename(new URL(full).pathname));
    const ok = DRY || (await download(full, path.join(MEDIA, p.slug, name)));
    if (ok) $(el).attr("src", `/posts/${p.slug}/${name}`);
    else flags.push(`media-failed:${full}`);
  }
  body.find("video").each((_, el) => {
    $(el).attr("controls", "").removeAttr("autoplay").removeAttr("style").removeAttr("class");
    flags.push("video");
  });

  body.find("iframe").each((_, el) => {
    const f = $(el);
    const src = abs(f.attr("src") ?? f.attr("data-src") ?? "") ?? "";
    const yt = src.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]+)/);
    for (const a of Object.keys(el.attribs)) f.removeAttr(a);
    f.attr("src", yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}` : src);
    f.attr("title", yt ? "YouTube video" : "Embedded content").attr("loading", "lazy").attr("allowfullscreen", "");
    flags.push(yt ? "youtube" : `iframe:${src}`);
    // An iframe wrapped in a sizing div: lift it out.
    const wrap = f.parent("div");
    if (wrap.length && wrap.children().length === 1) wrap.replaceWith(f);
  });

  // Links: old post URLs → new paths; other on-site links stay absolute.
  body.find("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (href.startsWith("#")) return;
    const full = abs(href);
    if (!full) return;
    const u = new URL(full);
    if (u.origin !== ORIGIN && u.hostname !== "blog.trailofbits.com") return;
    const key = u.pathname.endsWith("/") ? u.pathname : `${u.pathname}/`;
    const author = key.match(/^\/authors\/([^/]+)\/$/);
    if (newPath.has(key)) $(el).attr("href", newPath.get(key) + u.hash);
    else if (author) $(el).attr("href", `/authors/${author[1]}/`);
    else {
      $(el).attr("href", full);
      if (!/\.(pdf|zip|txt|png|jpe?g|gif)$/i.test(u.pathname)) flags.push(`onsite-link:${u.pathname}`);
    }
  });

  let md = turndown.turndown(body.html() ?? "").replace(/\n{3,}/g, "\n\n").trim();
  if (notes.length) {
    md += "\n\n" + notes.map(([n, html]) => `[^${n}]: ${turndown.turndown(html).replace(/\n+/g, " ").trim()}`).join("\n");
  }

  let description = p.description;
  if (!description) {
    const first = body.find("p").first().text().replace(/\s+/g, " ").trim();
    description = first.length > 220 ? `${first.slice(0, 217).replace(/\s+\S*$/, "")}…` : first;
    flags.push("description-from-body");
  }
  if (p.noAuthor) flags.push("no-author");
  if (p.weak) flags.push("weak-classification");

  const front = [
    "---",
    `title: ${yaml(p.title)}`,
    `description: ${yaml(description)}`,
    `type: ${p.type}`,
    `location: ${p.location}`,
    `alsoIn: [${p.alsoIn.join(", ")}]`,
    `authors: [${p.authors.map(yaml).join(", ")}]`,
    `date: ${p.date}`,
    "featured: false",
    "---",
    "",
  ].join("\n");
  if (!DRY) fs.writeFileSync(path.join(POSTS, `${p.slug}.md`), `${front}\n${md}\n`, "utf8");
  return flags;
}

const todo = posts.slice(0, ONLY);
const report = [];
let next = 0;
async function worker() {
  while (next < todo.length) {
    const p = todo[next++];
    try {
      const flags = await convert(p);
      report.push({ old: p.oldPath, new: `/${p.location}/${p.slug}/`, type: p.type, alsoIn: p.alsoIn, cats: p.cats, flags });
    } catch (e) {
      report.push({ old: p.oldPath, error: String(e?.stack ?? e) });
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
report.sort((a, b) => b.old.localeCompare(a.old));

if (!DRY && ONLY === Infinity) {
  fs.writeFileSync(MANIFEST, JSON.stringify(posts.map((p) => p.slug)));
  // Drop image and media folders left behind by a slug that no longer exists.
  const keep = new Set([...posts.map((p) => p.slug), ...handWritten]);
  for (const dir of [ASSETS, MEDIA]) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) if (!keep.has(name)) fs.rmSync(path.join(dir, name), { recursive: true, force: true });
  }
}
fs.writeFileSync(path.join(HERE, "report.json"), JSON.stringify(report, null, 2));
// Old URL → new URL for every post (hand-imported ones included), in the
// `_redirects` format Cloudflare reads.
const redirects = [...newPath].sort().map(([from, to]) => `${from} ${to} 301`).join("\n");
fs.writeFileSync(path.join(HERE, "legacy-redirects.txt"), redirects + "\n");

const count = (key) => report.reduce((m, r) => ((m[r[key]] = (m[r[key]] ?? 0) + 1), m), {});
const byFolder = {};
for (const r of report) if (r.new) byFolder[r.new.split("/").slice(1, -2).join("/")] = (byFolder[r.new.split("/").slice(1, -2).join("/")] ?? 0) + 1;
const flagCount = {};
for (const r of report) for (const f of r.flags ?? []) flagCount[f.split(":")[0]] = (flagCount[f.split(":")[0]] ?? 0) + 1;
console.log(`${DRY ? "DRY " : ""}posts: ${report.length}  errors: ${report.filter((r) => r.error).length}`);
console.log("by folder:", Object.entries(byFolder).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · "));
console.log("by type:", count("type"));
console.log("flags:", flagCount);
