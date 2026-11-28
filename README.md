# The Navigation Game

A browser game about finding your way at sea without GPS: dead reckoning, coastal pilotage,
celestial navigation and cross-referencing. See [concept.md](concept.md) and
[projectplan.md](projectplan.md).

## Development

Requires Node.js 22+ (CI uses the version in `.nvmrc`).

```sh
npm install
npm run dev        # start the dev server
npm run check      # lint + format check + typecheck + tests
npm run build      # production build into dist/
npm run dailies    # generate and validate daily puzzles into public/daily/
```

| Script                    | Purpose                                      |
| ------------------------- | -------------------------------------------- |
| `dev` / `preview`         | Vite dev server / serve the production build |
| `typecheck`               | `svelte-check` (TypeScript + Svelte)         |
| `lint` / `lint:fix`       | ESLint (type-aware)                          |
| `format` / `format:check` | Prettier                                     |
| `test` / `test:watch`     | Vitest                                       |

## Project layout

```
src/
  core/       pure, deterministic simulation code (no DOM, no Math.random, no Date.now)
    challenge/  daily challenge format, scoring, kit, share text, templates, generator
    scenarios/  regions and voyage scenarios (fictional)
  ui/         Svelte screens: daily, voyage, chart and plotting tools
scripts/      Node scripts (puzzle generator)
public/daily/ generated puzzles, one JSON file per day (never overwritten once published)
  App.svelte  root UI component (Svelte 5, see docs/decisions/0001-ui-framework.md)
  main.ts     browser entry point
```

## Routes

| Route                      | Screen                                                |
| -------------------------- | ----------------------------------------------------- |
| `#/`                       | Today's Daily Fix (puzzle number from the local date) |
| `#/archive`, `#/archive/N` | Earlier puzzles as practice                           |
| `#/voyage`                 | Free voyage (Phase 0 prototype)                       |
| `#/preview/N`              | Any puzzle, development builds only                   |

## CI / Deploy

- `.github/workflows/ci.yml` runs all checks and the build on every push and pull request.
- `.github/workflows/deploy.yml` deploys `main` to GitHub Pages.

## License

[MIT](LICENSE)
