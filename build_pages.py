#!/usr/bin/env python3
"""Build Josoka LP pages and the single-post template from shared components."""
from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parent
BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "lp"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist"
VERSION = (ROOT / "VERSION").read_text().strip()
SITE = "/website_d32ed8a1"
OUT.mkdir(parents=True, exist_ok=True)

COMPONENTS = (
    "head", "progress", "loader", "nav", "cta", "footer", "scripts",
    "archive_rail", "archive_count", "archive_skeleton", "archive_status",
)
REQUIRED_STATIC = ("head", "progress", "loader", "nav", "footer", "scripts")
ARCHIVE = ("blog", "notes")

# key: (template, page css, page script, lang, cta heading, cta label)
PAGE_META = {
    "landing": ("landing", "home.css", "home.js", "en", 'Still reliant on <span data-accent>manual ops?</span>', "Send the brief"),
    "work": ("work", "work.css", "", "en", 'Still doing <span data-accent>it by hand?</span>', "Book a training"),
    "blog": ("blog", "archive.css", "archive.js", "en", "", ""),
    "notes": ("notes", "archive.css", "archive.js", "en", "", ""),
    "product": ("product", "product.css", "", "en", "", ""),
    "contact": ("contact", "contact.css", "", "en", "", ""),
    "tip": ("tip", "tip.css", "", "en", "", ""),
    "id": ("id/landing", "home.css", "home.js", "id", 'Masih bergantung pada <span data-accent>operasi manual?</span>', "Kirim brief"),
    "id-work": ("id/work", "work.css", "", "id", 'Masih mengerjakan <span data-accent>semuanya manual?</span>', "Pesan pelatihan"),
    "id-blog": ("id/blog", "archive.css", "archive.js", "id", "", ""),
    "id-notes": ("id/notes", "archive.css", "archive.js", "id", "", ""),
    "id-product": ("id/product", "product.css", "", "id", "", ""),
    "id-contact": ("id/contact", "contact.css", "", "id", "", ""),
    "id-tip": ("id/tip", "tip.css", "", "id", "", ""),
}
COUNTERPART = {
    "landing": "id", "work": "id-work", "blog": "id-blog", "notes": "id-notes",
    "product": "id-product", "contact": "id-contact", "tip": "id-tip",
}
COUNTERPART.update({v: k for k, v in list(COUNTERPART.items())})
ROUTE = {
    "landing": "/", "work": "/work/", "blog": "/blog/", "notes": "/note/",
    "product": "/product/", "contact": "/contact/", "tip": "/tip/",
    "id": "/id/", "id-work": "/id/work/", "id-blog": "/id/blog/",
    "id-notes": "/id/note/", "id-product": "/id/product/",
    "id-contact": "/id/contact/", "id-tip": "/id/tip/",
}
LANG = {
    "en": {
        "nav_aria": "Primary", "work": "Work", "blog": "Blog", "note": "Notes",
        "product": "Product", "contact": "Contact", "footer_social": "Social",
        "footer_blog": "Blog", "footer_tip": "Support", "cta_alt": "Or read the blog first:",
        "archive_rail_aria": "Archive by month", "months": "Months", "all": "All posts",
        "unit": "entries", "loading": "Loading posts&hellip;", "switch": "ID",
        "lang_code": "id", "lang_aria": "Baca dalam Bahasa Indonesia",
    },
    "id": {
        "nav_aria": "Utama", "work": "Karya", "blog": "Blog", "note": "Catatan",
        "product": "Produk", "contact": "Kontak", "footer_social": "Sosial",
        "footer_blog": "Blog", "footer_tip": "Dukung", "cta_alt": "Atau baca blog dulu:",
        "archive_rail_aria": "Arsip per bulan", "months": "Bulan", "all": "Semua post",
        "unit": "entri", "loading": "Memuat tulisan&hellip;", "switch": "EN",
        "lang_code": "en", "lang_aria": "Read in English",
    },
}


def page_imgs(template):
    text = (ROOT / "templates" / f"{template}.html").read_text()
    return sorted(set(re.findall(r'src="([^"]+)"', text)))


def preload_script(template):
    images = json.dumps(page_imgs(template))
    return (
        "<script>window.LP_PRELOAD=" + images + ";"
        'try{if(sessionStorage.getItem("lp_preloaded")==="1")'
        'document.documentElement.classList.add("lp-preloaded")}catch(e){}</script>'
    )


def route_vars(key, lang):
    words = LANG[lang]
    prefix = SITE + ("/id" if lang == "id" else "")
    suffix = ROUTE[key].replace("/id", "", 1) if lang == "id" else ROUTE[key]
    if key in ("landing", "id"):
        suffix = "/"
    return {
        "nav_home": prefix + "/?v=__V__",
        "nav_work": prefix + "/work/",
        "nav_blog": prefix + "/blog/?v=__V__",
        "nav_note": prefix + "/note/?v=__V__",
        "nav_product": prefix + "/product/",
        "nav_contact": prefix + "/contact/",
        "nav_aria": words["nav_aria"],
        "nav_work_label": words["work"], "nav_blog_label": words["blog"],
        "nav_note_label": words["note"], "nav_product_label": words["product"],
        "nav_contact_label": words["contact"],
        "footer_social_label": words["footer_social"],
        "footer_blog": prefix + "/blog/?v=__V__", "footer_blog_label": words["footer_blog"],
        "footer_tip": prefix + "/tip/?v=__V__", "footer_tip_label": words["footer_tip"],
        "cta_contact": prefix + "/contact/", "cta_blog": prefix + "/blog/?v=__V__",
        "cta_alt": words["cta_alt"],
        "archive_rail_aria": words["archive_rail_aria"],
        "archive_months_label": words["months"], "archive_all_label": words["all"],
        "archive_unit_label": words["unit"], "archive_loading_label": words["loading"],
    }


def page_vars(key):
    template, css, script, lang, heading, cta_label = PAGE_META[key]
    words = LANG[lang]
    other = COUNTERPART[key]
    other_lang = "id" if lang == "en" else "en"
    variables = route_vars(key, lang)
    variables.update({
        "page_css": css,
        "page_css_extra": '<link rel="stylesheet" href="__LP_BASE__/rail.css">' if key in ARCHIVE or key in ("id-blog", "id-notes") else "",
        "preload_assets": preload_script(template),
        "preload_work": '<link rel="preload" as="style" href="__LP_BASE__/work.css">' if key in ("landing", "id") else "",
        "page_script": f'<script src="__LP_BASE__/{script}" defer></script>' if script else "",
        "work_current": ' aria-current="page"' if key in ("work", "id-work") else "",
        "blog_current": ' aria-current="page"' if key in ("blog", "id-blog") else "",
        "notes_current": ' aria-current="page"' if key in ("notes", "id-notes") else "",
        "product_current": ' aria-current="page"' if key in ("product", "id-product") else "",
        "cta_heading": heading, "cta_label": cta_label,
        "lang_href": SITE + ROUTE[other] + "?v=__V__",
        "lang_hreflang": other_lang, "lang_code": "id" if other_lang == "id" else "en",
        "lang_label": words["switch"], "lang_aria": LANG[other_lang]["lang_aria"],
    })
    return template, variables


def render(source, variables, required):
    html = source.read_text()
    missing = [name for name in required if "{{>" + name + "}}" not in html]
    if missing:
        raise SystemExit(f"{source.name}: missing shared include(s): " + ", ".join("{{>" + name + "}}" for name in missing))
    if 'id="lp-loader"' in html:
        raise SystemExit(f"{source.name}: inline loader markup; use {{{{>loader}}}} instead")
    for name in COMPONENTS:
        html = html.replace("{{>" + name + "}}", (ROOT / "components" / f"{name}.html").read_text())
    for key, value in variables.items():
        html = html.replace("{{" + key + "}}", value)
    html = html.replace("__LP_BASE__", BASE).replace("__V__", VERSION)
    if "{{" in html or "__V__" in html:
        raise SystemExit(f"unresolved placeholder in {source.name}")
    return html


for key in PAGE_META:
    template, variables = page_vars(key)
    html = render(ROOT / "templates" / f"{template}.html", variables, REQUIRED_STATIC)
    (OUT / f"{key}.html").write_text(html)

single_vars = route_vars("blog", "en")
single_vars.update({"work_current": "", "blog_current": "", "notes_current": "", "product_current": ""})
single_vars.update({"lang_href": SITE + "/id/blog/?v=__V__", "lang_hreflang": "id", "lang_code": "id", "lang_label": "ID", "lang_aria": LANG["id"]["lang_aria"]})
html = render(ROOT / "templates/single.html", single_vars, ("nav", "footer"))
(OUT / "single.html").write_text(html)
