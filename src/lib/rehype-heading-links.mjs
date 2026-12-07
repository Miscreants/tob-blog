// Makes every h2/h3 in a post a link to itself: the whole heading is an
// <a href="#id"> with a chain icon that shows on hover and focus (left of the
// heading from md). ArticleBody's script copies the URL and shows "Link
// copied". Astro assigns heading ids after user plugins, so this assigns
// them first, GitHub-style like Astro's own (which then keeps them, so the
// contents list uses the same ids). A heading that already holds a link
// gets only the icon, as its own link, so links never nest. Hand-rolled hast
// walk, no dependency.

const icon = {
  type: "element",
  tagName: "svg",
  properties: {
    className: ["heading-link__icon"],
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ariaHidden: "true",
    focusable: "false",
  },
  children: [
    { type: "element", tagName: "path", properties: { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" }, children: [] },
    { type: "element", tagName: "path", properties: { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" }, children: [] },
  ],
};

/** @param {any} node */
const textOf = (node) => (node.type === "text" ? node.value : (node.children ?? []).map(textOf).join(""));

/** github-slugger's rules: lowercase, drop punctuation, spaces to hyphens,
 *  "-1", "-2"… for repeats. */
function slugger() {
  const seen = new Map();
  return (/** @type {string} */ text) => {
    const base = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "").replace(/ /g, "-");
    let slug = base;
    while (seen.has(slug)) {
      seen.set(base, seen.get(base) + 1);
      slug = `${base}-${seen.get(base)}`;
    }
    seen.set(slug, 0);
    return slug;
  };
}

/** @param {any} node */
const hasLink = (node) => node.children?.some((c) => (c.type === "element" && c.tagName === "a") || hasLink(c));

/** @param {any} node @param {(t: string) => string} slug */
function ids(node, slug) {
  for (const child of node.children ?? []) {
    if (child.type !== "element") continue;
    if (/^h[1-6]$/.test(child.tagName)) {
      child.properties ??= {};
      if (typeof child.properties.id !== "string") child.properties.id = slug(textOf(child));
    } else ids(child, slug);
  }
}

/** @param {any} node */
function walk(node) {
  for (const child of node.children ?? []) {
    if (child.type !== "element") continue;
    if ((child.tagName === "h2" || child.tagName === "h3") && typeof child.properties?.id === "string") {
      const href = `#${child.properties.id}`;
      const props = { href, dataHeadingLink: "", className: ["heading-link"] };
      child.properties.className = [...(child.properties.className ?? []), "heading-anchor"];
      child.children = hasLink(child)
        ? [{ type: "element", tagName: "a", properties: { ...props, ariaLabel: "Link to this section" }, children: [structuredClone(icon)] }, ...child.children]
        : [{ type: "element", tagName: "a", properties: props, children: [structuredClone(icon), ...child.children] }];
    } else walk(child);
  }
}

export default function rehypeHeadingLinks() {
  /** @param {any} tree */
  return (tree) => {
    ids(tree, slugger());
    walk(tree);
  };
}
