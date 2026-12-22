#!/usr/bin/env python3
"""Deploy built LP pages and the single-post template to the WordPress playground."""
from pathlib import Path
import sys
from curl_cffi import requests as creq

ROOT = Path(__file__).resolve().parent
DIST = Path("/home/joe/.hermes/cache/scratch/josoka_lp")
BACKUPS = DIST
DATA_PAGES = ROOT.parent / "data" / "pages"
ENV_FILE = Path("/home/joe/.env")
PAGES = {
    "landing": {"id": 69, "template": None, "publish": False},
    "work": {"id": 75, "template": None, "publish": False},
    "blog": {"id": 74, "template": "page-no-title", "publish": False},
    "notes": {"id": 267, "template": "page-no-title", "publish": False},
    "product": {"id": 3773, "template": "page-no-title", "publish": True},
    "contact": {"id": 19, "template": "page-no-title", "publish": True},
    "tip": {"id": 72, "template": "page-no-title", "publish": True},
    "about": {"id": 18, "template": "page-no-title", "publish": True},
    "privacy-policy": {"id": 73, "template": "page-no-title", "publish": True},
    "id": {"id": 3960, "template": "page-no-title", "publish": True},
    "id-work": {"id": 3961, "template": "page-no-title", "publish": True},
    "id-blog": {"id": 3962, "template": "page-no-title", "publish": True},
    "id-notes": {"id": 3963, "template": "page-no-title", "publish": True},
    "id-product": {"id": 3964, "template": "page-no-title", "publish": True},
    "id-contact": {"id": 3965, "template": "page-no-title", "publish": True},
    "id-tip": {"id": 3966, "template": "page-no-title", "publish": True},
    "id-about": {"id": 4343, "template": "page-no-title", "publish": True},
    "id-privacy-policy": {"id": 4344, "template": "page-no-title", "publish": True},
}
SINGLE_PATH = "/templates/twentytwentyfive/single"


def load_env():
    values = {}
    for line in ENV_FILE.read_text().splitlines():
        if line.strip() and not line.strip().startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def api_session(values):
    base = values["JJW_WP_URL"].rstrip("/")
    session = creq.Session(impersonate="chrome")
    session.auth = (values["JJW_WP_USER"], values["JJW_WP_APP_PASSWORD"])
    return base, session


def deploy_page(session, api, slug, cfg):
    pid = cfg["id"]
    before = session.get(f"{api}/pages/{pid}", params={"context": "edit"}, timeout=60).json()
    (BACKUPS / f"{slug}-backup.html").write_text(before["content"]["raw"])
    html = (DIST / f"{slug}.html").read_text()
    content = "<!-- wp:html -->\n" + html + "\n<!-- /wp:html -->"
    payload = {"content": content}
    if cfg["template"]:
        payload["template"] = cfg["template"]
    if cfg["publish"]:
        payload["status"] = "publish"
    response = session.post(f"{api}/pages/{pid}", json=payload, timeout=120)
    response.raise_for_status()
    after = session.get(f"{api}/pages/{pid}", params={"context": "edit"}, timeout=60).json()
    same = after["content"]["raw"] == content
    if not same:
        raise SystemExit(f"{slug}: readback mismatch")
    DATA_PAGES.mkdir(parents=True, exist_ok=True)
    (DATA_PAGES / f"{slug}.html").write_text(content)
    print(f"{slug}: page {pid} updated, readback ok, template={after.get('template')}, len={len(content)}")


def deploy_single(session, api):
    before = session.get(api + SINGLE_PATH, params={"context": "edit"}, timeout=60).json()
    (BACKUPS / "single-template-backup.html").write_text(before["content"]["raw"])
    html = (DIST / "single.html").read_text()
    response = session.post(api + SINGLE_PATH, json={"content": html}, timeout=120)
    response.raise_for_status()
    after = session.get(api + SINGLE_PATH, params={"context": "edit"}, timeout=60).json()
    if after["content"]["raw"] != html:
        raise SystemExit("single: readback mismatch")
    print(f"single: template updated, readback ok, len={len(html)}")


def main():
    targets = sys.argv[1:] or ["all"]
    if "all" in targets:
        targets = list(PAGES) + ["single"]
    values = load_env()
    base, session = api_session(values)
    api = base + "/wp-json/wp/v2"
    for target in targets:
        if target == "single":
            deploy_single(session, api)
        elif target in PAGES:
            deploy_page(session, api, target, PAGES[target])
        else:
            raise SystemExit(f"unknown target: {target}")


if __name__ == "__main__":
    main()
