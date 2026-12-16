// Client-side fill for PostRow's blank template, shared by PostListing and
// the search results page so a script-built row matches a server-built one.
import type { PostSummary } from "./blog";
import { authorHref, authorLinkClass, pathParts, shortDate } from "./listing";

/** Wraps each case-insensitive hit of `terms` in an underline (search). */
export function highlight(text: string, terms: string[] = []): Node[] {
  const words = terms.filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return [document.createTextNode(text)];
  const re = new RegExp(`(${words.join("|")})`, "gi");
  return text.split(re).map((part, i) => {
    if (i % 2 === 0) return document.createTextNode(part);
    const u = document.createElement("span");
    u.className = "underline decoration-1 underline-offset-[0.2em]";
    u.textContent = part;
    return u;
  });
}

const field = (row: HTMLElement, name: string) => row.querySelector<HTMLElement>(`[data-field="${name}"]`)!;
const authorLink = (name: string) => Object.assign(document.createElement("a"), { href: authorHref(name), className: authorLinkClass, textContent: name });

export function fillRow(template: HTMLTemplateElement, p: PostSummary, opts: { author?: string; terms?: string[] } = {}) {
  const row = template.content.firstElementChild!.cloneNode(true) as HTMLTableRowElement;
  const names = p.authors.filter((a) => a !== opts.author);
  const title = field(row, "title") as HTMLAnchorElement;
  title.href = p.href;
  title.replaceChildren(...highlight(p.title, opts.terms));
  field(row, "description").textContent = p.description;
  field(row, "location").replaceChildren(
    ...pathParts(p.location).flatMap((part, i) => [
      ...(i > 0 ? [document.createElement("wbr")] : []),
      Object.assign(document.createElement("span"), { className: "whitespace-nowrap", textContent: part }),
    ]),
  );
  field(row, "location-inline").replaceChildren(...pathParts(p.location).flatMap((part, i) => [...(i > 0 ? [document.createElement("wbr")] : []), document.createTextNode(part)]));
  field(row, "authors-sep").hidden = names.length === 0;
  field(row, "authors-inline").replaceChildren(...names.flatMap((a, i) => [...(i > 0 ? [document.createTextNode(", ")] : []), authorLink(a)]));
  const list = field(row, "authors");
  if (names.length) {
    list.replaceChildren(...names.map((a) => Object.assign(document.createElement("li"), { className: "truncate" }).appendChild(authorLink(a)).parentElement!));
  } else {
    const none = Object.assign(document.createElement("li"), { className: "text-fg-subtle", textContent: "–" });
    none.setAttribute("aria-label", "No co-authors");
    list.replaceChildren(none);
  }
  for (const name of ["date", "date-inline"]) {
    const time = field(row, name);
    time.setAttribute("datetime", p.date);
    time.textContent = shortDate(p.date);
  }
  return row;
}
