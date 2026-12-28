/** Removes every <span> that starts with `open`, along with the spans inside it. */
function dropSpans(html: string, open: string): string {
  let out = "";
  let from = 0;
  for (let at = html.indexOf(open); at !== -1; at = html.indexOf(open, from)) {
    out += html.slice(from, at);
    const tag = /<(\/?)span\b/g;
    tag.lastIndex = at;
    let depth = 0;
    let m: RegExpExecArray | null;
    do {
      m = tag.exec(html);
      if (!m) throw new Error(`Unclosed ${open}`);
      depth += m[1] ? -1 : 1;
    } while (depth);
    from = tag.lastIndex + 1;
  }
  return out + html.slice(from);
}

/** A rendered post body, made safe for feed readers: they have none of the
 *  site's CSS or JS and don't resolve relative URLs. */
export function feedHtml(html: string, postUrl: string): string {
  const absolute = (url: string) => new URL(url.replaceAll("&amp;", "&"), postUrl).href.replaceAll("&", "&amp;");
  return (
    dropSpans(html, '<span class="katex-html"')
      .replace(/<!DOCTYPE[^>]*>/i, "")
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, "")
      // The language and copy-button bar over each code block.
      .replace(/<div class="code-frame__bar">[\s\S]*?<\/button><\/div>/g, "")
      .replace(/<svg\b[^>]*class="heading-link__icon"[\s\S]*?<\/svg>/g, "")
      // KaTeX renders twice, as MathML and as styled spans. Keep the MathML.
      .replace(/<annotation\b[\s\S]*?<\/annotation>/g, "")
      // Syntax colors are CSS variables a reader doesn't have.
      .replace(/ style="[^"]*--astro-code[^"]*"/g, "")
      .replace(/ srcset="[^"]*"| sizes="[^"]*"/g, "")
      .replace(/ (src|href|poster)="([^"]+)"/g, (all, attr, url) => (/^(data|mailto):/.test(url) ? all : ` ${attr}="${absolute(url)}"`))
      .trim()
  );
}
