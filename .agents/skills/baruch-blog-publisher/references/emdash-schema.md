# Referencia de infraestructura y esquema EmDash (`baruch-cerna.dev`)

## Identificadores de Cloudflare
- **Account ID:** `632e885b1db85ea3473467ba8e23d33c`
- **Dominio:** `https://baruch-cerna.dev`
- **Worker:** `baruch-portfolio`
- **D1 Database:** `baruch-portfolio-db`
- **R2 Bucket (media):** `baruch-portfolio-media`
- **Author ID (Baruch Cerna):** `01MABPGSV4RGJFT8QKBX7EJTVB`
- **Locale por defecto:** `es` (inglés en `en`)
- **Prefijo público de archivos R2 servidos por EmDash:** `/_emdash/api/media/file/<storage_key>`

## Tabla `media` (D1)
```sql
CREATE TABLE "media" (
  "id" text primary key,
  "filename" text not null,
  "mime_type" text not null,
  "size" integer,
  "width" integer,
  "height" integer,
  "alt" text,
  "caption" text,
  "storage_key" text not null,
  "content_hash" text,
  "created_at" text default (datetime('now')),
  "author_id" text,
  "status" text default 'ready' not null,
  "blurhash" TEXT,
  "dominant_color" TEXT,
  "folder_id" text,
  "focal_x" real,
  "focal_y" real
);
```

Convención de claves:
- `id`: determinístico por post y rol, p. ej. `media-<prefix>-header`, `media-<prefix>-inline-1`.
- `storage_key`: `blog/<slug>/<role>.webp` (p. ej. `blog/mi-post/header.webp`).
- `mime_type`: `image/webp`.

## Tabla `ec_posts` (D1)
Campos clave al publicar:
- `id`: determinístico (p. ej. `post-mi-tema-es`)
- `slug`: URL limpia en minúsculas sin acentos
- `status`: `'published'`
- `author_id`: `'01MABPGSV4RGJFT8QKBX7EJTVB'`
- `locale`: `'es'`
- `translation_group`: mismo valor que `id` (o el `id` del post padre en traducciones `en`)
- `published_at`, `created_at`, `updated_at`: ISO 8601 a mediodía México (`YYYY-MM-DDT18:00:00.000Z`)
- `featured_image` (JSON):
```json
{
  "id": "media-mi-post-header",
  "provider": "local",
  "src": "/_emdash/api/media/file/blog/mi-post/header.webp",
  "alt": "Texto alternativo descriptivo en español",
  "width": 1400,
  "height": 787
}
```
- `content` (JSON array de bloques PortableText):
  - Párrafo / `h2` / `blockquote`: `{ "_type": "block", "_key": "...", "style": "normal|h2|blockquote", "markDefs": [...], "children": [...] }`
  - Enlace inline en `markDefs`: `{ "_key": "...", "_type": "link", "href": "https://..." }` referenciado en `span.marks`
  - Lista con viñetas: bloque `"style": "normal", "listItem": "bullet", "level": 1`
  - Imagen inline:
```json
{
  "_type": "image",
  "_key": "mi-post-img-1",
  "asset": {
    "_ref": "media-mi-post-inline-1",
    "url": "/_emdash/api/media/file/blog/mi-post/inline-1.webp"
  },
  "alt": "Texto alternativo descriptivo en español",
  "caption": "Pie de foto breve que aporta contexto al argumento.",
  "width": 1400,
  "height": 787
}
```

## Tabla FTS `_emdash_fts_posts`
EmDash D1 ya define triggers (`_emdash_fts_posts_insert`, `_emdash_fts_posts_update`, `_emdash_fts_posts_delete`) sincronizados por `ec_posts.rowid`, por lo que `scripts/publish_post.py` **no** debe hacer `DELETE`/`INSERT` manual sin `rowid` (evita colisiones de `rowid` en inserciones múltiples). Si alguna vez necesitas reconstruir el índice completo:
```sql
DELETE FROM _emdash_fts_posts;
INSERT INTO _emdash_fts_posts(rowid, id, locale, title, excerpt, content)
SELECT rowid, id, locale, title, excerpt,
  CASE WHEN content IS NULL THEN NULL
       WHEN json_valid(content) AND json_type(content) IN ('array', 'object')
       THEN (SELECT group_concat(j.value, ' ') FROM json_tree(content) AS j
             WHERE j.key IN ('text', 'alt', 'caption', 'code') AND j.type = 'text')
       ELSE content END
FROM ec_posts WHERE deleted_at IS NULL;
```

## Estructura JSON para `scripts/publish_post.py`
```json
{
  "posts": [
    {
      "id": "post-ejemplo-es",
      "slug": "ejemplo-de-articulo",
      "prefix": "ejm",
      "locale": "es",
      "title": "Título sobrio sin clickbait",
      "excerpt": "Resumen de una o dos oraciones.",
      "published_at": "2026-12-25T18:00:00.000Z",
      "forbidden_terms": [],
      "header": {
        "source_url": "https://cdn-oficial.ejemplo.com/hero.webp",
        "key": "header",
        "alt": "Descripción visual de la cabecera",
        "caption": "Descripción breve. Imagen: Fuente Oficial."
      },
      "blocks": [
        ["normal", "Párrafo inicial con **negritas** y [enlace oficial](https://example.com)."],
        ["h2", "Subtítulo"],
        ["image", {
          "source_url": "https://cdn-oficial.ejemplo.com/diagrama.png",
          "key": "inline-1",
          "alt": "Descripción visual",
          "caption": "Pie de foto breve. Imagen: Fuente Oficial."
        }],
        ["blockquote", "Cita verificable — Autor, medio"],
        ["ul", ["[Fuente oficial — Título](https://example.com)"]]
      ]
    }
  ]
}
```

- `translation_group`: mismo valor que `id` en el artículo en español; en su espejo en inglés (`locale: 'en'`), usa el `id` del artículo en español para que EmDash los enlace en el selector de idioma y en `hreflang`.

## Espejo en inglés (`existing_url`)
Cuando un post en inglés reutiliza las imágenes WebP ya subidas a R2 por su versión en español, omite `source_url` y pasa `existing_url`, `id`, `width`, `height`, `alt` y `caption` traducidos. El script **no** re-descarga ni duplica archivos en R2 ni filas en `media`:
```json
{
  "id": "post-ejemplo-en",
  "translation_group": "post-ejemplo-es",
  "slug": "example-article",
  "prefix": "ejmen",
  "locale": "en",
  "title": "Measured title without clickbait",
  "excerpt": "One or two sentence summary.",
  "published_at": "2026-12-25T18:00:00.000Z",
  "forbidden_terms": [],
  "header": {
    "id": "media-ejm-header",
    "existing_url": "/_emdash/api/media/file/blog/ejemplo-de-articulo/header.webp",
    "width": 1400,
    "height": 787,
    "alt": "Visual description of the header image",
    "caption": "Brief caption. Image: Official Source."
  },
  "blocks": [
    ["normal", "Opening paragraph with **bold text** and [official link](https://example.com)."]
  ]
}
```

> Nota: `source_url` es el campo recomendado (descarga desde la fuente oficial y re-hospeda en R2). `local_path` sigue soportado como respaldo solo para recursos oficiales ya descargados manualmente.
