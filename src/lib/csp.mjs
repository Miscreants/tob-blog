// Writes the Content-Security-Policy into dist/_headers once the pages exist.
// Inline scripts are allowed by hash, so an injected one won't run. Styles
// need 'unsafe-inline': KaTeX and Shiki color through style attributes, which
// can't be hashed. Images and embeds accept any https host, since posts do.
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Cloudflare drops _headers lines over this length.
const MAX_LINE = 2000;

/** @returns {import('astro').AstroIntegration} */
export default function csp() {
  return {
    name: "csp",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const hashes = new Set();
        for (const file of await fs.readdir(dir, { recursive: true })) {
          if (!file.endsWith(".html")) continue;
          const html = await fs.readFile(new URL(file.replaceAll("\\", "/"), dir), "utf8");
          for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
            if (!code || /\ssrc=/.test(attrs) || /type="application\/(ld\+)?json"/.test(attrs)) continue;
            hashes.add(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
          }
        }

        const policy = [
          "default-src 'self'",
          `script-src 'self' ${[...hashes].sort().join(" ")} https://plausible.io https://static.cloudflareinsights.com`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: https:",
          "font-src 'self' data:",
          "connect-src 'self' https://api.hsforms.com https://plausible.io https://cloudflareinsights.com",
          "frame-src 'self' https:",
          "frame-ancestors 'self'",
          "form-action 'self'",
          "base-uri 'self'",
          "object-src 'none'",
          "upgrade-insecure-requests",
        ].join("; ");
        const line = `  Content-Security-Policy: ${policy}`;
        if (line.length > MAX_LINE) throw new Error(`CSP is ${line.length} characters; Cloudflare allows ${MAX_LINE}`);

        const path = fileURLToPath(new URL("_headers", dir));
        const headers = await fs.readFile(path, "utf8");
        // The `/*` block is the last one in public/_headers.
        await fs.writeFile(path, `${headers.trimEnd()}\n${line}\n`);
        logger.info(`${hashes.size} inline scripts hashed, ${line.length} characters`);
      },
    },
  };
}
