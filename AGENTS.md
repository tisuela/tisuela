## Conventions

- use `pnpm`
- use modern typescript (esm, no commonjs)
- no semicolons
- oxfmt for formatting (`pnpm fix:format`)
- oxlint for linting (`pnpm fix:lint`)
- `pnpm test` runs format check, lint and typecheck; run it before committing (a pre-commit hook also runs oxfmt and oxlint on staged files)

## What this is

tisuela.com, a personal site built on a fork of nextjs-notion-starter-kit. Notion is the CMS: the owner writes and edits pages in Notion, often from a phone, and the site renders them with react-notion-x. Don't move content into the repo or add a second content source.

- `site.config.ts`: root Notion page, nav links, pinned URLs, feature flags
- `lib/`: Notion fetching, site map, URL mapping, metadata, preview images
- `components/NotionPage.tsx`: the react-notion-x renderer and its overrides (header, footer, post byline)
- `styles/global.css`: design tokens; `styles/notion.css`: all overrides of react-notion-x's styles; `components/styles.module.css`: header, footer, error pages
- `app/[pageId]/page.tsx`: every Notion page (ISR, `revalidate = 10`)

## URLs: existing links must keep working

- Slugs come from page titles. `lib/get-site-map.ts` crawls only one level below the root page (`maxDepth = 1`); deeper crawls hit Notion's rate limits during builds. Don't raise it.
- Pages outside the site map get `slug-<32 hex id>` URLs, which resolve by ID with no crawl (`lib/map-page-url.ts`). Pages that need a short URL anyway are pinned in `pageUrlOverrides` in `site.config.ts`.
- Redirects live in `next.config.js`. `/missions`, `/missions-donate`, `/missions-subscribe` and `/alpha-mixers` are shared externally and must not change.
- Unknown paths must return a real 404 (there's deliberately no `app/loading.tsx`, which would turn them into 200s).
- Canonical host is `tisuela.com`.

## Render time budget

Vercel functions time out at 10s, and pages not prerendered at build are rendered on demand. Anything slow at request time needs a budget and a fallback; builds may wait for everything (`NEXT_PHASE === 'phase-production-build'`).

- The site map gets 2s at request time, after which links fall back to ID URLs (`lib/resolve-notion-page.ts`).
- Blur preview images (lqip) get 4s, and only for the page's own images (`lib/preview-images.ts`, `lib/notion.ts`). There's no Redis, so nothing is shared between servers.
- Locally, image downloads can be slow; `DISABLE_PREVIEW_IMAGES=true pnpm dev` skips preview images.

## Design ("quiet column")

- One 640px reading column, serif body (Newsreader), sans UI text (Inter), fonts self-hosted in `app/fonts/` via `next/font/local`.
- Colours come from tokens in `styles/global.css`, defined on `:root` and `.dark-mode`. Accent is deep bronze. next-themes sets `dark-mode` on `<html>` before first paint; react-notion-x only adds `light-mode` / `dark-mode` to `.notion-app` after hydration, so never key styles off `.light-mode` or `.notion-app.dark-mode`.
- The owner chose to keep: gallery cards for collections, full-bleed page covers, the homepage profile GIF, and emoji page icons. Posts show a small date byline (`components/PostByline.tsx`) instead of Notion's property table.
- No email address anywhere on the site. Footer links are GitHub, LinkedIn and RSS only.
- Check every layout change at 390px wide (no horizontal scroll) and in both light and dark mode.

## Deploying

Vercel project `tisuela-zn5d`, functions in `pdx1` (near Notion's servers). Every pushed branch gets a preview deployment; previews sit behind Vercel authentication and send `x-robots-tag: noindex`, so Lighthouse SEO scores there are lower than on production by design.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
