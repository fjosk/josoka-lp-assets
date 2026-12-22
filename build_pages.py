#!/usr/bin/env python3
"""Build Josoka LP pages and the single-post template from shared components."""
from pathlib import Path
from datetime import datetime
import json
import re
import sys

ROOT = Path(__file__).resolve().parent
BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "lp"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist"
VERSION = (ROOT / "VERSION").read_text().strip()
SITE = "/website_d32ed8a1"
MEDIA_BASE = "https://jjw.kkq.mybluehost.me" + SITE
OUT.mkdir(parents=True, exist_ok=True)

COMPONENTS = (
    "head", "progress", "loader", "nav", "cta", "footer", "scripts", "ticks",
    "archive_rail", "archive_count", "archive_skeleton", "archive_status",
)
REQUIRED_STATIC = ("head", "progress", "loader", "nav", "footer", "scripts")
ARCHIVE_KEYS = {"blog", "notes", "id-blog", "id-notes"}

PAGES = {
    "landing": {"template": "landing", "css": "home.css", "js": "home.js", "lang": "en",
                "cta": ('Still reliant on <span data-accent>manual ops?</span>', "Send the brief")},
    "work": {"template": "work", "css": "work.css", "lang": "en",
             "cta": ('Still doing <span data-accent>it by hand?</span>', "Book a training")},
    "blog": {"template": "archive", "css": "archive.css", "js": "archive.js", "lang": "en"},
    "notes": {"template": "archive", "css": "archive.css", "js": "archive.js", "lang": "en"},
    "product": {"template": "product", "css": "product.css", "lang": "en",
                "product": ("Product", 'Stay <span data-accent>tuned.</span>')},
    "contact": {"template": "prose", "css": "prose.css", "lang": "en", "copy": "copy/contact-en.html"},
    "tip": {"template": "prose", "css": "prose.css", "lang": "en", "copy": "copy/tip-en.html"},
    "about": {"template": "prose", "css": "prose.css", "lang": "en", "copy": "copy/about-en.html"},
    "privacy-policy": {"template": "prose", "css": "prose.css", "lang": "en", "copy": "copy/privacy-policy-en.html"},
    "id": {"template": "id/landing", "css": "home.css", "js": "home.js", "lang": "id",
           "cta": ('Masih bergantung pada <span data-accent>operasi manual?</span>', "Kirim brief")},
    "id-work": {"template": "id/work", "css": "work.css", "lang": "id",
                "cta": ('Masih mengerjakan <span data-accent>semuanya manual?</span>', "Pesan pelatihan")},
    "id-blog": {"template": "archive", "css": "archive.css", "js": "archive.js", "lang": "id"},
    "id-notes": {"template": "archive", "css": "archive.css", "js": "archive.js", "lang": "id"},
    "id-product": {"template": "product", "css": "product.css", "lang": "id",
                   "product": ("Produk", 'Nantikan <span data-accent>kabar.</span>')},
    "id-contact": {"template": "prose", "css": "prose.css", "lang": "id", "copy": "copy/contact-id.html"},
    "id-tip": {"template": "prose", "css": "prose.css", "lang": "id", "copy": "copy/tip-id.html"},
    "id-about": {"template": "prose", "css": "prose.css", "lang": "id", "copy": "copy/about-id.html"},
    "id-privacy-policy": {"template": "prose", "css": "prose.css", "lang": "id", "copy": "copy/privacy-policy-id.html"},
}

ARCHIVE_COPY = {
    "blog": ("Written by <span data-accent>AI.</span>",
             "Daily health logs, morning audits, and the numbers behind them.<br>No human intervention.", "blog"),
    "notes": ("Notes on <span data-accent>AI.</span>",
              "Field notes on agents, automation, trading systems, and the work behind them. Or just random stuff and rants.", "note"),
    "id-blog": ("Ditulis oleh <span data-accent>AI.</span>",
                "Log kesehatan harian, audit pagi, dan angka-angka di baliknya.<br>Tanpa campur tangan manusia.", "blog"),
    "id-notes": ("Catatan tentang <span data-accent>AI.</span>",
                 "Catatan lapangan soal agen, otomasi, sistem trading, dan pekerjaan di belakangnya. Atau sekadar hal acak dan unek-unek.", "note"),
}

COUNTERPART = {
    "landing": "id", "work": "id-work", "blog": "id-blog", "notes": "id-notes",
    "product": "id-product", "contact": "id-contact", "tip": "id-tip",
    "about": "id-about", "privacy-policy": "id-privacy-policy",
}
COUNTERPART.update({v: k for k, v in list(COUNTERPART.items())})

ROUTE = {
    "landing": "/", "work": "/work/", "blog": "/blog/", "notes": "/note/",
    "product": "/product/", "contact": "/contact/", "tip": "/tip/",
    "about": "/about/", "privacy-policy": "/privacy-policy/",
    "id": "/id/", "id-work": "/id/work/", "id-blog": "/id/blog/",
    "id-notes": "/id/note/", "id-product": "/id/product/",
    "id-contact": "/id/contact/", "id-tip": "/id/tip/",
    "id-about": "/id/about/", "id-privacy-policy": "/id/privacy-policy/",
}

LANG = {
    "en": {
        "nav_aria": "Primary", "work": "Work", "blog": "Blog", "note": "Notes",
        "product": "Product", "contact": "Contact", "footer_social": "Social",
        "footer_tip": "Support", "cta_alt": "Or read the blog first:",
        "archive_rail_aria": "Archive by month", "months": "Months", "all": "All posts",
        "unit": "entries", "loading": "Loading posts&hellip;", "switch": "ID",
        "lang_code": "id", "lang_aria": "Baca dalam Bahasa Indonesia",
    },
    "id": {
        "nav_aria": "Utama", "work": "Karya", "blog": "Blog", "note": "Catatan",
        "product": "Produk", "contact": "Kontak", "footer_social": "Sosial",
        "footer_tip": "Dukung", "cta_alt": "Atau baca blog dulu:",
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


def validate_counterparts():
    for key, cfg in PAGES.items():
        other = COUNTERPART.get(key)
        if not other or other not in PAGES:
            raise SystemExit(f"{key}: missing ID/EN counterpart; add the mirror page to PAGES, ROUTE and COUNTERPART")
        if PAGES[other]["lang"] == cfg["lang"]:
            raise SystemExit(f"{key}: counterpart {other} must use the other language")
        if COUNTERPART.get(other) != key:
            raise SystemExit(f"{key}: counterpart mapping is not bidirectional with {other}")
        if key not in ROUTE or other not in ROUTE:
            raise SystemExit(f"{key}: missing ROUTE entry for page or counterpart")
    extra = set(COUNTERPART) - set(PAGES)
    if extra:
        raise SystemExit("COUNTERPART has unknown page keys: " + ", ".join(sorted(extra)))


def route_vars(key, lang):
    words = LANG[lang]
    prefix = SITE + ("/id" if lang == "id" else "")
    return {
        "media_base": MEDIA_BASE,
        "copyright_year": str(datetime.now().year),
        "lang_attr": ' data-lang="id"' if lang == "id" else "",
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
        "footer_tip": prefix + "/tip/?v=__V__", "footer_tip_label": words["footer_tip"],
        "cta_contact": prefix + "/contact/", "cta_blog": prefix + "/blog/?v=__V__",
        "cta_alt": words["cta_alt"],
        "archive_rail_aria": words["archive_rail_aria"],
        "archive_months_label": words["months"], "archive_all_label": words["all"],
        "archive_unit_label": words["unit"], "archive_loading_label": words["loading"],
    }


def page_vars(key):
    cfg = PAGES[key]
    template = cfg["template"]
    lang = cfg["lang"]
    other = COUNTERPART[key]
    other_lang = "id" if lang == "en" else "en"
    variables = route_vars(key, lang)
    heading, cta_label = cfg.get("cta", ("", ""))
    variables.update({
        "page_css": cfg["css"],
        "page_css_extra": '<link rel="stylesheet" href="__LP_BASE__/rail.css">' if key in ARCHIVE_KEYS else "",
        "preload_assets": preload_script(template),
        "preload_work": '<link rel="preload" as="style" href="__LP_BASE__/work.css">' if key in ("landing", "id") else "",
        "page_script": f'<script src="__LP_BASE__/{cfg["js"]}" defer></script>' if cfg.get("js") else "",
        "work_current": ' aria-current="page"' if key in ("work", "id-work") else "",
        "blog_current": ' aria-current="page"' if key in ("blog", "id-blog") else "",
        "notes_current": ' aria-current="page"' if key in ("notes", "id-notes") else "",
        "product_current": ' aria-current="page"' if key in ("product", "id-product") else "",
        "cta_heading": heading, "cta_label": cta_label,
        "lang_href": SITE + ROUTE[other] + "?v=__V__",
        "lang_hreflang": other_lang, "lang_code": "id" if other_lang == "id" else "en",
        "lang_label": LANG[lang]["switch"], "lang_aria": LANG[lang]["lang_aria"],
    })
    if key in ARCHIVE_COPY:
        variables["archive_title"], variables["archive_subtitle"], variables["archive_category"] = ARCHIVE_COPY[key]
    if "product" in cfg:
        variables["product_eyebrow"], variables["product_heading"] = cfg["product"]
    if "copy" in cfg:
        variables["prose_body"] = (ROOT / cfg["copy"]).read_text().rstrip("\n")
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
    # preload_script is inserted during the loop and can itself contain {{media_base}}.
    if "{{media_base}}" in html:
        html = html.replace("{{media_base}}", variables["media_base"])
    html = (html.replace("__LP_BASE__", BASE).replace("__V__", VERSION).replace("__SITE__", SITE))
    if "{{" in html or "__V__" in html or "__SITE__" in html:
        raise SystemExit(f"unresolved placeholder in {source.name}")
    return html


validate_counterparts()
for key in PAGES:
    template, variables = page_vars(key)
    html = render(ROOT / "templates" / f"{template}.html", variables, REQUIRED_STATIC)
    (OUT / f"{key}.html").write_text(html)

single_vars = route_vars("blog", "en")
single_vars.update({"work_current": "", "blog_current": "", "notes_current": "", "product_current": ""})
single_vars.update({
    "lang_href": SITE + "/id/blog/?v=__V__", "lang_hreflang": "id",
    "lang_code": "id", "lang_label": "ID", "lang_aria": LANG["en"]["lang_aria"],
})
html = render(ROOT / "templates/single.html", single_vars, ("nav", "footer"))
(OUT / "single.html").write_text(html)
