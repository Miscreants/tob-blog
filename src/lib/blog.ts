// Read model for the blog: posts, the folder tree with live counts, and the
// URL scheme. Every page and section goes through here instead of calling
// getCollection directly, so sorting, draft filtering and path validation
// happen once.
//
// URLs mirror the tree: a folder is /<path>/, a post is /<location>/<slug>/,
// listing pages beyond the first are /<path>/page/<n>/ (or /page/<n>/ at root).

import { getCollection, type CollectionEntry } from "astro:content";
import { directory, type Folder, type FolderGroup } from "../data/directory";
import { authorHref, authorSlug } from "./listing";

export type Post = CollectionEntry<"posts">;

export const PAGE_SIZE = 20;

export interface FolderNode {
  path: string;
  slug: string;
  title: string;
  blurb?: string;
  kind: FolderGroup["kind"];
  depth: number;
  parent?: string;
  children: string[];
}

/** Flat map of every folder path in the tree. */
export const folders: Map<string, FolderNode> = (() => {
  const map = new Map<string, FolderNode>();
  const add = (f: Folder, kind: FolderGroup["kind"], parent?: FolderNode) => {
    const path = parent ? `${parent.path}/${f.slug}` : f.slug;
    const node: FolderNode = {
      path,
      slug: f.slug,
      title: f.title ?? f.slug,
      blurb: f.blurb,
      kind,
      depth: parent ? parent.depth + 1 : 0,
      parent: parent?.path,
      children: [],
    };
    map.set(path, node);
    parent?.children.push(path);
    f.children?.forEach((c) => add(c, kind, node));
  };
  directory.forEach((g) => g.folders.forEach((f) => add(f, g.kind)));
  return map;
})();

/** True when `path` is `folder` or sits under it. */
const within = (path: string, folder: string) => path === folder || path.startsWith(`${folder}/`);

// Listings are ordered and dated by publication, not last update.
export const sortKey = (p: Post) => p.data.date.getTime();

/** Published posts, newest first. Unknown folder paths fail the build, and
 *  so does tagging a folder that has subfolders: posts live in leaf folders
 *  only, so a parent's count is always the sum of its children (du-style). */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection("posts", (p) => import.meta.env.DEV || !p.data.draft);
  for (const p of posts) {
    for (const path of [p.data.location, ...p.data.alsoIn]) {
      if (!folders.has(path)) {
        throw new Error(`posts/${p.id}: folder "${path}" is not in src/data/directory.ts`);
      }
      const sub = folders.get(path)!.children;
      if (sub.length) {
        throw new Error(`posts/${p.id}: "${path}" has subfolders; tag one of ${sub.map((c) => `"${c}"`).join(", ")} instead`);
      }
    }
  }
  return posts.sort((a, b) => sortKey(b) - sortKey(a));
}

/** Posts located in, or cross-listed under, a folder or any of its subfolders. */
export function postsIn(posts: Post[], folder: string): Post[] {
  return posts.filter((p) => [p.data.location, ...p.data.alsoIn].some((path) => within(path, folder)));
}

/** Post count for every folder path, rolled up through the tree. */
export function folderCounts(posts: Post[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const path of folders.keys()) counts[path] = postsIn(posts, path).length;
  return counts;
}

export const yearOf = (p: Post) => p.data.date.getUTCFullYear();
export const yearHref = (year: number, page = 1) => (page <= 1 ? `/archive/${year}/` : `/archive/${year}/page/${page}/`);

/** Posts per publication year, newest year first, for the Info panel's archives. */
export function yearCounts(posts: Post[]): { year: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const p of posts) counts.set(yearOf(p), (counts.get(yearOf(p)) ?? 0) + 1);
  return [...counts].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year);
}

/** Ancestors of a path, root first, including the path itself. */
export function lineage(path: string): FolderNode[] {
  const out: FolderNode[] = [];
  let node = folders.get(path);
  while (node) {
    out.unshift(node);
    node = node.parent ? folders.get(node.parent) : undefined;
  }
  return out;
}

export const folderHref = (path?: string) => (path ? `/${path}/` : "/");
export const postHref = (p: Post) => `/${p.data.location}/${p.id}/`;
export const pageHref = (path: string | undefined, page: number) =>
  page <= 1 ? folderHref(path) : `${path ? `/${path}` : ""}/page/${page}/`;

/** The board's file-style name for a post: "<slug>.<type>". */
export const fileName = (p: Post) => `${p.id}.${p.data.type}`;

export { authorSlug, authorHref };

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** ISO calendar date, as the board prints it. */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** Opening of a text as plain words, so Markdown links, emphasis and quote styles don't count. */
const opening = (s: string) =>
  s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`\\]/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60)
    .toLowerCase();

/** True when the description only restates the post's first paragraph, rather than summarizing it. */
export function descriptionRepeatsBody(post: Post) {
  const first = (post.body ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !/^(#|!|<|\||```|>|[-*]\s|\d+\.|\$\$)/.test(p));
  return !!first && opening(first) === opening(post.data.description);
}

export function paginate<T>(items: T[], page: number) {
  const total = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, total };
}

/** The serializable shape a listing row needs. */
export interface PostSummary {
  id: string;
  href: string;
  title: string;
  description: string;
  type: string;
  location: string;
  alsoIn: string[];
  authors: string[];
  date: string;
}

/** Up to `limit` posts sharing folders with `post`: an exact shared folder
 *  counts most, then the same top-level topic or a shared author. Ties go to
 *  the newest. */
export function relatedPosts(post: Post, all: Post[], limit = 3): Post[] {
  const paths = (p: Post) => [p.data.location, ...p.data.alsoIn];
  const roots = (p: Post) => new Set(paths(p).map((f) => f.split("/")[0]));
  const mine = new Set(paths(post));
  const myRoots = roots(post);
  return all
    .filter((c) => c.id !== post.id)
    .map((c) => {
      const shared = paths(c).filter((f) => mine.has(f)).length;
      const sameRoot = [...roots(c)].some((r) => myRoots.has(r));
      const sameAuthor = c.data.authors.some((a) => post.data.authors.includes(a));
      return { c, score: shared * 3 + (c.data.location === post.data.location ? 1 : 0) + (sameRoot ? 1 : 0) + (sameAuthor ? 1 : 0) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || sortKey(b.c) - sortKey(a.c))
    .slice(0, limit)
    .map((r) => r.c);
}

/** A post's row summary. */
export const summarize = (p: Post): PostSummary => ({
  id: p.id,
  href: postHref(p),
  title: p.data.title,
  description: p.data.description,
  type: p.data.type,
  location: p.data.location,
  alsoIn: p.data.alsoIn,
  authors: p.data.authors,
  date: isoDate(p.data.date),
});

/** One row of the Authors page. */
export interface AuthorSummary {
  name: string;
  href: string;
  count: number;
  latest: { title: string; href: string; date: string };
}

/** Everyone with a post, most recent post first; co-authors of the same
 *  post keep its byline order (the sort is stable). */
export function authorIndex(posts: Post[]): AuthorSummary[] {
  const map = new Map<string, AuthorSummary>();
  // posts arrive newest first, so the first sighting is the latest post.
  for (const p of posts) {
    for (const name of p.data.authors) {
      const a = map.get(name);
      if (a) a.count++;
      else map.set(name, { name, href: authorHref(name), count: 1, latest: { title: p.data.title, href: postHref(p), date: isoDate(p.data.date) } });
    }
  }
  return [...map.values()].sort((a, b) => b.latest.date.localeCompare(a.latest.date));
}
