# penny

Penny — a household grocery assistant. Landing page.

This repository hosts the public Penny landing page on GitHub Pages at
**https://penny.whiskey.works/**. The page is a single self-contained
`index.html` (inline CSS, data-URI favicon, no scripts, no external resources)
describing Penny as a household grocery assistant in alpha, with limited access.

## Local verification

```sh
npm ci
npx playwright install chromium
npm test
```

The Playwright suite serves `index.html` locally and checks the durable
content contract: Penny as a household grocery assistant in alpha with limited
access, comparison across the configured and available Ingles, Kroger, and
Walmart sources, package-size-dependent unit pricing, same-unit buyable
best-value notes, compact text result cards without product images, the
approved single mailto anchor, zero external document requests, automated
color-contrast, keyboard-visible focus, and layout at 390×844 and 1280×900
(no horizontal overflow or clipped content).

## Live verification

The same suite can run against the published site:

```sh
BASE_URL=https://penny.whiskey.works/ npm test
```

## GitHub Pages

Served from `main` at the repository root, with the custom domain
`penny.whiskey.works` declared in `CNAME` and HTTPS enforcement enabled.
