# AGENTS.md

Guidance for coding agents (Claude Code, Codex, Cursor, Zed). Every harness
reads this file, so add guidance here.

Personal portfolio and notes. Next.js 16, React 19, Tailwind 4, Bun.

This repo is public. Planning notes and decision logs go in `.private/`
(gitignored), never in tracked files. Several absences are deliberate — check
there before re-proposing something that looks missing.

## Done means

```bash
bun run typecheck && bun run lint && bun test && bun run build
```

All exit 0, or it isn't finished. Say so plainly if they don't.

## Where things live

| Thing                    | Where                                         |
| ------------------------ | --------------------------------------------- |
| Design tokens            | `@theme` in `src/app/globals.css`             |
| The grid                 | `@utility page-grid` in `src/app/globals.css` |
| Font and weights         | `src/app/styles/fonts.ts`                     |
| Every string on the site | `src/lib/content/`                            |
| Analytics events         | `src/lib/analytics/`, see `ANALYTICS.md`      |

## Always

- **Tokens, never raw values.** Colours, sizes and spacing come from `@theme`
  as Tailwind utilities. No token? Add one.
- **`cn()` from `@/lib/utils`** for class names, not bare `clsx`.
- **Copy lives in `src/lib/content/`.** No literal strings in components.
- **Pick the right regular weight.** Book (400) for paragraphs, Regular (430)
  for a word, a line or a lone sentence. Set the token; never rely on
  `font-weight: normal`. Nothing below 400 — muted text is colour, not weight.
- **Type styles come from Figma.** If a value isn't there, ask.
- **Exception: `/localhost/skiptingar` and `/localhost/settle-rag`.** Standalone
  pages with their own `--text-hy-*` scale and `font-hy-text` / `font-hy-title`
  / `font-hy-mono` families, not Same Univers. Text and code are set in ABC
  Areal (Dinamo), one variable file: `MONO` 0 for text, 100 for code
  (`.hy-areal` in globals.css sets the role variables). Weights 400–700 only.
- **`/localhost/*` experiments stand alone.** No site header, footer or back
  link; titles have no site suffix (`localhost/layout.tsx`). The `/localhost`
  index itself keeps the site look.
- **Server components by default.** `"use client"` only when it needs the
  browser.
- **`import type`** for type-only imports.

## Never

- Commit a font file from `src/app/styles/local-fonts/licensed/`. Bespoke
  Serif is under the ITF Free Font License, and ABC Areal under a commercial
  Dinamo licence: self-hosting is allowed, but sharing the files through a
  public repository is not. (Geist and Geist Mono,
  OFL, are not committed files either: `next/font/google` fetches them at
  build.) It comes from the private fonts repo at build time (`bun run fonts`, needs
  `FONTS_TOKEN_SKIPTIR` in CI). Don't subset or convert it either — the
  license forbids it.
- Add a dependency without asking.
- Re-introduce `three`, `@react-three/*` or `@paper-design/shaders-react`.
- Use `<head>` in a component — use the Metadata API.
- Add italic. Emphasis is weight or colour.
- Use CSS Modules.

## Motion

The site is meant to be nearly still. That's a decision, not an unfinished
state.

- Animate `transform` and `opacity` only. The hero moves, it doesn't fade — its
  first paragraph is the LCP element. Three exceptions:
  - The page tint moves `--color-background` with the scroll (`usePageTint` in
    `components/home/ambient-stripe/tint.ts`).
  - A box that grows with what you type may transition its `height`, so it
    eases instead of snapping: the text field sizes itself (`field-sizing:
content`), and a wrapper follows its height with a `ResizeObserver`
    (`Composer` on /localhost/skiptingar). Short, ease-out, and none under
    reduced motion.
  - `TextLink` moves its label's `font-weight`, Semibold to Book, on hover,
    focus and press. A width guard keeps the words around it still, so only
    the glyphs change. Feedback duration, and none under reduced motion.
    The symbol after a link, `↗` for external and `→` for `mailto:`, has
    three variants (`arrow` prop): `reveal`, the default, takes no space on a
    device that can hover and fades in on hover,
    drawn over whatever follows; `persist` shows at rest and turns and goes red
    on hover; `none` leaves only the weight. A revealed `→` flies in as a
    paper plane (`flight`: a loop by default, or an arch), staying above the
    baseline. The underline is a bar that wipes
    out on hover (`animateUnderline`, on by default; a fade under reduced
    motion). Links sit at the end of a paragraph, never inside one.
- Respect reduced motion with `useLiveReducedMotion()` for anything JS-driven,
  `motion-reduce:` for pure CSS.
- The stripe is the ambient glow (`SiteStripe`, tuned as preset 1 on
  /localhost/ambient-stripe; change it there and in `SITE_STRIPE`). It
  breathes, stirs with scroll _speed_ (never position), and warms towards the
  cursor near the left edge. The page tint is the one scroll-_linked_ effect,
  deliberately: the background leans a few percent towards the stripe's colour
  in view. Nothing else is scroll-linked.
- The hero ball and the stripe's lantern are the only things that react to the
  cursor. After changing the ball's shaders, run `bun run generate:ball`.
- `--ease-out` shadows Tailwind's built-in on purpose. Don't "fix" it.

## Conventions

- Aliases: `@/components/*`, `@/lib/*`, `@/app/*`, `@/data/*`
- kebab-case files, PascalCase components, camelCase functions
- A new remote image host needs a `remotePatterns` entry in `next.config.ts`
- Biome + Ultracite (`biome.json`) enforce the rest. Use `biome-ignore`
  sparingly, with a real reason.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
