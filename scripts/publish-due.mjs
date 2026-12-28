// Rebuilds the site when a scheduled post has fallen due: finds posts whose
// `publishAt` passed in the last week, and calls the Cloudflare deploy hook if
// any of them isn't on the live site yet. Safe to run as often as you like.
//
//   SITE_URL     site to check, e.g. https://blog.trailofbits.com
//   DEPLOY_HOOK  Workers Builds deploy hook URL. Secret.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const POSTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/content/posts");
const { SITE_URL, DEPLOY_HOOK } = process.env;
const WEEK = 7 * 24 * 60 * 60 * 1000;
const now = Date.now();

const due = [];
for (const file of fs.readdirSync(POSTS)) {
  const front = fs.readFileSync(path.join(POSTS, file), "utf8").split(/^---\s*$/m)[1] ?? "";
  const field = (name) => front.match(new RegExp(`^${name}:\\s*["']?([^"'\\r\\n#]+)`, "m"))?.[1].trim();
  if (!field("publishAt") || field("draft") === "true") continue;
  const at = Date.parse(field("publishAt"));
  if (Number.isNaN(at)) throw new Error(`${file}: publishAt is not a date`);
  if (at <= now && at > now - WEEK) due.push(`/${field("location")}/${file.replace(/\.mdx?$/, "")}/`);
}
if (!due.length) {
  console.log("Nothing due.");
  process.exit(0);
}
if (!SITE_URL || !DEPLOY_HOOK) throw new Error(`Due: ${due.join(", ")}, but SITE_URL or DEPLOY_HOOK is not set`);

const missing = [];
for (const url of due) {
  const res = await fetch(new URL(url, SITE_URL), { method: "HEAD", signal: AbortSignal.timeout(15_000) });
  if (res.status === 404) missing.push(url);
  else if (!res.ok) throw new Error(`${url}: the site answered ${res.status}`);
}
if (!missing.length) {
  console.log(`Already live: ${due.join(", ")}`);
  process.exit(0);
}
const res = await fetch(DEPLOY_HOOK, { method: "POST", signal: AbortSignal.timeout(15_000) });
if (!res.ok) throw new Error(`Deploy hook answered ${res.status}`);
console.log(`Rebuild started for ${missing.join(", ")}`);
