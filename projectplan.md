# The Navigation Game: Project Plan

> Companion to [concept.md](concept.md). The concept describes _what_ we build; this plan describes _how and when_.
> **Status:** Draft, 2026-11-28

---

## 1. Goals and Success Criteria

| Goal                                                          | Measurable criterion                                                                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Prove the core idea: navigating against a hidden truth is fun | 5–10 playtesters finish the 3 MVP voyages. At least 70% say they want to play more                                    |
| Correctness                                                   | All navigation maths passes unit tests against published worked examples. No known sign or correction bugs at release |
| Playable in the browser                                       | Runs in current Chrome, Firefox, Safari and Edge on desktop. Tablet works for the chart table                         |
| Celestial navigation as the standout feature                  | A player can finish a full ocean passage using only sun and star sights                                               |
| Retention                                                     | Daily Fix is live, with a leaderboard and at least 30 days of queued puzzles                                          |

---

## 2. Assumptions

- **Team:** 1 developer, part-time (about 15–20 h/week), with occasional help for art, audio and playtesting. The estimates below are in **calendar weeks at this pace**. With more people or full-time work, timelines shrink to roughly a third.
- **Start:** Early December 2026.
- **Budget:** Minimal. Open-source libraries, open data, free or cheap static hosting. A backend is only needed from Phase 3.
- **Language:** The code and documentation are in English. The UI is English first, with i18n prepared so that German and other languages can follow.

---

## 3. Phase Overview

| Phase                       | Content                                                                       | Duration | Target date     | Milestone                             |
| --------------------------- | ----------------------------------------------------------------------------- | -------- | --------------- | ------------------------------------- |
| **0: Setup & Prototype**    | Tooling, simulation core, bare chart, DR + one bearing fix                    | 6 weeks  | mid-Jan 2027    | **M0:** "The ugly prototype is fun"   |
| **1: Coastal MVP**          | Chart table tools, deck view, coastal methods, 6 lessons + 3 voyages, debrief | 14 weeks | end of Apr 2027 | **M1:** Public MVP / playtest release |
| **2: Celestial**            | Sextant, ephemeris, almanac, sight reduction, first ocean passage             | 12 weeks | end of Jul 2027 | **M2:** Celestial beta                |
| **3: Daily Fix & Accounts** | Backend, accounts, daily puzzle, leaderboards, score verification             | 8 weeks  | end of Sep 2027 | **M3:** Daily Fix live                |
| **4: Campaign Complete**    | Acts I–IV, mistake detector, full assist matrix, exam mode                    | 14 weeks | end of Dec 2027 | **M4:** Version 1.0                   |
| **5: Expansion**            | Historical voyages, real regions, classroom, races, scenario editor           | ongoing  | 2028+           | per feature                           |

```
2026 Dec | 2027 Jan  Feb  Mar  Apr  May  Jun  Jul  Aug  Sep  Oct  Nov  Dec
P0 ██████
P1        ██████████████████
P2                            ███████████████
P3                                            ██████████
P4                                                      ██████████████████
                ▲M0              ▲M1            ▲M2       ▲M3              ▲M4
```

Each phase ends with a **playtest + retrospective week**, which is included in the durations above.

---

## 4. Work Breakdown

### Phase 0: Setup & Prototype (6 weeks)

**Goal:** Find out as early as possible whether plotting against a hidden truth feels good. Visuals don't matter yet.

| #    | Task                                                                                                 | Est. | Depends on |
| ---- | ---------------------------------------------------------------------------------------------------- | ---- | ---------- |
| 0.1  | Repo setup: Vite + TypeScript, ESLint/Prettier, Vitest, CI (GitHub Actions), static deploy preview   | 3 d  | –          |
| 0.2  | Decide on the UI framework (React vs. Svelte) with a one-day spike each                              | 2 d  | 0.1        |
| 0.3  | Geodesy module: lat/long types, Mercator projection, rhumb-line course and distance, unit tests      | 4 d  | 0.1        |
| 0.4  | Simulation core: fixed timestep, seeded RNG, vessel model (heading, speed, leeway), constant current | 5 d  | 0.3        |
| 0.5  | Instrument layer: compass (variation, deviation, noise), log (calibration error), clock              | 3 d  | 0.4        |
| 0.6  | Bare chart: SVG Mercator chart of a test island, pan/zoom, lat/long scales                           | 4 d  | 0.3        |
| 0.7  | Minimal tools: line, ruler with angle readout, distance measurement                                  | 4 d  | 0.6        |
| 0.8  | Bearing observation (2D top-down "look at landmark", no 3D yet)                                      | 2 d  | 0.5, 0.6   |
| 0.9  | Fix declaration + simple debrief (true track overlay, error in nm)                                   | 3 d  | 0.4, 0.7   |
| 0.10 | Paper prototype of plotting tools (UX test on paper and tablet)                                      | 2 d  | –          |
| 0.11 | Playtest with 3–5 people, retrospective, go/no-go decision                                           | 3 d  | all        |

**M0 exit criteria:** A player can leave a harbour on DR, take two bearings, declare a fix and see their error. Playtesters understand the idea without explanation and want to "do better next time".

---

### Phase 1: Coastal MVP (14 weeks)

Split into four work streams that can partly run in parallel.

**1A: Chart Table (≈ 4 weeks)**

| #    | Task                                                                                                 | Est. |
| ---- | ---------------------------------------------------------------------------------------------------- | ---- |
| 1A.1 | Chart renderer: depth contours, soundings, lights, buoys, compass roses, tidal diamonds, paper style | 6 d  |
| 1A.2 | Parallel rulers / plotter: rotate, walk across, read angle on the rose                               | 4 d  |
| 1A.3 | Dividers + latitude scale measuring                                                                  | 2 d  |
| 1A.4 | Pencil, eraser, symbols (DR +, EP △, fix ○), labels                                                  | 3 d  |
| 1A.5 | Snapping assists, magnifier loupe, nudge controls (touch)                                            | 3 d  |
| 1A.6 | Undo/redo and saving the plot                                                                        | 2 d  |

**1B: World & Simulation (≈ 3 weeks)**

| #    | Task                                                                              | Est. |
| ---- | --------------------------------------------------------------------------------- | ---- |
| 1B.1 | Fictional region "Merrow Sound" (about 40 × 40 nm): coast, bathymetry, light list | 4 d  |
| 1B.2 | Tide model: simplified harmonic heights, tidal stream from diamonds               | 4 d  |
| 1B.3 | Weather timeline: visibility, wind, fog                                           | 2 d  |
| 1B.4 | Time compression and event scheduler (pause, skip to next observation)            | 3 d  |
| 1B.5 | Scenario format (JSON/YAML) + loader + schema validation                          | 2 d  |

**1C: Deck View & Instruments (≈ 3 weeks)**

| #    | Task                                                                           | Est. |
| ---- | ------------------------------------------------------------------------------ | ---- |
| 1C.1 | Deck view (2.5D or simple Three.js): horizon, coastline silhouettes, day/night | 5 d  |
| 1C.2 | Hand-bearing compass overlay with wobble, binoculars                           | 3 d  |
| 1C.3 | Lights at night with correct characteristics (Fl, Oc, Iso, sectors)            | 3 d  |
| 1C.4 | Echo sounder / lead line                                                       | 1 d  |
| 1C.5 | Instruments panel (steering compass, log, clock, wind)                         | 2 d  |

**1D: Game Flow & Content (≈ 4 weeks)**

| #    | Task                                                                            | Est. |
| ---- | ------------------------------------------------------------------------------- | ---- |
| 1D.1 | Logbook UI (manual entry, autofill assist)                                      | 3 d  |
| 1D.2 | Briefing and passage planning screens                                           | 3 d  |
| 1D.3 | Debrief: timeline scrubber, error vectors, error attribution, stars             | 5 d  |
| 1D.4 | Navigation methods: cross-bearing fix, running fix, transits, line of soundings | 4 d  |
| 1D.5 | 6 Academy lessons (concept.md §11, lessons 1–6)                                 | 5 d  |
| 1D.6 | 3 voyages, including "Fog on the Shoals"                                        | 4 d  |
| 1D.7 | Local save (IndexedDB), settings, PWA manifest                                  | 2 d  |

**Playtest & polish:** 1 week.

**M1 exit criteria:** Feature scope of concept.md §17 is complete. 5–10 external playtesters, including at least 2 sailors, have finished all voyages. No blocker bugs. Deployed publicly as a playtest build.

---

### Phase 2: Celestial (12 weeks)

| #    | Task                                                                                 | Est. |
| ---- | ------------------------------------------------------------------------------------ | ---- |
| 2.1  | Integrate the ephemeris library. Navigational stars catalogue (57 + Polaris)         | 3 d  |
| 2.2  | Almanac generator: daily pages (GHA, Dec, SHA, corrections) as diegetic UI           | 6 d  |
| 2.3  | **Validation suite:** compare against published almanac values and worked examples   | 4 d  |
| 2.4  | Altitude correction pipeline (IE, dip, refraction, SD, HP) with step-by-step display | 4 d  |
| 2.5  | Sight reduction: formula + table emulation, intercept method, LOP plotting           | 5 d  |
| 2.6  | Sky rendering in the deck view: stars, sun, moon, planets, twilight                  | 6 d  |
| 2.7  | Sextant view: bring the body down, rock the sextant, micrometer, mark the time       | 8 d  |
| 2.8  | Chronometer with error and rate                                                      | 1 d  |
| 2.9  | Special sights: noon sight, Polaris, sun-run-sun, star fix at twilight               | 5 d  |
| 2.10 | Star finder tool                                                                     | 3 d  |
| 2.11 | Ocean region + multi-day passage, cloud cover gating                                 | 4 d  |
| 2.12 | Academy lessons 12–15 + 1 ocean voyage                                               | 5 d  |
| 2.13 | Playtest & polish                                                                    | 5 d  |

**M2 exit criteria:** A full ocean passage can be navigated using sights alone. Every correction step is verified against reference values. Celestial navigators among the playtesters rate it "authentic".

---

### Phase 3: Daily Fix & Accounts (8 weeks)

| #   | Task                                                                          | Est. |
| --- | ----------------------------------------------------------------------------- | ---- |
| 3.1 | Choose a backend (Supabase vs. own Node + Postgres). Hosting and cost check   | 2 d  |
| 3.2 | Accounts (email magic link / OAuth), privacy policy, GDPR basics              | 4 d  |
| 3.3 | Cloud sync of progress                                                        | 3 d  |
| 3.4 | Daily Fix: puzzle format, seed distribution, puzzle generator + hand curation | 6 d  |
| 3.5 | Server-side score verification (re-run the deterministic simulation)          | 4 d  |
| 3.6 | Leaderboards (daily, weekly, all-time), share card ("I was 0.8 nm off")       | 4 d  |
| 3.7 | Build up a backlog of 30+ daily puzzles                                       | 4 d  |
| 3.8 | Load test, monitoring, error tracking                                         | 2 d  |
| 3.9 | Playtest & launch                                                             | 3 d  |

**M3 exit criteria:** Daily Fix runs automatically for 2 weeks without manual intervention. Faked scores are rejected.

---

### Phase 4: Campaign Complete → 1.0 (14 weeks)

| #    | Task                                                                                    | Est. |
| ---- | --------------------------------------------------------------------------------------- | ---- |
| 4.1  | Acts II–IV: remaining lessons and voyages (concept.md §11)                              | 20 d |
| 4.2  | Planted errors: misidentified lights, moved buoys, compass anomaly, chronometer failure | 4 d  |
| 4.3  | Position confidence ellipse + calibration scoring                                       | 3 d  |
| 4.4  | Mistake detector with links to lessons                                                  | 5 d  |
| 4.5  | Full assist matrix + score multipliers                                                  | 3 d  |
| 4.6  | Exam mode (timed papers)                                                                | 4 d  |
| 4.7  | Ranks, discipline proficiency, progression UI                                           | 3 d  |
| 4.8  | Audio (ambience, foghorns, bell buoys, chronometer ticking)                             | 3 d  |
| 4.9  | Art polish: chart style, UI theme, red night-light mode                                 | 5 d  |
| 4.10 | Accessibility pass (concept.md §15)                                                     | 3 d  |
| 4.11 | i18n setup + German translation                                                         | 3 d  |
| 4.12 | Logbook PDF export                                                                      | 2 d  |
| 4.13 | Beta, bug fixing, release                                                               | 10 d |

**M4 exit criteria:** The whole campaign is completable. Accessibility checklist is fulfilled. Release candidate passes a bug bash without blocker bugs.

---

### Phase 5: Expansion (2028+, prioritised by player feedback)

- Historical voyages (lunar distances, period instruments)
- Real regions from open data (Natural Earth, OSM, GEBCO)
- Classroom mode (teacher dashboard, assignments, locked assists)
- Async races with shared weather
- Scenario editor + community scenarios
- Radar / RDF instruments
- Spin-offs: aviation, land orienteering

---

## 5. Dependencies (Critical Path)

```
Geodesy ─► Simulation core ─► Instruments ─► Methods (fixes) ─► Content ─► M1
   │                                              ▲
   └──► Chart renderer ─► Plotting tools ─────────┘

Ephemeris ─► Almanac + Validation ─► Sight reduction ─► Sextant view ─► Ocean voyage ─► M2

Deterministic sim (P0) ─► Score verification (P3)
```

- The **deterministic, DOM-free simulation core** is a hard requirement for Phase 3. It's built that way from Phase 0, so it doesn't need refactoring later.
- The **plotting tools UX** is the biggest unknown in Phase 1, so it's prototyped first (0.10, 1A).

---

## 6. Risk Register

| Risk                                          | Probability | Impact | Mitigation                                                                              |
| --------------------------------------------- | ----------- | ------ | --------------------------------------------------------------------------------------- |
| Plotting on touch / with a mouse feels fiddly | High        | High   | Paper prototype in P0, loupe and nudge controls, early tablet tests                     |
| Maths errors damage credibility               | Medium      | High   | Test suite against reference values, review by a navigation instructor before M1 and M2 |
| Scope creep (too many disciplines at once)    | High        | Medium | Strict phase gates, everything else goes in the backlog. MVP is coastal only            |
| Learning curve scares off casual players      | Medium      | Medium | Assist matrix, short drills, early playtests with non-sailors                           |
| Part-time pace causes long stalls             | Medium      | Medium | Small vertical slices, playable state after every 2-week block                          |
| Chart data / licensing for real regions       | Low         | Medium | Fictional regions until P5, open data only, "Not for navigation" notice                 |
| Backend costs as players grow                 | Low         | Low    | Static frontend, lightweight backend, daily puzzles cacheable                           |

---

## 7. Working Method

- **Iterations:** 2-week blocks, each ending in a playable build (preview deploy).
- **Board:** GitHub Issues + Projects. One issue per task ID in this plan (e.g. `1A.2`). Labels by phase and discipline.
- **Branching:** `main` is always deployable. Feature branches + PRs, CI must pass (lint, typecheck, tests).
- **Definition of Done:** Feature works in the preview build, has unit tests (simulation/maths) or a manual test note (UI), is documented if relevant, and has no new lint errors.
- **Playtests:** At least one playtest round per phase, with a mix of sailors and non-sailors. Collect feedback in a shared form.
- **Reviews:** At the end of each phase, update this plan (estimates vs. actual, adjust next phase).

---

## 8. Next Steps (this week)

1. Set up the repo tooling (task 0.1) and GitHub Project board.
2. Create issues for all Phase 0 tasks.
3. React vs. Svelte spike (0.2).
4. Find 3–5 playtesters for the end of Phase 0, ideally at least one sailor.
5. Contact a sailing school or navigation instructor about a correctness review (needed before M1).
