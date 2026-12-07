// Listing state shared by the server renders and the client scripts: sort
// keys, the status line, author URLs, and the classes both sides draw with.
// No astro:content imports — this ships to the browser.

export type SortKey = "title" | "date" | "author" | "location";
export type SortDir = "asc" | "desc";

export interface ListingState {
  key: SortKey;
  dir: SortDir;
  /** Pages shown so far: Load more adds one. */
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

export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** "2 subfolders · 1–40 of 57 posts". `from` is the first row on screen. */
export function statusText(o: { folders?: number; total: number; shown: number; from?: number; noun?: string }) {
  const noun = o.noun ?? "post";
  const from = o.total ? (o.from ?? 1) : 0;
  const to = Math.min(o.total, o.shown);
  const range = o.total ? `${from}–${to} of ${plural(o.total, noun)}` : plural(0, noun);
  return [...(o.folders ? [plural(o.folders, "subfolder")] : []), range].join(" · ");
}

/** A folder path split after each slash, so it can wrap only there:
 *  "fuzzing-testing/fuzzing" → ["fuzzing-testing/", "fuzzing"]. */
export const pathParts = (path: string) => path.split("/").map((s, i, all) => (i < all.length - 1 ? `${s}/` : s));

export const authorSlug = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const authorHref = (name: string) => `/authors/${authorSlug(name)}/`;

/** A folder blurb as a row note: "Fuzzing, mutation testing and benchmarks."
 *  → "fuzzing, mutation testing and benchmarks". Acronyms keep their case. */
export const rowBlurb = (s: string) =>
  s.replace(/\.$/, "").replace(/^([A-Z])(?![A-Z&])/, (c) => c.toLowerCase());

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
 *  PUBLISHED 104, AUTHOR 140, LOCATION 160. LOCATION goes below 1280px. */
export const columnClass: Record<SortKey, string> = {
  title: "",
  date: "w-[7.75rem]",
  author: "w-[10rem] @max-3xl:hidden",
  location: "w-[11.25rem] md:w-[12rem] max-xl:hidden",
};

/** Rows: hover tints; keyboard focus tints and draws a 1px hairline round
 *  the row (the stretched link's ::after), never the red ring. */
export const rowClass = "group border-stroke hover:bg-panel has-[[data-row-link]:focus-visible]:bg-panel relative border-b transition-colors";
export const rowLinkClass =
  "text-fg after:outline-stroke-strong block text-pretty outline-none after:absolute after:inset-0 focus-visible:after:outline focus-visible:after:-outline-offset-1";

/** Layered over the stretched row link, so names open their own page. */
export const authorLinkClass = "relative hover:text-fg hover:underline underline-offset-2";

/** The board's Load more button (secondary, mono 13). */
export const loadMoreClass =
  "text-mono-md border-stroke-strong text-fg hover:border-fg-subtle inline-flex h-9 items-center border px-3.5 font-medium whitespace-nowrap transition-colors aria-disabled:text-fg-muted";

/** Placeholder rows while Load more fetches: three bars in NAME, one per
 *  meta column. `meta` holds each meta column's width/visibility classes. */
export function skeletonRow(meta: string[]): HTMLTableRowElement {
  const tr = document.createElement("tr");
  tr.dataset.skeleton = "";
  tr.className = "border-stroke border-b";
  tr.setAttribute("aria-hidden", "true");
  const bar = (w: string, h = "h-3.5") => `<span class="bg-panel-muted block ${h} ${w}"></span>`;
  tr.innerHTML =
    `<td class="${cellClass.td}"><div class="flex flex-col gap-2.5">${bar("w-3/5", "h-5")}${bar("w-11/12")}${bar("w-4/5")}</div></td>` +
    meta.map((c) => `<td class="${cellClass.meta} ${c} @max-lg:hidden">${bar("w-4/5")}</td>`).join("");
  return tr;
}
