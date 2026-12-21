---
name: baruch-blog-publisher
description: Protocolo completo bilingüe (es + en) para investigar, redactar con la voz de Baru (baru-writer), ilustrar con imágenes oficiales optimizadas en WebP (1 header + 1 a 3 inline), subir a Cloudflare R2 y publicar o actualizar artículos y sus espejos en inglés en el blog EmDash CMS de baruch-cerna.dev. Úsala siempre que se pida escribir, traducir, ilustrar, actualizar o publicar un artículo o compendio semanal en el blog del portafolio.
---

# Baruch Blog Publisher

Protocolo estándar para producir y publicar entradas del blog de `baruch-cerna.dev` en EmDash CMS sobre Cloudflare Workers (D1 + R2).

Antes de redactar cualquier texto, lee siempre:
1. `.agents/skills/baru-writer/SKILL.md`
2. `.agents/skills/baru-writer/references/muestras.md`
3. `.agents/skills/baru-writer/references/firma.md`
4. `.agents/skills/baru-writer/references/analisis.md`
5. `references/emdash-schema.md` (dentro de esta misma skill)

## 1. Cadencia y reglas de fechado
- **Artículos temáticos individuales:** fecha del día de publicación o del cierre del acontecimiento a mediodía hora de México (`YYYY-MM-DDT18:00:00.000Z`). Cada gran anuncio o tema relevante del mes merece su propio artículo de fondo.
- **Compendios semanales:** se publica y fecha **un compendio por cada viernes ya transcurrido del mes** (`YYYY-MM-DDT18:00:00.000Z`). Regla estricta de corte temporal: un compendio fechado en viernes solo puede mencionar hechos ocurridos hasta ese viernes inclusive; nunca incluir anuncios del fin de semana o lunes posterior. Usa el campo `forbidden_terms` en el JSON para blindar esta regla automáticamente.

### Cobertura obligatoria de artículos individuales (no solo compendios)
Los compendios semanales de los viernes resumen el pulso de la semana, pero **nunca sustituyen** a los artículos de fondo. Al cerrar la cobertura de un mes, audita explícitamente todos los actores clave para no omitir ningún frente principal (por ejemplo, cubrir OpenAI y Anthropic y olvidar Google o DeepMind).

**Empresas y laboratorios que ameritan post dedicado ante lanzamientos mayores:**
- *IA de frontera y pesos abiertos:* **Google / Google DeepMind** (familia Gemini, agentes, modelos de voz, video y ciberseguridad, Gemma, TPUs), **OpenAI**, **Anthropic**, **Meta AI**, **xAI**, **Mistral**, **DeepSeek** y **Alibaba Qwen**.
- *Nube, silicio e infraestructura web:* **AWS**, **Microsoft / Azure**, **Google Cloud**, **Cloudflare**, **NVIDIA**, **AMD** y **Apple**.
- *Frontera científica, seguridad y temas transversales:* **computación cuántica** (Google Quantum AI, Quantinuum, PsiQuantum, IBM Quantum), **criptografía post-cuántica y ciberseguridad** (NIST, CISA, alertas coordinadas), robótica, así como política tecnológica, regulación y psicología o ciencias cognitivas cuando surja un estudio o fallo de alto impacto.

**Eventos y conferencias que ameritan cobertura dedicada (cuando haya anuncios sustantivos):**
- **Google I/O**, **Google Cloud Next**, **AWS re:Invent**, **Microsoft Build**, **Apple WWDC**, **NVIDIA GTC**, **OpenAI DevDay**, **Meta Connect**, **Cloudflare Birthday / Security / Developer Week** y congresos científicos clave (**NeurIPS / ICML**) cuando un estudio cambie el consenso.

**Criterio de decisión rápido:**
- *Post dedicado:* modelo insignia o especialista nuevo, cambio estructural de precios, acceso restringido o arquitectura, estudio empírico o benchmark que cuestione el consenso, hito industrial de hardware o keynote mayor.
- *Solo compendio del viernes:* actualizaciones menores, parches incrementales o notas secundarias de contexto.

## 2. Investigación y rigor factual
1. Prioriza **fuentes oficiales primarias**: blogs de laboratorios, documentación técnica, *system cards*, *release notes*, *papers* y comunicados institucionales.
2. Contrasta los anuncios con **evaluaciones independientes** y **reacciones públicas de personas relevantes con nombre** (investigadores, desarrolladores, CEOs, analistas). Nunca inventes citas ni atribuyas opiniones anónimas.
3. Incluye enlaces oficiales clicables dentro del cuerpo usando `[texto](https://...)` (el script los convierte a `markDefs` reales de PortableText) y cierra con una sección `Fuentes consultadas` en lista (`ul`).

## 3. Redacción con `baru-writer`
- Ortografía, tildes y concordancia impecables.
- Teje de forma natural al menos 4 invariantes de `baru-writer`: separar lo que se suele mezclar, encadenar y rematar tarde, contrapeso de dos polos, hendidas (`Lo que… es lo que…`), una única analogía central de mecanismo/espacio/cuerpo, recoger antes de avanzar (`Todo esto…`), honestidad sobre el alcance (`en mi opinión`, `creo que`, `quizá`), y tono serio/cálido sin venta.
- **Prohibiciones absolutas (0 ocurrencias):** `!`, `;`, emojis, `sin embargo`, `no obstante`, `por otro lado`, `en definitiva`, `sin duda`, `en el mundo actual`, `en conclusión`, `cabe destacar`.
- Máximo 2 usos del mismo conector en una ventana de 300 palabras; adverbios en `-mente` por debajo de 8 por cada 1,000 palabras.

## 4. Política de imágenes oficiales (sin generación con IA)
**Prohibido generar imágenes con IA (`generate_image`) para el blog.** Todas las imágenes deben buscarse en internet, priorizando siempre **fuentes oficiales primarias**:
- Extraer la imagen hero / `og:image` o recursos de prensa oficiales de la fuente (OpenAI, Anthropic, Google Blog, Cloudflare Blog, AboutAmazon/AWS, Mistral, Meta Research, Quantinuum, PsiQuantum, NVIDIA Newsroom, etc.).
- Solo si la fuente oficial no ofrece una imagen utilizable, recurrir a prensa tecnológica acreditada o Wikimedia Commons.
- Cada artículo debe llevar **1 imagen de cabecera (`header` → `featured_image`)** y **1 a 3 imágenes dentro del texto (recomendado: 2 inline)**.
- **Siempre descargar, optimizar a WebP y re-hospedar en R2 (`baruch-portfolio-media`)** mediante `source_url` en `scripts/publish_post.py` (ancho máximo 1400 px, calidad 86, preservando transparencia si existe). Así se evitan *hotlinks* rotos y se garantiza carga rápida desde `baruch-cerna.dev`.
- **Crédito obligatorio:** cada imagen debe llevar un `alt` descriptivo en español y un `caption` breve que cite explícitamente el origen (por ejemplo: `Imagen: OpenAI.`, `Imagen: Anthropic.`, `Imagen: Cloudflare.`).

## 5. Flujo de publicación con `scripts/publish_post.py`
1. Guarda los archivos temporales (JSON de especificación) **fuera** del repositorio (por ejemplo en el directorio `scratch/` de la sesión). Nunca dejes imágenes crudas ni archivos SQL temporales en el repo.
2. Valida primero en seco (descarga y valida dimensiones/decodificación de cada `source_url`, optimiza a WebP y corre el linter de `baru-writer`):
   ```bash
   python3 .agents/skills/baruch-blog-publisher/scripts/publish_post.py /ruta/al/post.json --dry-run
   ```
   Corrige cualquier fallo de estilo, puntuación, conectores, `forbidden_terms` o descarga de imagen hasta que imprima `CHECK: PASS`.
3. Publica en producción (sube WebP a R2, registra en `media`, hace upsert en `ec_posts` y los triggers nativos de D1 sincronizan `_emdash_fts_posts`, luego verifica en vivo):
   ```bash
   python3 .agents/skills/baruch-blog-publisher/scripts/publish_post.py /ruta/al/post.json --publish
   ```
4. Verifica que respondan HTTP `200`:
   - `https://baruch-cerna.dev/blog` y `https://baruch-cerna.dev/en/blog` (con miniaturas y fecha formateada en cada idioma)
   - `https://baruch-cerna.dev/blog/<slug-es>` y `https://baruch-cerna.dev/en/blog/<slug-en>` (header `<figure>`, imágenes inline `<figure>`, `<h2>`, enlaces `<a>`, selector de idioma `es ↔ en` y `og:image` absoluto, sin `[object Object]` ni `_type`)
   - Cada URL `/_emdash/api/media/file/blog/<slug>/<archivo>.webp` con `content-type: image/webp`
   - `https://baruch-cerna.dev/sitemap-blog.xml` incluyendo ambos `<loc>` (`es` y `en`), `<lastmod>` y etiquetas `hreflang`

## 6. Espejo obligatorio en inglés (`es` + `en`)
**Todo artículo publicado en español debe tener su espejo completo en inglés** antes de dar por cerrada la tarea:
- **Vinculación:** comparte el mismo `translation_group` (igual al `id` del artículo en español), la misma fecha `published_at`, y un `id` terminado en `-en` con `locale: "en"` y slug limpio en inglés.
- **Tono y rigor:** traducción fiel en la voz analítica, sobria y sin venta de Baru — **0 `!`, 0 `;`, 0 emojis** y cero clichés de IA (`in conclusion`, `undoubtedly`, `in today's world`, `it is worth noting`, `delve`, `game-changer`, `moreover`, `furthermore`).
- **Integridad de fuentes y fechas:** conserva todos los enlaces oficiales, citas atribuidas con nombre, la analogía central y la lista `Sources`. En compendios semanales de viernes aplica también `forbidden_terms` en inglés para blindar el corte temporal.
- **Imágenes reutilizadas (sin duplicar en R2 ni en `media`):** usa `existing_url` (junto con `id`, `width` y `height` de la imagen ya subida para el artículo en español) y traduce únicamente `alt` y `caption` citando el origen (`Image: <Fuente>.`).

## 7. Formato del JSON de entrada
Ver ejemplo completo en [emdash-schema.md](references/emdash-schema.md). El script acepta tanto un único objeto post como un archivo contenedor `{ "posts": [ ... ] }`.
