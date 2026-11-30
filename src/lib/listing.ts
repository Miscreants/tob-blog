// Listing state shared by PostListing's server render and its client script:
// sort keys, the numbered page window, the status line and the classes both
// sides draw with. No astro:content imports — this ships to the browser.

export type SortKey = "title" | "date" | "author" | "location";
export type SortDir = "asc" | "desc";

export interface ListingState {
  key: SortKey;
  dir: SortDir;
  page: number;
}

/** In column order. */
export const sortKeys: SortKey[] = ["title", "date", "author", "location"];
export const sortLabels: Record<SortKey, string> = {
  title: "name",
  date: "published",
  author: "author",
  location: "location",
};
/** Dates start newest first; text columns start A–Z. */
export const defaultDir = (key: SortKey): SortDir => (key === "date" ? "desc" : "asc");
export const defaultState = (page = 1): ListingState => ({ key: "date", dir: "desc", page });

/** Pages to show: first, last, and a window around the current one; null is a gap. */
export function pageWindow(page: number, total: number): (number | null)[] {
  const keep = [...new Set([1, page - 1, page, page + 1, total])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  let prev = 0;
  for (const n of keep) {
    // Never hide a single page behind an ellipsis.
    if (n - prev === 2) out.push(prev + 1);
    else if (n - prev > 2) out.push(null);
    out.push(n);
    prev = n;
  }
  return out;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const pad = (n: number) => String(n).padStart(2, "0");

/** "2 subfolders · 21–40 of 57 posts". */
export function statusText(o: { folders: number; total: number; page: number; perPage: number }) {
  const from = o.total ? (o.page - 1) * o.perPage + 1 : 0;
  const to = Math.min(o.total, o.page * o.perPage);
  const range = o.total ? `${from}–${to} of ${plural(o.total, "post")}` : "0 posts";
  return [...(o.folders ? [plural(o.folders, "subfolder")] : []), range].join(" · ");
}

/** A folder path split after each slash, so it can wrap only there:
 *  "fuzzing-testing/fuzzing" → ["fuzzing-testing/", "fuzzing"]. */
export const pathParts = (path: string) => path.split("/").map((s, i, all) => (i < all.length - 1 ? `${s}/` : s));

/** "15 min read · tables and code samples". */
export const peekNote = (p: { minutes: number; contains: string }) => [`${p.minutes} min read`, p.contains].filter(Boolean).join("  ·  ");

export const pagerClass = {
  link: "text-mono-md text-fg hover:text-intent px-1.5 py-1 tabular-nums transition-colors",
  current: "text-mono-md bg-intent-soft text-intent px-1.5 py-1 tabular-nums",
  gap: "text-mono-md text-fg-subtle px-1",
  disabled: "text-mono-md text-fg-subtle px-1.5 py-1",
};

/** Table cells shared by post and folder rows, from the board's row: 20px
 *  between columns, a 32px gutter (20px narrow), 28px above and below (24px
 *  as a card), and meta cells set 6px down onto the title's first line. */
export const cellClass = {
  base: "align-top first:pl-5 md:first:pl-8 last:pr-5 md:last:pr-8 pr-5",
  td: "align-top first:pl-5 md:first:pl-8 last:pr-5 md:last:pr-8 pr-5 py-6 @lg:py-7",
  /** Meta columns only show from lg, so they carry their own padding. */
  meta: "align-top last:pr-5 md:last:pr-8 pr-5 pt-[2.125rem] pb-7 text-mono-md",
};

/** Column widths, each including the 20px gap (or the gutter) on its right:
 *  PUBLISHED 104, AUTHOR 140, LOCATION 160. */
export const columnClass: Record<SortKey, string> = {
  title: "",
  date: "w-[7.75rem]",
  author: "w-[10rem] @max-3xl:hidden",
  location: "w-[11.25rem] md:w-[12rem] @max-4xl:hidden",
};
