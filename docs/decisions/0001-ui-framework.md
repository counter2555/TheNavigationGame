# ADR 0001: UI framework

- **Status:** Accepted (Svelte 5), 2026-11-28
- **Date:** 2026-11-28
- **Task:** Phase 0, 0.2 (see [projectplan.md](../../projectplan.md))

## Context

The game UI is dominated by an interactive SVG/Canvas chart table (rulers, dividers, pencil marks)
that updates on every pointer move, plus panels that mirror a framework-agnostic simulation core
(`src/core`). Later we need a Three.js deck view and an installable, offline-capable PWA.

The spikes in [`spikes/`](../../spikes) implement the same feature in React and Svelte:
an SVG chart with a ship on a fixed course, a time slider driving an external store
(stand-in for the simulation core), a draggable ruler with live bearing/distance,
and a derived bearing from ship to lighthouse.

## Results

Both spikes work identically: same numbers in the panel after the same drag and time change,
verified in the browser.

| Criterion                              | React 19                                                                             | Svelte 5                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Production JS (gzip)                   | **69.6 kB**                                                                          | **19.2 kB**                                                         |
| Lines in the spike component           | 107                                                                                  | 99                                                                  |
| Binding to the external sim store      | `useSyncExternalStore` (built-in, clean)                                             | `$state` + `$effect(() => store.subscribe(...))` (clean)            |
| Update model on pointer move           | Re-renders the whole component; needs `memo`/splitting once the chart has many marks | Fine-grained: only the changed attributes update                    |
| Mutating nested state (`ruler[h] = p`) | Immutable copies (`setRuler(r => ({...r, [h]: p}))`)                                 | Direct assignment                                                   |
| Type checking                          | `tsc`, works with TypeScript 6 and 7                                                 | `svelte-check`, **currently fails with TypeScript 7**, works with 6 |
| Lint/format setup                      | Our existing config + `eslint-plugin-react-hooks`                                    | Needs `eslint-plugin-svelte` + `prettier-plugin-svelte`             |
| Three.js integration                   | react-three-fiber (very mature)                                                      | Threlte (mature, smaller community)                                 |
| Ecosystem, docs, contributors          | Largest                                                                              | Smaller, but sufficient for this project                            |

## Recommendation

**Svelte 5.**

1. The chart table is the core of the game and updates at pointer-move frequency. Svelte's
   fine-grained updates fit this without memoisation work, which React would need as soon as
   the chart has hundreds of marks.
2. A bundle about 3.5× smaller helps the PWA and phone/tablet use, which the concept targets.
3. The simulation core stays framework-agnostic anyway, so the main lock-in is limited to UI code.

Downsides we accept: a smaller ecosystem than React, and staying on TypeScript 6 until
`svelte-check` supports TypeScript 7 (the root project already uses 6).

**Choose React instead if** a large component/library ecosystem or bringing in React-experienced
contributors matters more than bundle size and update performance.

## Consequences

- Add `svelte`, `@sveltejs/vite-plugin-svelte`, `svelte-check`, `eslint-plugin-svelte`,
  `prettier-plugin-svelte` to the root project; `typecheck` runs `svelte-check`.
- Pin TypeScript to `^6` until `svelte-check` supports 7.
- `spikes/react` deleted; move useful parts of `spikes/svelte` into `src/` during task 0.6.
