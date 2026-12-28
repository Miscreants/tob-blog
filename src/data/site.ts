// Central site identity. Seo.astro, lib/schema.ts and astro.config all read from
// here — the production origin is declared nowhere else.

export const site = {
  /** Brand / site name — og:site_name and schema.org Organization. */
  name: "The Trail of Bits Blog",
  /** Production origin, no trailing slash. */
  url: "https://blog.trailofbits.com",
  /** Default meta description; pages override per page. */
  description:
    "Research, tools and field notes from the engineers at Trail of Bits. Browse by folder, filter by post type, or search the whole tree.",
  /** Default social-share image in /public. */
  ogImage: "/og.png",
  /** Organization logo in /public, for JSON-LD. */
  logo: "/apple-touch-icon.png",
  twitter: "@trailofbits",
  sameAs: [
    "https://x.com/trailofbits",
    "https://www.linkedin.com/company/trail-of-bits",
    "https://github.com/trailofbits",
    "https://infosec.exchange/@trailofbits",
  ] as string[],
};

/** Top-bar links beside the search. */
export const topLinks: { label: string; href: string; external?: boolean }[] = [{ label: "Subscribe", href: "#subscribe" }];

/** The Info panel's "About us" (info sidebar, end of the mobile directory). */
export const about = {
  text: "Since 2012, Trail of Bits has helped secure some of the world’s most targeted organizations and products. We combine high-end security research with a real-world attacker mentality to reduce risk and fortify code.",
  link: { label: "trailofbits.com", href: "https://www.trailofbits.com" },
};

/** Where to find us. `icon` names a file in src/assets/icons/social; the
 *  one-line rows under a subscribe form skip the entries marked `infoOnly`. */
export const socialLinks: { label: string; href: string; icon: string; infoOnly?: boolean }[] = [
  { label: "X", href: "https://x.com/trailofbits", icon: "x" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/trail-of-bits", icon: "linkedin" },
  { label: "GitHub", href: "https://github.com/trailofbits", icon: "github" },
  { label: "Mastodon", href: "https://infosec.exchange/@trailofbits", icon: "mastodon" },
  { label: "Hacker News", href: "https://news.ycombinator.com/from?site=trailofbits.com", icon: "hacker-news", infoOnly: true },
  { label: "RSS", href: "/rss.xml", icon: "rss" },
];

export const legalLinks = [
  { label: "Privacy Policy", href: "https://www.trailofbits.com/privacy-policy" },
  { label: "Vulnerability Disclosure", href: "https://www.trailofbits.com/vulnerability-disclosure-policy" },
];

/** The HubSpot form behind every newsletter signup (lib/newsletter.ts). Both
 *  ids are public; they are the ones the old blog submitted to. */
export const newsletter = {
  portalId: "22554992",
  formId: "d1082f9e-fe94-4a9a-9790-14a064b75e1e",
};

/** Plausible's site script. Layout loads it on the production host only. */
export const plausibleScript = "https://plausible.io/js/pa-ihytgnxzqJNq39r3XVtHz.js";
