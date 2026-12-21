#!/usr/bin/env python3
"""Build Josoka LP static pages and the single-post template from shared components."""
from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parent
BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "lp"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist"
VERSION = (ROOT / "VERSION").read_text().strip()
OUT.mkdir(parents=True, exist_ok=True)

COMPONENTS = (
    "head", "progress", "loader", "nav", "cta", "footer", "scripts",
    "archive_rail", "archive_count", "archive_skeleton", "archive_status",
)
REQUIRED_STATIC = ("head", "progress", "loader", "nav", "footer", "scripts")
PAGES = ("landing", "work", "blog", "notes", "product", "contact", "tip")


def page_imgs(page):
    text = (ROOT / "templates" / f"{page}.html").read_text()
    return sorted(set(re.findall(r'src="([^"]+)"', text)))


def preload_script(page):
    images = json.dumps(page_imgs(page))
    return (
        "<script>window.LP_PRELOAD=" + images + ";"
        'try{if(sessionStorage.getItem("lp_preloaded")==="1")'
        'document.documentElement.classList.add("lp-preloaded")}catch(e){}</script>'
    )


PAGE_VARS = {}
for page in PAGES:
    PAGE_VARS[page] = {
        "page_css": {
            "landing": "home.css", "work": "work.css", "blog": "archive.css",
            "notes": "archive.css", "product": "product.css",
            "contact": "contact.css", "tip": "tip.css",
        }[page],
        "preload_assets": preload_script(page),
        "page_css_extra": '<link rel="stylesheet" href="__LP_BASE__/rail.css">' if page in ("blog", "notes") else "",
        "preload_work": '<link rel="preload" as="style" href="__LP_BASE__/work.css">' if page == "landing" else "",
        "page_script": {
            "landing": '<script src="__LP_BASE__/home.js" defer></script>',
            "blog": '<script src="__LP_BASE__/archive.js" defer></script>',
            "notes": '<script src="__LP_BASE__/archive.js" defer></script>',
        }.get(page, ""),
        "work_current": ' aria-current="page"' if page == "work" else "",
        "blog_current": ' aria-current="page"' if page == "blog" else "",
        "notes_current": ' aria-current="page"' if page == "notes" else "",
        "product_current": ' aria-current="page"' if page == "product" else "",
        "cta_heading": {
            "landing": 'Still reliant on <span data-accent>manual ops?</span>',
            "work": 'Still doing <span data-accent>it by hand?</span>',
        }.get(page, ""),
        "cta_label": {"landing": "Send the brief", "work": "Book a training"}.get(page, ""),
    }

SINGLE_EMPTY = ("work_current", "blog_current", "notes_current", "product_current")


def render(source, variables, required):
    html = source.read_text()
    missing = [name for name in required if "{{>" + name + "}}" not in html]
    if missing:
        raise SystemExit(
            f"{source.name}: missing shared include(s): "
            + ", ".join("{{>" + name + "}}" for name in missing)
        )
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


for page in PAGES:
    html = render(ROOT / "templates" / f"{page}.html", PAGE_VARS[page], REQUIRED_STATIC)
    (OUT / f"{page}.html").write_text(html)

single_src = ROOT / "templates" / "single.html"
if single_src.exists():
    html = render(single_src, {key: "" for key in SINGLE_EMPTY}, ("nav", "footer"))
    (OUT / "single.html").write_text(html)
