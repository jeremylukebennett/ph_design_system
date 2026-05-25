# Purity Health Microsite Viewer

Standalone, read-only Vite + React reference site for the Purity Health brand
microsite.

## What is committed

- `src/generated/content.json` — generated content index imported directly into
  the app bundle.
- `public/logos/` — static logo assets served by Vite.

The app can build and run from these committed inputs without access to the
parent design-system project tree.

## Run

```bash
npm install
npm run dev
npm run build
npm run preview
```

`npm run dev` and `npm run build` do not regenerate content. They use the
committed `src/generated/content.json` and `public/logos/` files.

## Refresh content

Content refreshes must be done from the full Purity Health design-system project
tree:

```bash
cd 04-microsite/viewer
npm run generate:content
```

Then copy the updated `src/generated/content.json` and `public/logos/` into the
standalone viewer repository and commit them. Running `npm run generate:content`
outside the full project tree exits safely and leaves the existing bundled
content unchanged.

## Deployment

This app uses hash routing, so in-app routes survive subpath hosting. If the
built site is served from a subpath, such as a GitHub Pages project page, set
Vite's `base` option to that subpath before building so asset URLs resolve.

## Keyboard

- `Command K` / `Ctrl K` — open the search palette

## Architecture

| Area | Notes |
|---|---|
| `src/generated/content.json` | Bundled content snapshot used at build and runtime |
| `public/logos/` | Committed logo assets served at `/logos/...` |
| `src/styles/` | CSS-variable token layer, base, layout, components, prose |
| `src/lib/` | Content loader, router, nav, and parsers |
| `src/components/` | Shell pieces: sidebar, top bar, palette, TOC, markdown, swatch |
| `src/pages/` | Home, enhanced brand views, and generic MarkdownPage fallback |
| `src/pageRegistry.tsx` | Maps a document path to an enhanced page component |

Adding an enhanced view for a new file:

1. Create `src/pages/<Name>Page.tsx`.
2. Register the path in `src/pageRegistry.tsx`.

## Scope

This viewer is a derived presentation layer. Brand standards remain authored in
the main Purity Health design-system project and are only refreshed here through
the generated content workflow above.
