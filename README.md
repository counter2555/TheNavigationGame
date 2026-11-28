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
    scenarios/  scenario data (fictional regions)
  ui/         Svelte components for the chart and plotting tools
  App.svelte  root UI component (Svelte 5, see docs/decisions/0001-ui-framework.md)
  main.ts     browser entry point
```

## CI / Deploy

- `.github/workflows/ci.yml` runs all checks and the build on every push and pull request.
- `.github/workflows/deploy.yml` deploys `main` to GitHub Pages.

## License

[MIT](LICENSE)
