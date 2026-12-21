from pathlib import Path
import sys
import re
import json

ROOT = Path(__file__).resolve().parent
BASE = sys.argv[1] if len(sys.argv) > 1 else "lp"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist"
OUT.mkdir(parents=True, exist_ok=True)
COMPONENTS = ("head", "progress", "loader", "nav", "cta", "footer", "scripts")
STATIC_IMGS = sorted(set(re.findall(r'src="([^"]+)"', (ROOT / "templates" / "landing.html").read_text()) + re.findall(r'src="([^"]+)"', (ROOT / "templates" / "work.html").read_text())))
PAGE_VARS = {
    "landing": {
        "page_css": "home.css",
        "preload_assets": '<script>window.LP_PRELOAD=' + json.dumps(STATIC_IMGS) + ';</script>',
        "preload_work": '<link rel="preload" as="style" href="__LP_BASE__/work.css">',
        "page_script": '<script src="__LP_BASE__/home.js" defer></script>',
        "work_current": "",
        "cta_heading": 'Still reliant on <span data-accent>manual ops?</span>',
        "cta_label": "Send the brief",
    },
    "work": {
        "page_css": "work.css",
        "preload_assets": '<script>window.LP_PRELOAD=' + json.dumps(STATIC_IMGS) + ';</script>',
        "preload_work": "",
        "page_script": "",
        "work_current": ' aria-current="page"',
        "cta_heading": 'Still doing it <span data-accent>by hand?</span>',
        "cta_label": "Book a training",
    },
}
for page in ("landing", "work"):
    html = (ROOT / "templates" / f"{page}.html").read_text()
    for name in COMPONENTS:
        html = html.replace("{{>" + name + "}}", (ROOT / "components" / f"{name}.html").read_text())
    for key, value in PAGE_VARS[page].items():
        html = html.replace("{{" + key + "}}", value)
    html = html.replace("__LP_BASE__", BASE.rstrip("/"))
    if "{{" in html:
        raise SystemExit(f"unresolved placeholder in {page}")
    (OUT / f"{page}.html").write_text(html)
