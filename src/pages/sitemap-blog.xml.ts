import type { APIRoute } from "astro";
import { getEmDashCollection, getHreflangAlternates } from "emdash";

export const prerender = false;

const SITE_URL = "https://baruch-cerna.dev";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toIsoDate(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export const GET: APIRoute = async () => {
  const locales = ["es", "en"] as const;
  const urls: Array<{
    loc: string;
    lastmod: string | null;
    alternates: Array<{ hreflang: string; href: string }>;
  }> = [];

  for (const locale of locales) {
    try {
      const result = await getEmDashCollection("posts", {
        locale,
        status: "published",
      });
      const entries = result?.entries ?? [];

      for (const entry of entries as Array<any>) {
        const data = entry?.data ?? {};
        const slug = typeof data.slug === "string" ? data.slug.trim() : "";
        if (!slug) continue;

        const pathPrefix = locale === "es" ? "/blog" : "/en/blog";
        const loc = `${SITE_URL}${pathPrefix}/${encodeURIComponent(slug)}`;
        const lastmod = toIsoDate(data.updatedAt ?? data.publishedAt);

        let alternates: Array<{ hreflang: string; href: string }> = [];
        if (typeof data.id === "string" && data.id.length > 0) {
          try {
            alternates = await getHreflangAlternates("posts", data.id, {
              siteUrl: SITE_URL,
            });
          } catch {
            alternates = [];
          }
        }

        urls.push({ loc, lastmod, alternates });
      }
    } catch (err) {
      console.warn(`[sitemap-blog] Could not query ${locale} posts:`, err);
    }
  }

  const body = urls
    .map((item) => {
      const parts = [`    <loc>${escapeXml(item.loc)}</loc>`];
      if (item.lastmod) {
        parts.push(`    <lastmod>${escapeXml(item.lastmod)}</lastmod>`);
      }
      for (const alt of item.alternates) {
        parts.push(
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(alt.href)}" />`,
        );
      }
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
};
