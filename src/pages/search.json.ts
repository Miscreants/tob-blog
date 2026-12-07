// Search index for the top-bar search and /search/: posts, folders and
// authors, fetched on first use so no page carries it in its HTML. Matching
// and ranking live in lib/search.ts.
import type { APIRoute } from "astro";
import { authorIndex, folderCounts, folderHref, folders, getPosts, isoDate, postsIn, summarize } from "../lib/blog";
import { rowBlurb } from "../lib/listing";
import type { SearchIndex } from "../lib/search";

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const counts = folderCounts(posts);

  const index: SearchIndex = {
    posts: posts.map(summarize),
    folders: [...folders.values()].map((f) => {
      const newest = postsIn(posts, f.path)[0];
      return {
        path: f.path,
        title: f.title,
        href: folderHref(f.path),
        count: counts[f.path],
        blurb: f.blurb ? rowBlurb(f.blurb) : "",
        date: newest ? isoDate(newest.data.date) : "",
        parent: f.parent ?? "~/blog",
      };
    }),
    authors: authorIndex(posts).map((a) => ({ name: a.name, href: a.href, count: a.count })),
  };

  return new Response(JSON.stringify(index), { headers: { "Content-Type": "application/json" } });
};
