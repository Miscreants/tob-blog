// RSS 2.0 feed: the 20 newest posts with their full text, as on the old blog.
// Hand-built — the format is small and @astrojs/rss would be the only reason
// for a dependency.
import type { APIRoute } from "astro";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { render } from "astro:content";
import { getPosts, postHref } from "../lib/blog";
import { feedHtml } from "../lib/feed-html";
import { site } from "../data/site";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const GET: APIRoute = async () => {
  const posts = (await getPosts()).slice(0, 20);
  const container = await AstroContainer.create();
  const items = await Promise.all(
    posts.map(async (p) => {
      const url = new URL(postHref(p), site.url).href;
      const { Content } = await render(p);
      const html = feedHtml(await container.renderToString(Content), url);
      return `    <item>
      <title>${esc(p.data.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${esc(html)}</description>
      <pubDate>${p.data.date.toUTCString()}</pubDate>
      <category>${esc(p.data.location)}</category>
${p.data.authors.map((a) => `      <dc:creator>${esc(a)}</dc:creator>`).join("\n")}
    </item>`;
    }),
  );

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(site.name)}</title>
    <link>${site.url}/</link>
    <atom:link href="${site.url}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${esc(site.description)}</description>
    <language>en</language>
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
