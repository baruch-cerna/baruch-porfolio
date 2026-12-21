import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { d1, r2 } from "@emdash-cms/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";
import { Features } from "lightningcss";

// https://astro.build/config
export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  site: "https://baruch-cerna.dev",
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
  // EmDash requires the default locale to stay unprefixed so /_emdash/admin resolves cleanly.
  i18n: {
    defaultLocale: "es",
    locales: ["es", "en"],
    fallback: {
      en: "es",
    },
  },
  image: {
    remotePatterns: [{ protocol: "https" }],
  },
  integrations: [
    react(),
    sitemap({
      customPages: [
        "https://baruch-cerna.dev/",
        "https://baruch-cerna.dev/en/",
        "https://baruch-cerna.dev/blog/",
        "https://baruch-cerna.dev/en/blog/",
        "https://baruch-cerna.dev/contact/",
        "https://baruch-cerna.dev/en/contact/",
        "https://baruch-cerna.dev/privacidad/",
        "https://baruch-cerna.dev/en/privacy/",
      ],
      customSitemaps: ["https://baruch-cerna.dev/sitemap-blog.xml"],
      filter: (page) => {
        const { pathname } = new URL(page);
        if (pathname.includes("/_emdash") || pathname.includes("/api/")) return false;
        if (pathname === "/es/" || pathname.startsWith("/es/")) return false;
        if (pathname === "/en/es/" || pathname.startsWith("/en/es/")) return false;
        if (pathname.startsWith("/en/privacidad")) return false;
        return true;
      },
      serialize: (item) => {
        const url = new URL(item.url);
        const p = url.pathname;
        const pairs = {
          "/": [
            { url: "https://baruch-cerna.dev/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/", lang: "en-US" },
          ],
          "/en/": [
            { url: "https://baruch-cerna.dev/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/", lang: "en-US" },
          ],
          "/blog/": [
            { url: "https://baruch-cerna.dev/blog/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/blog/", lang: "en-US" },
          ],
          "/en/blog/": [
            { url: "https://baruch-cerna.dev/blog/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/blog/", lang: "en-US" },
          ],
          "/contact/": [
            { url: "https://baruch-cerna.dev/contact/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/contact/", lang: "en-US" },
          ],
          "/en/contact/": [
            { url: "https://baruch-cerna.dev/contact/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/contact/", lang: "en-US" },
          ],
          "/privacidad/": [
            { url: "https://baruch-cerna.dev/privacidad/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/privacy/", lang: "en-US" },
          ],
          "/en/privacy/": [
            { url: "https://baruch-cerna.dev/privacidad/", lang: "es-MX" },
            { url: "https://baruch-cerna.dev/en/privacy/", lang: "en-US" },
          ],
        };
        if (pairs[p]) {
          item.links = pairs[p];
        }
        return item;
      },
    }),
    emdash({
      database: d1({ binding: "DB", session: "auto", coalesce: true }),
      storage: r2({ binding: "MEDIA" }),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    css: {
      // Keep light-dark() native so EmDash theme switching works in production.
      lightningcss: { exclude: Features.LightDark },
    },
  },
  devToolbar: { enabled: false },
});