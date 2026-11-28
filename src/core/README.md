# Simulation core

Pure TypeScript: no DOM, no browser globals, no rendering.
Everything in here must be deterministic so the server can re-run a voyage and verify scores
(see projectplan.md, Phase 3). ESLint enforces the no-browser-globals rule for this folder.
