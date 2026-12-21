# Josoka LP assets

Shared, per-page assets for the Josoka playground landing and Work pages.

- core.css / core.js: shared tokens, base, nav, buttons, footer, progress bar, section rail, reveal observer, CTA visibility.
- home.css / home.js: landing-page-only layout, proof chart, loader, parallax, cascade, live blog stats (WP REST).
- work.css: Work-page-only layout.

Shared HTML fragments live in `components/`: head, progress, nav, cta, footer, scripts. `templates/*.html` reference them as `{{>name}}`; `build_pages.py` expands includes and per-page values (page_css, page_script, work_current, cta_heading, cta_label) before deploy. The final CTA is a shared core component: `<section class="lp-section lp-cta" id="contact"><div class="lp-wrap lp-cta__inner">` with `.lp-cta__h`, `.lp-actions`, `.lp-cta__alt`. Section rail items stay page-specific because they point to each page own sections. Build: `python build_pages.py <asset-base-url> <outdir>`.

Each page loads only core plus its own page module. New pages should follow the same pattern: a page-specific css/js pair that references core, never a site-wide bundle. Fonts are loaded once per page via Google Fonts with display=swap; all scripts are deferred.
