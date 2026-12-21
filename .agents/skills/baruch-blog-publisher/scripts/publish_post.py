#!/usr/bin/env python3
"""Lint (baru-writer), optimize/upload WebP images to R2, publish to EmDash D1, and verify live."""
import argparse
import hashlib
import importlib.util
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import urllib.request
from PIL import Image

ACCOUNT_ID = "632e885b1db85ea3473467ba8e23d33c"
D1_NAME = "baruch-portfolio-db"
R2_BUCKET = "baruch-portfolio-media"
AUTHOR_ID = "01MABPGSV4RGJFT8QKBX7EJTVB"
SITE_URL = "https://baruch-cerna.dev"
MEDIA_PREFIX = "/_emdash/api/media/file/"

SKILL_DIR = pathlib.Path(__file__).resolve().parent.parent
REPO_ROOT = SKILL_DIR.parent.parent.parent
MEDIR_PATH = REPO_ROOT / ".agents" / "skills" / "baru-writer" / "scripts" / "medir_estilo.py"

BANNED_PHRASES = [
    r"\bsin embargo\b",
    r"\bno obstante\b",
    r"\bpor otro lado\b",
    r"\ben definitiva\b",
    r"\bsin duda\b",
    r"\ben el mundo actual\b",
    r"\ben conclusión\b",
    r"\bcabe destacar\b",
]

BANNED_PHRASES_EN = [
    r"\bin conclusion\b",
    r"\bundoubtedly\b",
    r"\bin today['’]s world\b",
    r"\bit is worth noting\b",
    r"\bdelve\b",
    r"\bgame-changer\b",
    r"\bmoreover\b",
    r"\bfurthermore\b",
]

EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U0000FE00-\U0000FE0F"
    "\U0001F900-\U0001F9FF"
    "]+"
)

CONN_PATTERNS = [
    "para comenzar", "continuando con", "a partir de", "en primer lugar",
    "es decir", "en pocas palabras", "a grandes rasgos", "en resumen",
    "por lo tanto", "todo esto", "aunque es verdad que", "a pesar de todo",
    "a diferencia de",
]


def load_medir():
    spec = importlib.util.spec_from_file_location("medir_estilo", MEDIR_PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def sql_quote(val: str | None) -> str:
    if val is None:
        return "NULL"
    return "'" + str(val).replace("'", "''") + "'"


def strip_markup(text: str) -> str:
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\(https?://[^)]+\)", r"\1", text)
    return text


def parse_inline(text: str, key_prefix: str):
    pattern = re.compile(r"(\*\*[^*]+\*\*|\[[^\]]+\]\(https?://[^)]+\))")
    children = []
    mark_defs = []
    pos = 0
    idx = 0
    for m in pattern.finditer(text):
        if m.start() > pos:
            children.append({
                "_type": "span",
                "_key": f"{key_prefix}-s{idx}",
                "text": text[pos:m.start()],
                "marks": [],
            })
            idx += 1
        token = m.group(0)
        if token.startswith("**"):
            children.append({
                "_type": "span",
                "_key": f"{key_prefix}-s{idx}",
                "text": token[2:-2],
                "marks": ["strong"],
            })
            idx += 1
        else:
            lm = re.match(r"^\[([^\]]+)\]\((https?://[^)]+)\)$", token)
            label, href = lm.group(1), lm.group(2)
            mkey = f"{key_prefix}-l{idx}"
            mark_defs.append({"_key": mkey, "_type": "link", "href": href})
            children.append({
                "_type": "span",
                "_key": f"{key_prefix}-s{idx}",
                "text": label,
                "marks": [mkey],
            })
            idx += 1
        pos = m.end()
    if pos < len(text):
        children.append({
            "_type": "span",
            "_key": f"{key_prefix}-s{idx}",
            "text": text[pos:],
            "marks": [],
        })
    return children, mark_defs


import html as html_lib


def download_image(source_url: str, dest_path: pathlib.Path):
    clean_url = html_lib.unescape(source_url.strip())
    req = urllib.request.Request(
        clean_url,
        headers={
            "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            "accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        if r.status != 200:
            raise RuntimeError(f"Failed to download {clean_url}: HTTP {r.status}")
        data = r.read()
    if len(data) < 2048:
        raise RuntimeError(f"Downloaded file too small ({len(data)} bytes) from {clean_url}")
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    dest_path.write_bytes(data)
    return dest_path


def optimize_to_webp(src_path: pathlib.Path, out_path: pathlib.Path, max_width: int = 1400, quality: int = 86, min_width: int = 400):
    if not src_path.exists():
        raise FileNotFoundError(f"Image not found: {src_path}")
    with Image.open(src_path) as im:
        has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
        im = im.convert("RGBA" if has_alpha else "RGB")
        if im.width < min_width:
            raise RuntimeError(f"Image {src_path.name} too narrow ({im.width}px < {min_width}px)")
        if im.width > max_width:
            new_h = round(im.height * (max_width / im.width))
            im = im.resize((max_width, new_h), Image.Resampling.LANCZOS)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        im.save(out_path, format="WEBP", quality=quality, method=6)
        width, height = im.size
    data = out_path.read_bytes()
    content_hash = hashlib.sha256(data).hexdigest()
    return width, height, len(data), content_hash


def run_cmd(cmd: list[str], cwd: pathlib.Path):
    env = {**os.environ, "CLOUDFLARE_ACCOUNT_ID": ACCOUNT_ID}
    res = subprocess.run(cmd, cwd=str(cwd), env=env, text=True, capture_output=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed ({res.returncode}): {' '.join(cmd)}\nSTDOUT:\n{res.stdout}\nSTDERR:\n{res.stderr}")
    return res.stdout


def upload_r2(storage_key: str, file_path: pathlib.Path):
    run_cmd([
        "npx", "wrangler", "r2", "object", "put",
        f"{R2_BUCKET}/{storage_key}",
        "--file", str(file_path),
        "--content-type", "image/webp",
        "--remote",
    ], cwd=REPO_ROOT)


def lint_prose(plain_text: str, medir_mod, forbidden_terms: list[str] | None = None, locale: str = "es"):
    errors = []
    low = plain_text.lower()
    if locale == "en":
        words = re.findall(r"[A-Za-z0-9'’-]+", plain_text)
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", plain_text.strip()) if len(s.strip().split()) > 0]
        avg_words = round(len(words) / max(1, len(sentences)), 1)
        exclam = plain_text.count("!")
        semicolon = plain_text.count(";")
        metrics = {
            "palabras": len(words),
            "palabras_por_oracion_media": avg_words,
            "punto_y_coma": semicolon,
            "exclamaciones": exclam,
        }
        if exclam != 0:
            errors.append(f"exclamaciones={exclam} (must be 0)")
        if semicolon != 0:
            errors.append(f"punto_y_coma={semicolon} (must be 0)")
        if EMOJI_RE.search(plain_text):
            errors.append("emoji detected")
        if len(words) < 200:
            errors.append(f"palabras={len(words)} (< 200)")
        if not (14 <= avg_words <= 32):
            errors.append(f"palabras_por_oracion_media={avg_words} out of [14, 32]")
        for pat in BANNED_PHRASES_EN:
            hits = re.findall(pat, low)
            if hits:
                errors.append(f"banned phrase {pat}: {hits}")
        for term in (forbidden_terms or []):
            if term.lower() in low:
                errors.append(f"forbidden term detected: '{term}'")
        return metrics, errors

    metrics = medir_mod.medir(plain_text)
    if metrics["exclamaciones"] != 0:
        errors.append(f"exclamaciones={metrics['exclamaciones']} (must be 0)")
    if metrics["punto_y_coma"] != 0:
        errors.append(f"punto_y_coma={metrics['punto_y_coma']} (must be 0)")
    if EMOJI_RE.search(plain_text):
        errors.append("emoji detected")
    for pat in BANNED_PHRASES:
        hits = re.findall(pat, low)
        if hits:
            errors.append(f"banned phrase {pat}: {hits}")
    if not (17 <= metrics["palabras_por_oracion_media"] <= 31):
        errors.append(f"palabras_por_oracion_media={metrics['palabras_por_oracion_media']} out of [17, 31]")
    if metrics["comas_por_oracion"] < 1.0:
        errors.append(f"comas_por_oracion={metrics['comas_por_oracion']} (< 1.0)")
    if metrics["conectores_propios_por1000"] < 8:
        errors.append(f"conectores_propios_por1000={metrics['conectores_propios_por1000']} (< 8)")
    if metrics["mente_por1000"] >= 8:
        errors.append(f"mente_por1000={metrics['mente_por1000']} (>= 8)")
    words = low.split()
    for start in range(0, max(1, len(words) - 299), 50):
        chunk = " ".join(words[start:start + 300])
        for cp in CONN_PATTERNS:
            cnt = len(re.findall(r"\b" + re.escape(cp) + r"\b", chunk))
            if cnt > 2:
                errors.append(f"connector '{cp}' repeated {cnt}x in 300-word window at {start}")
    for term in (forbidden_terms or []):
        if term.lower() in low:
            errors.append(f"forbidden term detected: '{term}'")
    return metrics, errors


def build_media_record(post_id: str, prefix: str, slug: str, img_cfg: dict, tmp_dir: pathlib.Path, do_upload: bool):
    if img_cfg.get("existing_url"):
        url = img_cfg["existing_url"].strip()
        if not url.startswith(MEDIA_PREFIX):
            raise ValueError(f"existing_url must start with {MEDIA_PREFIX}: {url}")
        storage_key = url.removeprefix(MEDIA_PREFIX)
        return {
            "id": img_cfg["id"],
            "storage_key": storage_key,
            "url": url,
            "alt": img_cfg.get("alt", ""),
            "caption": img_cfg.get("caption"),
            "width": int(img_cfg["width"]),
            "height": int(img_cfg["height"]),
            "size": 0,
            "sql": None,
        }

    role = img_cfg.get("key", "header")
    storage_key = img_cfg.get("storage_key") or f"blog/{slug}/{role}.webp"
    media_id = img_cfg.get("id") or f"media-{prefix}-{role}"
    alt = img_cfg.get("alt", "")
    caption = img_cfg.get("caption")

    if img_cfg.get("source_url"):
        raw_path = tmp_dir / f"{prefix}-{role}-raw"
        print(f"  ↓ Downloading {prefix}/{role} from official source...")
        download_image(img_cfg["source_url"], raw_path)
        local_path = raw_path
    elif img_cfg.get("local_path"):
        local_path = pathlib.Path(img_cfg["local_path"])
    else:
        raise ValueError(f"Image '{prefix}/{role}' must specify 'existing_url', 'source_url', or 'local_path'")

    webp_path = tmp_dir / f"{prefix}-{role}.webp"
    width, height, size, content_hash = optimize_to_webp(local_path, webp_path)
    filename = pathlib.Path(storage_key).name
    url = f"{MEDIA_PREFIX}{storage_key}"

    if do_upload:
        print(f"  ↑ Uploading {storage_key} ({width}x{height}, {size // 1024} KiB)...")
        upload_r2(storage_key, webp_path)

    sql = (
        f"INSERT INTO media (id, filename, mime_type, size, width, height, alt, caption, storage_key, content_hash, author_id, status) VALUES ("
        f"{sql_quote(media_id)}, {sql_quote(filename)}, 'image/webp', {size}, {width}, {height}, "
        f"{sql_quote(alt)}, {sql_quote(caption)}, {sql_quote(storage_key)}, {sql_quote(content_hash)}, "
        f"{sql_quote(AUTHOR_ID)}, 'ready'"
        f") ON CONFLICT(id) DO UPDATE SET "
        f"filename=excluded.filename, mime_type=excluded.mime_type, size=excluded.size, "
        f"width=excluded.width, height=excluded.height, alt=excluded.alt, caption=excluded.caption, "
        f"storage_key=excluded.storage_key, content_hash=excluded.content_hash, status='ready';"
    )
    return {
        "id": media_id,
        "storage_key": storage_key,
        "url": url,
        "alt": alt,
        "caption": caption,
        "width": width,
        "height": height,
        "size": size,
        "sql": sql,
    }


def fetch_url(url: str):
    req = urllib.request.Request(url, headers={"user-agent": "baruch-blog-publisher/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.status, dict(r.headers.items()), r.read()


def main():
    parser = argparse.ArgumentParser(description="Publish baru-writer posts with WebP media to EmDash D1/R2.")
    parser.add_argument("input", nargs="+", help="Path(s) to post JSON spec files.")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true", help="Lint prose and optimize WebP locally without uploading.")
    mode.add_argument("--publish", action="store_true", help="Upload WebP to R2, upsert D1, and verify live.")
    parser.add_argument("--skip-verify", action="store_true", help="Skip live HTTP verification after publishing.")
    args = parser.parse_args()

    posts = []
    for p in args.input:
        raw = json.loads(pathlib.Path(p).read_text(encoding="utf-8"))
        if isinstance(raw, dict) and "posts" in raw:
            posts.extend(raw["posts"])
        elif isinstance(raw, list):
            posts.extend(raw)
        else:
            posts.append(raw)

    medir_mod = load_medir()
    sql_lines = ["-- Auto-generated by baruch-blog-publisher"]
    uploaded_urls = []
    published_posts = []
    all_ok = True

    with tempfile.TemporaryDirectory(prefix="baruch_blog_") as tmp:
        tmp_dir = pathlib.Path(tmp)
        for post in posts:
            post_id = post["id"]
            slug = post["slug"]
            prefix = post["prefix"]
            locale = post.get("locale", "es")
            translation_group = post.get("translation_group") or post_id
            title = post["title"]
            excerpt = post["excerpt"]
            published_at = post["published_at"]
            forbidden = post.get("forbidden_terms", [])

            blocks_pt = []
            plain_parts = []
            media_sqls = []
            post_img_urls = []
            inline_img_count = 0

            featured_image_json = None
            if post.get("header"):
                hm = build_media_record(post_id, prefix, slug, post["header"], tmp_dir, args.publish)
                if hm["sql"]:
                    media_sqls.append(hm["sql"])
                post_img_urls.append(hm["url"])
                uploaded_urls.append(hm["url"])
                featured_image_obj = {
                    "id": hm["id"],
                    "provider": "local",
                    "src": hm["url"],
                    "alt": hm["alt"],
                    "width": hm["width"],
                    "height": hm["height"],
                }
                if hm["caption"]:
                    featured_image_obj["caption"] = hm["caption"]
                featured_image_json = json.dumps(featured_image_obj, ensure_ascii=False)

            for i, item in enumerate(post["blocks"]):
                bkey = f"{prefix}-b{i}"
                kind, payload = item[0], item[1]
                if kind == "image":
                    inline_img_count += 1
                    im = build_media_record(post_id, prefix, slug, payload, tmp_dir, args.publish)
                    if im["sql"]:
                        media_sqls.append(im["sql"])
                    post_img_urls.append(im["url"])
                    uploaded_urls.append(im["url"])
                    img_block = {
                        "_type": "image",
                        "_key": f"{prefix}-img-{inline_img_count}",
                        "asset": {
                            "_ref": im["id"],
                            "url": im["url"],
                        },
                        "alt": im["alt"],
                        "width": im["width"],
                        "height": im["height"],
                    }
                    if im["caption"]:
                        img_block["caption"] = im["caption"]
                    blocks_pt.append(img_block)
                elif kind == "ul":
                    for j, li_text in enumerate(payload):
                        lkey = f"{bkey}-li{j}"
                        children, mark_defs = parse_inline(li_text, lkey)
                        blocks_pt.append({
                            "_type": "block",
                            "_key": lkey,
                            "style": "normal",
                            "listItem": "bullet",
                            "level": 1,
                            "markDefs": mark_defs,
                            "children": children,
                        })
                        plain_parts.append(strip_markup(li_text))
                else:
                    children, mark_defs = parse_inline(payload, bkey)
                    blocks_pt.append({
                        "_type": "block",
                        "_key": bkey,
                        "style": kind,
                        "markDefs": mark_defs,
                        "children": children,
                    })
                    if kind in ("normal", "blockquote"):
                        plain_parts.append(strip_markup(payload))

            plain_text = "\n\n".join(plain_parts)
            metrics, errors = lint_prose(plain_text, medir_mod, forbidden, locale=locale)
            print(f"\n=== [{locale}] {slug} ({published_at}) ===")
            for k, v in metrics.items():
                print(f"  {k}: {v}")
            print(f"  images: header={'yes' if featured_image_json else 'no'}, inline={inline_img_count}")
            if errors:
                all_ok = False
                print("  FAIL:", errors)
            else:
                print("  CHECK: PASS")

            sql_lines.extend(media_sqls)
            content_json = json.dumps(blocks_pt, ensure_ascii=False)
            sql_lines.append(
                f"INSERT INTO ec_posts (id, slug, status, author_id, created_at, updated_at, published_at, version, locale, translation_group, title, excerpt, featured_image, content) VALUES ("
                f"{sql_quote(post_id)}, {sql_quote(slug)}, 'published', {sql_quote(AUTHOR_ID)}, "
                f"{sql_quote(published_at)}, {sql_quote(published_at)}, {sql_quote(published_at)}, "
                f"1, {sql_quote(locale)}, {sql_quote(translation_group)}, {sql_quote(title)}, {sql_quote(excerpt)}, "
                f"{sql_quote(featured_image_json)}, {sql_quote(content_json)}"
                f") ON CONFLICT(slug, locale) DO UPDATE SET "
                f"translation_group=excluded.translation_group, title=excluded.title, excerpt=excluded.excerpt, "
                f"featured_image=excluded.featured_image, content=excluded.content, status=excluded.status, "
                f"published_at=excluded.published_at, updated_at=excluded.updated_at;"
            )
            # _emdash_fts_posts is maintained automatically by D1 triggers keyed on ec_posts.rowid.
            published_posts.append({
                "slug": slug,
                "locale": locale,
                "title": title,
                "img_urls": post_img_urls,
            })

        if not all_ok:
            print("\nABORTED: Fix style/lint errors before publishing.")
            sys.exit(1)

        if args.dry_run:
            print("\nDRY-RUN COMPLETE: All checks and WebP optimizations passed.")
            return

        sql_file = tmp_dir / "publish_posts.sql"
        sql_file.write_text("\n".join(sql_lines) + "\n", encoding="utf-8")
        print(f"\nExecuting D1 SQL ({sql_file.stat().st_size} bytes)...")
        out = run_cmd([
            "npx", "wrangler", "d1", "execute", D1_NAME,
            "--remote", "--file", str(sql_file), "--json",
        ], cwd=REPO_ROOT)
        print("D1 OK:", out.strip().splitlines()[-1] if out.strip() else "done")

    if args.skip_verify:
        return

    print("\nVerifying live site...")
    for loc, list_path in (("es", "/blog"), ("en", "/en/blog")):
        loc_posts = [p for p in published_posts if p["locale"] == loc]
        if not loc_posts:
            continue
        st, _, raw = fetch_url(f"{SITE_URL}{list_path}")
        blog_html = html_lib.unescape(raw.decode("utf-8", errors="replace"))
        assert st == 200, f"{list_path} returned {st}"
        for p in loc_posts:
            assert p["title"] in blog_html, f"Title missing on {list_path}: {p['title']}"
        print(f"  {list_path} -> {st} (all {len(loc_posts)} titles present)")

    for u in list(dict.fromkeys(uploaded_urls)):
        st, hdrs, body = fetch_url(f"{SITE_URL}{u}")
        ctype = hdrs.get("Content-Type", hdrs.get("content-type", ""))
        assert st == 200 and "image/webp" in ctype, f"Media check failed for {u}: {st} {ctype}"
        print(f"  {u} -> {st} ({ctype}, {len(body)} bytes)")

    for p in published_posts:
        prefix_path = "/blog" if p["locale"] == "es" else "/en/blog"
        url = f"{SITE_URL}{prefix_path}/{p['slug']}"
        st, _, raw = fetch_url(url)
        html = raw.decode("utf-8", errors="replace")
        assert st == 200, f"{url} returned {st}"
        assert "[object Object]" not in html, f"[object Object] leaked on {url}"
        assert '"_type"' not in html, f"Raw PortableText leaked on {url}"
        for iu in p["img_urls"]:
            assert iu in html, f"Image {iu} not rendered in HTML on {url}"
        print(f"  {url} -> {st} ({len(p['img_urls'])}/{len(p['img_urls'])} images rendered)")

    st, _, sm = fetch_url(f"{SITE_URL}/sitemap-blog.xml")
    sm_txt = sm.decode("utf-8", errors="replace")
    assert st == 200, f"/sitemap-blog.xml returned {st}"
    for p in published_posts:
        assert p["slug"] in sm_txt, f"Slug missing from sitemap-blog.xml: {p['slug']}"
    print(f"  /sitemap-blog.xml -> {st} (all slugs listed)")
    print("\nPUBLISH + VERIFY COMPLETE.")


if __name__ == "__main__":
    main()
