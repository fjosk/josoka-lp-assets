from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
BASE = sys.argv[1] if len(sys.argv) > 1 else "lp"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist"
OUT.mkdir(parents=True, exist_ok=True)
for page in ("landing", "work"):
    html = (ROOT / "templates" / f"{page}.html").read_text()
    (OUT / f"{page}.html").write_text(html.replace("__LP_BASE__", BASE.rstrip("/")))
