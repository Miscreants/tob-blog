// Listing state shared by the server renders and the client scripts: sort
// keys, the status line, author URLs, and the classes both sides draw with.
// No astro:content imports — this ships to the browser.

export type SortKey = "title" | "date" | "author" | "location";
export type SortDir = "asc" | "desc";

export interface ListingState {
  key: SortKey;
  dir: SortDir;
  /** The page on screen. */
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

/** "21–40 of 57 posts". `from` is the first row on screen. */
export function statusText(o: { total: number; shown: number; from?: number; noun?: string }) {
  const noun = o.noun ?? "post";
  const from = o.total ? (o.from ?? 1) : 0;
  const to = Math.min(o.total, o.shown);
  return o.total ? `${from}–${to} of ${plural(o.total, noun)}` : plural(0, noun);
}

/** The board's date: "2026-05-12" → "05-12-26". Data and datetime attributes stay ISO. */
export const shortDate = (iso: string) => (iso ? `${iso.slice(5, 7)}-${iso.slice(8, 10)}-${iso.slice(2, 4)}` : "");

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

/** Page numbers to show, null for a gap: three in a run round the current
 *  page, plus the first and last ("1 … 6 7 8 … 60"). A gap of one page shows
 *  the page instead. */
export function pageWindow(page: number, total: number): (number | null)[] {
  if (total <= 1) return [1];
  const start = Math.max(1, Math.min(page - 1, total - 2));
  const pages = new Set([1, total]);
  for (let i = start; i <= Math.min(total, start + 2); i++) pages.add(i);
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => {
    const gap = i > 0 ? n - sorted[i - 1] : 1;
    return gap === 1 ? [n] : gap === 2 ? [n - 1, n] : [null, n];
  });
}

const pagerButton =
  "border-stroke-strong text-fg hover:border-fg-subtle inline-flex items-center border font-medium whitespace-nowrap transition-colors text-mono-sm px-2.5 py-1.5 @lg:text-mono-md @lg:h-9 @lg:px-3.5";
const pagerPage = "text-mono-md inline-flex h-9 min-w-9 items-center justify-center px-2.5 transition-colors";

/** The listing's footer, as HTML so the server render and the client
 *  scripts draw the same markup: "1–20 of 535 posts" (narrow: "Page 1 of
 *  27") on the left; Previous from page 2, the page window from @lg, and
 *  Next until the last page on the right. */
export function pagerHtml(o: { page: number; total: number; summary: string; href: (page: number) => string }) {
  const { page, total, href } = o;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const link = (n: number) =>
    n === page
      ? `<li class="@max-lg:hidden"><a href="${esc(href(n))}" data-pager-page="${n}" aria-current="page" aria-label="Page ${n}, current" class="${pagerPage} border-stroke-strong text-fg border">${n}</a></li>`
      : `<li class="@max-lg:hidden"><a href="${esc(href(n))}" data-pager-page="${n}" aria-label="Page ${n}" class="${pagerPage} text-fg-muted hover:text-fg">${n}</a></li>`;
  const items = [
    page > 1 && `<li class="@lg:mr-2"><a href="${esc(href(page - 1))}" rel="prev" data-pager-page="${page - 1}" class="${pagerButton}"><span aria-hidden="true">←&nbsp;</span>Previous</a></li>`,
    ...pageWindow(page, total).map((n) => (n === null ? `<li class="text-mono-md text-fg-subtle w-7 text-center @max-lg:hidden" aria-hidden="true">…</li>` : link(n))),
    page < total && `<li class="ml-2"><a href="${esc(href(page + 1))}" rel="next" data-pager-page="${page + 1}" class="${pagerButton}">Next<span aria-hidden="true">&nbsp;→</span></a></li>`,
  ].filter(Boolean);
  return (
    `<p class="text-mono-sm @lg:text-mono-md text-fg-subtle py-2"><span class="@max-lg:hidden">${esc(o.summary)}</span><span class="@lg:hidden">Page ${page} of ${total}</span></p>` +
    (total > 1 ? `<ol class="flex items-center gap-1">${items.join("")}</ol>` : "")
  );
}

/** The footer's frame; pagerHtml fills it. */
export const pagerClass = "border-stroke flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b px-5 py-3 md:px-8 @lg:py-4";
