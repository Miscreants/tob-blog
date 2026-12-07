// Client-side search over /search.json, shared by the top-bar dropdown, the
// mobile sheet and /search/. Every term must match somewhere; posts rank by
// where they match (title, then location, type and authors, then summary),
// ties going to the newest. Plain substring tests — fine at ~550 posts.
import type { PostSummary } from "./blog";

export interface FolderEntry {
  path: string;
  title: string;
  href: string;
  count: number;
  /** Row-style blurb ("fuzzing, mutation testing and benchmarks"). */
  blurb: string;
  /** Newest post inside; empty for an empty folder. */
  date: string;
  /** Parent path, or "~/blog" for a top-level folder. */
  parent: string;
}

export interface AuthorEntry {
  name: string;
  href: string;
  count: number;
}

export interface SearchIndex {
  posts: PostSummary[];
  folders: FolderEntry[];
  authors: AuthorEntry[];
}

export interface SearchResults {
  terms: string[];
  posts: PostSummary[];
  folders: FolderEntry[];
  authors: AuthorEntry[];
}

let index: Promise<SearchIndex> | undefined;
export const loadIndex = () =>
  (index ??= fetch("/search.json").then((r) => {
    if (!r.ok) throw new Error(`search.json: ${r.status}`);
    return r.json();
  }));

export const termsOf = (query: string) => query.toLowerCase().trim().split(/\s+/).filter(Boolean);

const wordStart = (text: string, term: string) => text === term || new RegExp(`(^|[^a-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(text);

function scorePost(p: PostSummary, terms: string[]): number {
  const title = p.title.toLowerCase();
  const where = [p.location, ...p.alsoIn].join(" ").toLowerCase();
  const type = p.type.toLowerCase();
  const people = p.authors.join(" ").toLowerCase();
  const summary = p.description.toLowerCase();
  let score = 0;
  for (const t of terms) {
    let s = 0;
    if (title.includes(t)) s += wordStart(title, t) ? 12 : 8;
    if (where.includes(t)) s += 4;
    if (type.includes(t)) s += 3;
    if (people.includes(t)) s += 3;
    if (summary.includes(t)) s += 2;
    if (!s) return 0;
    score += s;
  }
  return score;
}

export function search(data: SearchIndex, query: string): SearchResults {
  const terms = termsOf(query);
  if (!terms.length) return { terms, posts: [], folders: [], authors: [] };
  const posts = data.posts
    .map((p) => ({ p, s: scorePost(p, terms) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || b.p.date.localeCompare(a.p.date))
    .map((r) => r.p);
  const folders = data.folders
    .filter((f) => terms.every((t) => `${f.path} ${f.title}`.toLowerCase().includes(t)))
    .sort((a, b) => a.path.split("/").length - b.path.split("/").length || b.count - a.count);
  const authors = data.authors.filter((a) => terms.every((t) => a.name.toLowerCase().includes(t)));
  return { terms, posts, folders, authors };
}

export const resultsHref = (query: string) => `/search/?q=${encodeURIComponent(query.trim())}`;
