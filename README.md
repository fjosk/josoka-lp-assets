# Josoka LP assets

Shared, per-page assets for the Josoka playground static pages (landing, Work).

- `core.css` / `core.js`: shared tokens, base, nav, buttons, footer, progress bar, section rail, reveal observer, CTA visibility, and the shared loader (preload jobs, progress, wave handoff, `LP.onLoaderDone`).
- `home.css` / `home.js`: landing-page-only layout, proof chart, parallax, cascade, live blog stats (WP REST). No loader code.
- `work.css`: Work-page-only layout.
- `anim-idle.webp`, `anim-wave.webp`: Bara frames copied from josoka.com.
- `josoka-mascot.png`, `josoka-favicon.png`: flame silhouette copied from josoka.com.

Shared HTML fragments live in `components/`: head, progress, loader, nav, cta, footer, scripts. `templates/*.html` reference them as `{{>name}}`; `build_pages.py` expands includes and per-page values (`page_css`, `page_script`, `work_current`, `cta_heading`, `cta_label`) before deploy. The final CTA is a shared core component: `<section class="lp-section lp-cta" id="contact"><div class="lp-wrap lp-cta__inner">` with `.lp-cta__h`, `.lp-actions`, `.lp-cta__alt`. Section rail items stay page-specific because they point to each page own sections. Build: `python build_pages.py <asset-base-url> <outdir>`.

## Rule for every new static page

1. **All pages reference all shared modules, not standalone copies.** Every template must include every shared component: `{{>head}}`, `{{>progress}}`, `{{>loader}}`, `{{>nav}}`, `{{>cta}}`, `{{>footer}}`, `{{>scripts}}`. Page templates hold only page-specific content and section rail; never duplicate header, nav, loader, CTA, footer, scripts, or their CSS/JS into a page file. Editing `components/*`, `core.css`, or `core.js` updates every static page. The build fails if any required include is missing or inline loader markup is present.
2. **Direct URL must work.** Loader is fixed and self-contained because a visitor can open `/portfolio/` or any static page directly without passing through landing. It preloads images from every template (auto-generated `window.LP_PRELOAD` in `head`), `anim-wave.webp`, fonts, and any preloaded stylesheet before closing. Never hardcode page image lists; register the new page in `build_pages.py` (`PAGE_VARS`) so it gets the same manifest.
3. **Animation parity desktop/mobile.** Same reveal type, duration, delay, and transforms at every breakpoint. Do not disable `transform` or replace slides with fades in mobile media queries. For horizontal slides use `overflow-x:clip` on the sliding container instead. Responsive layout changes (stacked grids, rotated connectors) are allowed; suppress only under `prefers-reduced-motion`.
4. **Brand assets stay taken from josoka.com.** Use `josoka-mascot.png`, `josoka-favicon.png`, `anim-idle.webp`, `anim-wave.webp`; do not redraw Bara or the flame silhouette.
5. **Page module only.** Each page loads core plus its own css/js pair (`page_css`, `page_script`); never add a site-wide page bundle. Shared behavior belongs in core/components.
6. **Ship gate.** Run sloplint on the built page (`0 FAIL, 0 REFLEX, 0 WARN`), verify the page on desktop and mobile, and test direct URL entry with a cache buster.
