from pathlib import Path
import sys
import re
import json

ROOT = Path(__file__).resolve().parent
BASE = sys.argv[1] if len(sys.argv) > 1 else "lp"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist"
OUT.mkdir(parents=True, exist_ok=True)
COMPONENTS = ("head", "progress", "loader", "nav", "cta", "footer", "scripts")
def page_imgs(page):
    return sorted(set(re.findall(r'src="([^"]+)"', (ROOT / "templates" / f"{page}.html").read_text())))
PAGE_STATIC = {page: page_imgs(page) for page in ("landing", "work", "blog", "notes", "product")}
REQUIRED_INCLUDES = ("head", "progress", "loader", "nav", "footer", "scripts")
PAGE_VARS = {
    "landing": {
        "page_css": "home.css",
        "preload_assets": '<script>window.LP_PRELOAD=' + json.dumps(PAGE_STATIC["landing"]) + ';try{if(sessionStorage.getItem("lp_preloaded")==="1")document.documentElement.classList.add("lp-preloaded")}catch(e){}</script>',
        "preload_work": '<link rel="preload" as="style" href="__LP_BASE__/work.css">',
        "page_script": '<script src="__LP_BASE__/home.js" defer></script>',
        "work_current": "",
        "blog_current": "",
        "notes_current": "",
        "product_current": "",
        "cta_heading": 'Still reliant on <span data-accent>manual ops?</span>',
        "cta_label": "Send the brief",
    },
    "work": {
        "page_css": "work.css",
        "preload_assets": '<script>window.LP_PRELOAD=' + json.dumps(PAGE_STATIC["work"]) + ';try{if(sessionStorage.getItem("lp_preloaded")==="1")document.documentElement.classList.add("lp-preloaded")}catch(e){}</script>',
        "preload_work": "",
        "page_script": "",
        "work_current": ' aria-current="page"',
        "blog_current": "",
        "notes_current": "",
        "product_current": "",
        "cta_heading": 'Still doing <span data-accent>it by hand?</span>',
        "cta_label": "Book a training",
    },
    "blog": {
        "page_css": "archive.css",
        "preload_assets": '<script>window.LP_PRELOAD=' + json.dumps(PAGE_STATIC["blog"]) + ';try{if(sessionStorage.getItem("lp_preloaded")==="1")document.documentElement.classList.add("lp-preloaded")}catch(e){}</script>',
        "preload_work": "",
        "page_script": '<script src="__LP_BASE__/archive.js" defer></script>',
        "work_current": "",
        "blog_current": ' aria-current="page"',
        "notes_current": "",
        "product_current": "",
        "cta_heading": 'Still reliant on <span data-accent>manual ops?</span>',
        "cta_label": "Send the brief",
    },
    "notes": {
        "page_css": "archive.css",
        "preload_assets": '<script>window.LP_PRELOAD=' + json.dumps(PAGE_STATIC["notes"]) + ';try{if(sessionStorage.getItem("lp_preloaded")==="1")document.documentElement.classList.add("lp-preloaded")}catch(e){}</script>',
        "preload_work": "",
        "page_script": '<script src="__LP_BASE__/archive.js" defer></script>',
        "work_current": "",
        "blog_current": "",
        "notes_current": ' aria-current="page"',
        "product_current": "",
        "cta_heading": 'Still reliant on <span data-accent>manual ops?</span>',
        "cta_label": "Send the brief",
    },
    "product": {
        "page_css": "product.css",
        "preload_assets": '<script>window.LP_PRELOAD=' + json.dumps(PAGE_STATIC["product"]) + ';try{if(sessionStorage.getItem("lp_preloaded")==="1")document.documentElement.classList.add("lp-preloaded")}catch(e){}</script>',
        "preload_work": "",
        "page_script": "",
        "work_current": "",
        "blog_current": "",
        "notes_current": "",
        "product_current": ' aria-current="page"',
        "cta_heading": "",
        "cta_label": "",
    },
}
for page in ("landing", "work", "blog", "notes", "product"):
    html = (ROOT / "templates" / f"{page}.html").read_text()
    missing = [n for n in REQUIRED_INCLUDES if "{{>" + n + "}}" not in html]
    if missing:
        raise SystemExit(f"{page}: missing shared include(s): {', '.join('{{>' + n + '}}' for n in missing)}")
    if 'id="lp-loader"' in html:
        raise SystemExit(f"{page}: inline loader markup; use {{{{>loader}}}} instead")
    for name in COMPONENTS:
        html = html.replace("{{>" + name + "}}", (ROOT / "components" / f"{name}.html").read_text())
    for key, value in PAGE_VARS[page].items():
        html = html.replace("{{" + key + "}}", value)
    html = html.replace("__LP_BASE__", BASE.rstrip("/"))
    if "{{" in html:
        raise SystemExit(f"unresolved placeholder in {page}")
    (OUT / f"{page}.html").write_text(html)
