import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

interface ContactPayload {
  name?: unknown;
  contact?: unknown;
  idea?: unknown;
  locale?: unknown;
  website?: unknown;
  "cf-turnstile-response"?: unknown;
}

const MESSAGES = {
  es: {
    invalidJson: "Solicitud inválida. Intenta enviar el formulario de nuevo.",
    nameError: "Escribe tu nombre (entre 2 y 120 caracteres).",
    contactError: "Indica un correo o medio de contacto válido (ej. tu@correo.com o @usuario).",
    ideaError: "Cuéntame un poco más sobre tu idea (mínimo 10 caracteres).",
    turnstileError: "No se pudo validar la verificación de seguridad. Recarga e intenta de nuevo.",
    serverError: "No se pudo guardar tu mensaje en este momento. Intenta de nuevo o escríbeme por LinkedIn.",
    dbUnavailable: "El servicio de contacto no está disponible en este momento.",
  },
  en: {
    invalidJson: "Invalid request. Please try submitting the form again.",
    nameError: "Please enter your name (between 2 and 120 characters).",
    contactError: "Please provide a valid email or contact handle (e.g. you@email.com or @handle).",
    ideaError: "Please share a bit more about your idea (at least 10 characters).",
    turnstileError: "Security verification failed. Please refresh and try again.",
    serverError: "Could not save your message right now. Please try again or reach out on LinkedIn.",
    dbUnavailable: "The contact service is temporarily unavailable.",
  },
} as const;

const ADMIN_INQUIRIES_URL = "https://baruch-cerna.dev/_emdash/admin/content/inquiries";
const NOTIFICATION_FROM = { email: "contacto@baruch-cerna.dev", name: "Baruch Cerna Portfolio" };
const NOTIFICATION_TO = "baruchalan3@gmail.com";

const INQUIRIES_COLLECTION_ID = "01MABM9INQUIRIES0000000001";
const INQUIRIES_FIELDS = [
  {
    id: "01MABM9INQFLD0000000000001",
    slug: "title",
    label: "Remitente",
    type: "string",
    required: 1,
    default_value: null,
    validation: null,
    sort_order: 0,
  },
  {
    id: "01MABM9INQFLD0000000000002",
    slug: "name",
    label: "Nombre",
    type: "string",
    required: 1,
    default_value: null,
    validation: null,
    sort_order: 1,
  },
  {
    id: "01MABM9INQFLD0000000000003",
    slug: "contact",
    label: "Contacto",
    type: "string",
    required: 1,
    default_value: null,
    validation: null,
    sort_order: 2,
  },
  {
    id: "01MABM9INQFLD0000000000004",
    slug: "idea",
    label: "Idea / Mensaje",
    type: "text",
    required: 1,
    default_value: null,
    validation: null,
    sort_order: 3,
  },
  {
    id: "01MABM9INQFLD0000000000005",
    slug: "source_locale",
    label: "Idioma",
    type: "select",
    required: 0,
    default_value: JSON.stringify("es"),
    validation: JSON.stringify({ options: ["es", "en"] }),
    sort_order: 4,
  },
  {
    id: "01MABM9INQFLD0000000000006",
    slug: "inquiry_status",
    label: "Estado",
    type: "select",
    required: 0,
    default_value: JSON.stringify("nuevo"),
    validation: JSON.stringify({ options: ["nuevo", "respondido", "archivado"] }),
    sort_order: 5,
  },
] as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function isEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function buildSlug(name: string, id: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "mensaje"}-${id.slice(0, 8)}`;
}

async function ensureInquiriesCollection(db: D1Database): Promise<void> {
  const existing = await db
    .prepare("SELECT id FROM _emdash_collections WHERE slug = 'inquiries' LIMIT 1")
    .first<{ id: string }>();

  if (existing?.id) return;

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS "ec_inquiries" (
        "id" text primary key,
        "slug" text,
        "status" text default 'draft',
        "author_id" text,
        "primary_byline_id" text,
        "created_at" text default (datetime('now')),
        "updated_at" text default (datetime('now')),
        "published_at" text,
        "scheduled_at" text,
        "deleted_at" text,
        "version" integer default 1,
        "live_revision_id" text references "revisions" ("id"),
        "draft_revision_id" text references "revisions" ("id"),
        "locale" text default 'en' not null,
        "translation_group" text,
        "title" text default '' not null,
        "name" text default '' not null,
        "contact" text default '' not null,
        "idea" text default '' not null,
        "source_locale" text,
        "inquiry_status" text,
        constraint "ec_inquiries_slug_locale_unique" unique ("slug", "locale")
      )`,
    )
    .run();

  await db
    .prepare(
      `INSERT OR IGNORE INTO "_emdash_collections" (
        "id", "slug", "label", "label_singular", "description", "icon",
        "supports", "source", "search_config", "has_seo", "url_pattern",
        "comments_enabled", "hidden", "sort_order", "admin_config",
        "title_field", "date_field", "routable", "edit_locking", "nav_group"
      ) VALUES (
        ?, 'inquiries', 'Mensajes', 'Mensaje',
        'Mensajes y solicitudes de proyecto enviados desde el formulario del portafolio.',
        'inbox', '[]', 'seed', '{"enabled":false}', 0, NULL,
        0, 0, 2, '{"listColumns":["contact","source_locale","inquiry_status"]}',
        NULL, 'createdAt', 0, 1, NULL
      )`,
    )
    .bind(INQUIRIES_COLLECTION_ID)
    .run();

  const collectionRow = await db
    .prepare("SELECT id FROM _emdash_collections WHERE slug = 'inquiries' LIMIT 1")
    .first<{ id: string }>();

  const collectionId = collectionRow?.id ?? INQUIRIES_COLLECTION_ID;

  for (const field of INQUIRIES_FIELDS) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO "_emdash_fields" (
          "id", "collection_id", "slug", "label", "type", "column_type",
          "required", "unique", "default_value", "validation", "widget", "options",
          "sort_order", "searchable", "translatable", "indexed"
        ) VALUES (?, ?, ?, ?, ?, 'TEXT', ?, 0, ?, ?, NULL, NULL, ?, 0, 0, 0)`,
      )
      .bind(
        field.id,
        collectionId,
        field.slug,
        field.label,
        field.type,
        field.required,
        field.default_value,
        field.validation,
        field.sort_order,
      )
      .run();
  }
}

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const headers = { "content-type": "application/json; charset=utf-8" };

  let body: ContactPayload;
  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return new Response(JSON.stringify({ ok: false, error: MESSAGES.es.invalidJson }), {
      status: 400,
      headers,
    });
  }

  const locale = body.locale === "en" ? "en" : "es";
  const msg = MESSAGES[locale];

  // Honeypot check: bots fill hidden fields; return silent success without storing.
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  }

  const runtimeEnv = env as unknown as {
    DB?: D1Database;
    EMAIL?: SendEmail;
    TURNSTILE_SECRET?: string;
    TURNSTILE_HOSTNAMES?: string;
  };

  // Canonical Cloudflare Turnstile Siteverify (fail closed before touching D1 or EMAIL).
  const expectedAction = "contact";
  const expectedHostnames = new Set(
    (runtimeEnv?.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean),
  );
  const turnstileToken = body["cf-turnstile-response"];
  if (
    typeof turnstileToken !== "string" ||
    turnstileToken.length === 0 ||
    turnstileToken.length > 2048 ||
    !runtimeEnv?.TURNSTILE_SECRET ||
    expectedHostnames.size === 0
  ) {
    return new Response(JSON.stringify({ ok: false, error: msg.turnstileError }), {
      status: 403,
      headers,
    });
  }

  try {
    const formParams = new URLSearchParams({
      secret: runtimeEnv.TURNSTILE_SECRET,
      response: turnstileToken,
    });
    const clientIp = request.headers.get("cf-connecting-ip");
    if (clientIp) {
      formParams.set("remoteip", clientIp);
    }

    const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: formParams,
    });
    if (!verifyRes.ok) {
      throw new Error(`siteverify HTTP ${verifyRes.status}`);
    }
    const verifyJson = (await verifyRes.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    if (
      verifyJson.success !== true ||
      verifyJson.action !== expectedAction ||
      typeof verifyJson.hostname !== "string" ||
      !expectedHostnames.has(verifyJson.hostname)
    ) {
      return new Response(JSON.stringify({ ok: false, error: msg.turnstileError }), {
        status: 403,
        headers,
      });
    }
  } catch (err) {
    console.error("[contact] Turnstile siteverify failed:", err);
    return new Response(JSON.stringify({ ok: false, error: msg.turnstileError }), {
      status: 403,
      headers,
    });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const contact = typeof body.contact === "string" ? body.contact.trim() : "";
  const idea = typeof body.idea === "string" ? body.idea.trim() : "";

  if (name.length < 2 || name.length > 120) {
    return new Response(JSON.stringify({ ok: false, error: msg.nameError }), {
      status: 400,
      headers,
    });
  }
  if (contact.length < 3 || contact.length > 180) {
    return new Response(JSON.stringify({ ok: false, error: msg.contactError }), {
      status: 400,
      headers,
    });
  }
  if (idea.length < 10 || idea.length > 3000) {
    return new Response(JSON.stringify({ ok: false, error: msg.ideaError }), {
      status: 400,
      headers,
    });
  }

  if (!runtimeEnv?.DB) {
    return new Response(JSON.stringify({ ok: false, error: msg.dbUnavailable }), {
      status: 503,
      headers,
    });
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  const title = `${name} (${contact})`.slice(0, 140);
  const slug = buildSlug(name, id);

  try {
    await ensureInquiriesCollection(runtimeEnv.DB);

    // Always store under the default locale ('es') so both ES and EN leads show together in EmDash Admin.
    await runtimeEnv.DB.prepare(
      `INSERT INTO "ec_inquiries" (
        "id", "slug", "status", "created_at", "updated_at", "published_at",
        "version", "locale", "translation_group",
        "title", "name", "contact", "idea", "source_locale", "inquiry_status"
      ) VALUES (?, ?, 'published', ?, ?, ?, 1, 'es', ?, ?, ?, ?, ?, ?, 'nuevo')`,
    )
      .bind(id, slug, now, now, now, id, title, name, contact, idea, locale)
      .run();
  } catch (err) {
    console.error("[contact] Failed to store inquiry in EmDash D1:", err);
    return new Response(JSON.stringify({ ok: false, error: msg.serverError }), {
      status: 500,
      headers,
    });
  }

  // Notify via Cloudflare Email Service (free on Workers Free for verified destination addresses).
  // Note: Sending automatic confirmation emails to arbitrary external prospects requires Workers Paid.
  if (runtimeEnv.EMAIL) {
    try {
      const safeName = sanitizeHeader(name);
      const replyTo = isEmailAddress(contact) ? contact : undefined;
      const langLabel = locale === "en" ? "Inglés (en)" : "Español (es)";

      const textBody = [
        `Nuevo mensaje en baruch-cerna.dev`,
        ``,
        `Nombre: ${name}`,
        `Contacto: ${contact}`,
        `Idioma: ${langLabel}`,
        `Fecha (UTC): ${now}`,
        ``,
        `Idea / Mensaje:`,
        idea,
        ``,
        `Ver en EmDash Admin: ${ADMIN_INQUIRIES_URL}`,
      ].join("\n");

      const htmlBody = `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:24px;background:#0a0a0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#e5e5e5;">
    <div style="max-width:560px;margin:0 auto;background:#141414;border:1px solid #262626;border-radius:12px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:1px solid #262626;">
        <p style="margin:0 0 4px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#a3a3a3;">baruch-cerna.dev</p>
        <h1 style="margin:0;font-size:20px;font-weight:600;color:#ffffff;">Nuevo mensaje de contacto</h1>
      </div>
      <div style="padding:20px 24px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr>
            <td style="padding:6px 0;color:#a3a3a3;width:110px;vertical-align:top;">Nombre</td>
            <td style="padding:6px 0;color:#ffffff;font-weight:500;">${escapeHtml(name)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#a3a3a3;vertical-align:top;">Contacto</td>
            <td style="padding:6px 0;color:#ffffff;">${escapeHtml(contact)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#a3a3a3;vertical-align:top;">Idioma</td>
            <td style="padding:6px 0;color:#d4d4d4;">${escapeHtml(langLabel)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#a3a3a3;vertical-align:top;">Fecha (UTC)</td>
            <td style="padding:6px 0;color:#d4d4d4;">${escapeHtml(now)}</td>
          </tr>
        </table>
        <div style="margin-top:16px;padding:16px;background:#0f0f0f;border:1px solid #262626;border-radius:8px;">
          <p style="margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#a3a3a3;">Idea / Mensaje</p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#f5f5f5;white-space:pre-wrap;">${escapeHtml(idea)}</p>
        </div>
        <div style="margin-top:20px;">
          <a href="${ADMIN_INQUIRIES_URL}" style="display:inline-block;padding:10px 18px;background:#ffffff;color:#0a0a0a;text-decoration:none;font-size:14px;font-weight:600;border-radius:8px;">Abrir en EmDash Admin</a>
        </div>
      </div>
    </div>
  </body>
</html>`;

      await runtimeEnv.EMAIL.send({
        from: NOTIFICATION_FROM,
        to: NOTIFICATION_TO,
        ...(replyTo ? { replyTo } : {}),
        subject: `Nuevo mensaje en baruch-cerna.dev — ${safeName}`,
        text: textBody,
        html: htmlBody,
      });
    } catch (err) {
      console.error("[contact] Cloudflare Email send failed:", err);
    }
  }

  return new Response(JSON.stringify({ ok: true, id }), { status: 200, headers });
};
