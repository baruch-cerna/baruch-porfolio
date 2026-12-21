import { EmDashWorker } from "@emdash-cms/cloudflare/worker";

export {
  EmDashRoom,
  EmDashRoomSite,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

const MEDIA_CACHE_CONTROL =
  "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800";
const BLOG_CACHE_CONTROL =
  "public, max-age=60, s-maxage=300, stale-while-revalidate=600";

function getCacheControlForRequest(request: Request, url: URL): string | null {
  if (request.method !== "GET") return null;
  if (request.headers.get("upgrade")?.toLowerCase() === "websocket") return null;

  const { pathname } = url;
  if (pathname.startsWith("/_emdash/api/media/file/")) {
    return MEDIA_CACHE_CONTROL;
  }

  const isPublicBlog =
    pathname === "/blog" ||
    pathname.startsWith("/blog/") ||
    pathname === "/en/blog" ||
    pathname.startsWith("/en/blog/") ||
    pathname === "/sitemap-blog.xml";

  if (!isPublicBlog) return null;

  const cookie = request.headers.get("cookie") ?? "";
  if (cookie.includes("emdash")) return null;

  return BLOG_CACHE_CONTROL;
}

export default class PortfolioWorker extends EmDashWorker {
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const cacheControl = getCacheControlForRequest(request, url);
    if (!cacheControl) {
      return super.fetch(request);
    }

    const cache = (caches as unknown as { default: Cache }).default;
    const cacheKey = new Request(url.toString(), { method: "GET" });
    const cached = await cache.match(cacheKey);
    if (cached) {
      const hitHeaders = new Headers(cached.headers);
      hitHeaders.set("x-edge-cache", "HIT");
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers: hitHeaders,
      });
    }

    const originResponse = await super.fetch(request);
    if (originResponse.status !== 200 || originResponse.headers.has("set-cookie")) {
      return originResponse;
    }

    const headers = new Headers(originResponse.headers);
    headers.set("cache-control", cacheControl);
    headers.set("x-edge-cache", "MISS");

    const cacheableResponse = new Response(originResponse.body, {
      status: originResponse.status,
      statusText: originResponse.statusText,
      headers,
    });

    this.ctx.waitUntil(cache.put(cacheKey, cacheableResponse.clone()));
    return cacheableResponse;
  }
}
