# UI framework spikes (Phase 0, task 0.2)

Throwaway prototypes used to decide between React and Svelte (decision: **Svelte 5**, see
`docs/decisions/0001-ui-framework.md`). The React spike has been deleted; the Svelte spike stays
as reference until its parts move into `src/` (task 0.6). It implements:

- SVG chart with a lighthouse and a ship on a fixed course (060°, 6 kn)
- Time slider that moves the ship via an external, framework-agnostic store (like the future simulation core)
- Draggable ruler with live bearing and distance readout
- Derived value: bearing from the ship to the lighthouse

Shared, framework-free logic lives in `shared/` and imports `src/core`.

```sh
cd spikes/svelte
npm install
npm run dev
```
