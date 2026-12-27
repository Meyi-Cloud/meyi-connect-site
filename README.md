# Meyi Connect site

The landing page for Meyi Connect at https://meyi.ai/. It is one static `index.html` page plus `assets/`, so any static host can serve it.

`index.html` is generated. Edit the files in `src/`, then rebuild it.

## Editing

```sh
node build.mjs           # rebuild index.html from src/
node build.mjs --check   # fail if index.html is out of date (for CI or a pre-commit hook)
```

Node 18 or newer. No packages to install.

| Path | What it holds |
|---|---|
| `src/page.html` | Page shell: `<head>`, meta tags, and the order of the sections |
| `src/sections/NN-*.html` | One file per page section, in display order (nav, hero, pricing, FAQ, footer and so on) |
| `src/content/use-cases.json` | Text and mock-screen data for the use-case tabs |
| `src/styles.css` | All styles, including the mobile breakpoints and motion |
| `src/main.js` | Use-case tabs, ROI calculator, mobile menu, demo tabs and video player, book-a-demo dialog, back-to-top button, scroll animations |
| `build.mjs` | Merges everything above into `index.html` |
| `assets/meyi-connect-product-tour.mp4` | The 1-minute product tour shown in the demo section. Replace this file to update the video, and regenerate `assets/meyi-connect-product-tour-poster.webp` from its first scene |
| `src/sections/15-book-demo.html` | The "Book a demo" dialog. It embeds the Meyi Cloud HubSpot Meetings scheduler; to use a different meeting link, change the iframe `data-src`. Any link with a `data-book` attribute opens it |

How `build.mjs` merges the files, with paths relative to `src/`:

- `<!-- @include sections/02-hero.html -->` in HTML inserts a file.
- `/* @include styles.css */` in CSS or JS inserts a file.
- `/* @json content/use-cases.json */` in JS inserts a JSON file as a value.

## Common changes

- **To add a section:** create `src/sections/NN-name.html` and add its `@include` line to `src/page.html` where it should appear.
- **To add a use-case tab:** add an entry to `src/content/use-cases.json` and a matching `<button data-tab="key">` in `src/sections/06-use-cases.html`.
- **To change pricing:** edit `src/sections/10-pricing.html` and the plan prices in the FAQ (`src/sections/11-faq.html`) and ROI hint (`src/sections/07-roi-calculator.html`). Plan limits follow the defaults in the Meyi Connect product, in `backend/src/services/plans/plans.catalog.mjs`.

## Checks before publishing

- Run `node build.mjs --check`.
- Check the page at a phone width (390px) and a desktop width.
