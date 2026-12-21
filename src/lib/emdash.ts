import {
  getEmDashCollection,
  getEmDashEntry,
  getHreflangAlternates,
  getTranslations,
} from "emdash";
import type { Lang } from "../i18n/ui";
import { projects as staticProjectsEs, projectsEn as staticProjectsEn } from "../data/index.data";

export interface PortfolioProject {
  title: string;
  desc: string;
  url: string;
  image: string;
  imageAlt: string;
  tags: string[];
  order: number;
  slug: string | null;
}

export interface BlogPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string | null;
  imageAlt: string;
  publishedAt: Date | null;
}

function resolveImageSrc(image: unknown): string | null {
  if (!image) return null;
  if (typeof image === "string") return image;
  if (typeof image === "object" && "src" in image && typeof (image as { src?: unknown }).src === "string") {
    return (image as { src: string }).src;
  }
  return null;
}

function getStaticFallbackProjects(locale: Lang): PortfolioProject[] {
  const source = locale === "en" ? staticProjectsEn : staticProjectsEs;
  return source.map((project, index) => ({
    title: project.title,
    desc: project.body,
    url: project.href,
    image: resolveImageSrc(project.image) ?? "",
    imageAlt: locale === "en" ? `${project.title} Project Screenshot` : `Imagen de ${project.title}`,
    tags: project.technologies,
    order: index + 1,
    slug: null,
  }));
}

export async function getPortfolioProjects(locale: Lang): Promise<PortfolioProject[]> {
  try {
    const result = await getEmDashCollection("projects", {
      locale,
      status: "published",
    });

    const entries = result?.entries ?? [];
    if (entries.length === 0) {
      return getStaticFallbackProjects(locale);
    }

    const mapped = entries
      .filter((entry: any) => entry?.data?.featured !== false)
      .map((entry: any, idx: number): PortfolioProject => {
        const data = entry.data ?? {};
        const uploadedImg = resolveImageSrc(data.featured_image);
        const fallbackUrl = typeof data.image_url === "string" ? data.image_url : "";
        const rawTech = Array.isArray(data.technologies) ? data.technologies : [];
        const tags = rawTech
          .map((item: unknown) => {
            if (typeof item === "string") return item;
            if (item && typeof item === "object" && "name" in item) {
              return String((item as { name: unknown }).name ?? "");
            }
            return "";
          })
          .filter(Boolean);

        return {
          title: String(data.title ?? ""),
          desc: String(data.summary ?? data.body ?? ""),
          url: String(data.url ?? "#"),
          image: uploadedImg || fallbackUrl,
          imageAlt:
            String(
              data.image_alt ||
                (data.featured_image?.alt ?? "") ||
                (locale === "en" ? `${data.title} Project Screenshot` : `Imagen de ${data.title}`),
            ),
          tags,
          order: typeof data.sort_order === "number" ? data.sort_order : idx + 1,
          slug: typeof data.slug === "string" ? data.slug : null,
        };
      })
      .sort((a, b) => a.order - b.order);

    return mapped.length > 0 ? mapped : getStaticFallbackProjects(locale);
  } catch (err) {
    console.warn("[emdash] Falling back to static projects:", err);
    return getStaticFallbackProjects(locale);
  }
}

export async function getBlogPosts(locale: Lang): Promise<BlogPostSummary[]> {
  try {
    const result = await getEmDashCollection("posts", {
      locale,
      status: "published",
    });

    const entries = result?.entries ?? [];
    return entries
      .map((entry: any): BlogPostSummary | null => {
        const data = entry.data ?? {};
        const slug = typeof data.slug === "string" ? data.slug : null;
        if (!slug) return null;
        const publishedAt = data.publishedAt ? new Date(data.publishedAt) : null;
        return {
          id: String(data.id ?? entry.id ?? slug),
          slug,
          title: String(data.title ?? ""),
          excerpt: String(data.excerpt ?? ""),
          image: resolveImageSrc(data.featured_image),
          imageAlt: String(data.featured_image?.alt ?? data.title ?? ""),
          publishedAt,
        };
      })
      .filter((item): item is BlogPostSummary => item !== null)
      .sort((a, b) => {
        const ta = a.publishedAt?.getTime() ?? 0;
        const tb = b.publishedAt?.getTime() ?? 0;
        return tb - ta;
      });
  } catch (err) {
    console.warn("[emdash] Unable to load blog posts:", err);
    return [];
  }
}

export async function getBlogPost(slug: string, locale: Lang) {
  try {
    const { entry, error, fallbackLocale } = await getEmDashEntry("posts", slug, {
      locale,
    });
    if (error) {
      console.warn("[emdash] Error fetching post:", error);
      return { entry: null, fallbackLocale: undefined };
    }
    return { entry: entry ?? null, fallbackLocale };
  } catch (err) {
    console.warn("[emdash] Unable to load blog post:", err);
    return { entry: null, fallbackLocale: undefined };
  }
}

export async function getPostLangUrls(entryId: string): Promise<Partial<Record<Lang, string>>> {
  const urls: Partial<Record<Lang, string>> = {
    es: "/blog",
    en: "/en/blog",
  };
  try {
    const { translations } = await getTranslations("posts", entryId);
    for (const tr of translations ?? []) {
      if (tr.status === "published" && tr.slug) {
        if (tr.locale === "es") {
          urls.es = `/blog/${tr.slug}`;
        } else if (tr.locale === "en") {
          urls.en = `/en/blog/${tr.slug}`;
        }
      }
    }
  } catch (err) {
    console.warn("[emdash] Unable to load post translations:", err);
  }
  return urls;
}

export async function getPostHreflangAlternates(entryId: string, siteUrl: string) {
  try {
    return await getHreflangAlternates("posts", entryId, { siteUrl });
  } catch (err) {
    console.warn("[emdash] Unable to load hreflang alternates:", err);
    return [];
  }
}

export function formatPostDate(date: Date | null, locale: Lang): string {
  if (!date || Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}
