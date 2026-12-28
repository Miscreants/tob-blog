// Marks inside code fences, set from the fence's info string:
//
//   ```ruby {1,5-7}   shades lines 1 and 5 to 7
//   ```text marks     reads <strong>, <em>, <s>, <sub>, <sup> and <mark> in the
//                     block as formatting. Any of them, or a <span>, can take a
//                     color: class="tint-red" (blue, green, orange, purple, gray).
//
// Tags become Shiki decorations, so the copied text stays clean. Styles are in
// global.css, under prose-blog.
const TAG = /<(\/?)(strong|em|s|sub|sup|mark|span)(?: class="([\w -]+)")?>/g;

/** @returns {import('shiki').ShikiTransformer} */
export default function shikiMarks() {
  return {
    name: "marks",
    preprocess(code, options) {
      if (!/\bmarks\b/.test(options.meta?.__raw ?? "")) return;
      /** @type {{ tagName: string, className?: string, start: number }[]} */
      const open = [];
      const decorations = [...(options.decorations ?? [])];
      let text = "";
      let last = 0;
      for (const m of code.matchAll(TAG)) {
        text += code.slice(last, m.index);
        last = m.index + m[0].length;
        if (!m[1]) {
          open.push({ tagName: m[2], className: m[3], start: text.length });
          continue;
        }
        const tag = open.pop();
        if (tag?.tagName !== m[2]) throw new Error(`Code marks: unexpected </${m[2]}> near "${text.slice(-40)}"`);
        decorations.push({
          start: tag.start,
          end: text.length,
          tagName: tag.tagName,
          alwaysWrap: true,
          properties: tag.className ? { class: tag.className } : {},
        });
      }
      if (open.length) throw new Error(`Code marks: <${open[0].tagName}> is never closed`);
      options.decorations = decorations;
      return text + code.slice(last);
    },
    line(node, line) {
      const ranges = this.options.meta?.__raw?.match(/\{([\d,-]+)\}/)?.[1];
      const on = ranges?.split(",").some((r) => {
        const [from, to = from] = r.split("-").map(Number);
        return line >= from && line <= to;
      });
      if (on) this.addClassToHast(node, "line--marked");
    },
  };
}
