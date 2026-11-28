# The Navigation Game: Project Plan

> Companion to [concept.md](concept.md). The concept describes _what_ we build; this plan describes _how and when_.
> **Status:** Revised 2026-11-28. The **Daily Fix** is now the launch product; voyages and the campaign follow later.

---

## 1. Goals and Success Criteria

| Goal                                  | Measurable criterion                                                                                                         |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| A daily navigation puzzle that is fun | In the closed beta, at least 70% of players come back on 5 of 7 days                                                         |
| Fair: same challenge for everyone     | Same puzzle, kit and readings on every device for the same date; verified by automated tests across browsers                 |
| Worth sharing                         | At least 25% of players who finish a daily share the result card                                                             |
| Accessible to newcomers               | At least 80% of first-time players without navigation background finish a Monday or Tuesday daily                            |
| Correctness                           | All navigation maths passes unit tests against published worked examples; every published puzzle passes the reference solver |
| Reliable daily operations             | At least 30 approved puzzles always queued; publishing runs without manual steps                                             |
| Celestial navigation as a standout    | Saturday dailies include noon sights, Polaris, sun lines and star fixes (Phase 2)                                            |

---

## 2. Assumptions

- **Team:** 1 developer, part-time (about 15–20 h/week), with occasional help for art and playtesting. Durations are **calendar weeks at this pace**.
- **Start:** Early December 2026. Phase 0 is mostly done (see 4).
- **Budget:** Minimal. The daily runs on static hosting. A backend is only needed from Phase 3.
- **Language:** Code and docs in English. UI in English first, i18n prepared, German in Phase 4.

---

## 3. Phase Overview

| Phase                    | Content                                                                                   | Duration | Target date     | Milestone                       |
| ------------------------ | ----------------------------------------------------------------------------------------- | -------- | --------------- | ------------------------------- |
| **0: Setup & Prototype** | Tooling, simulation core, chart, DR + bearing fix, playtest, daily-format spike           | 7 weeks  | mid-Jan 2027    | **M0:** "Navigating is fun"     |
| **1: Daily Fix launch**  | Challenge engine, kit system, mobile chart tools, share card, puzzle pipeline, 60 puzzles | 18 weeks | end of May 2027 | **M1:** Daily Fix live (public) |
| **2: Celestial dailies** | Ephemeris, almanac, sight reduction, sextant, celestial templates                         | 12 weeks | end of Aug 2027 | **M2:** Celestial Saturdays     |
| **3: Community**         | Backend, anonymous results, global stats, verification, groups                            | 8 weeks  | end of Oct 2027 | **M3:** "You beat 72%"          |
| **4: Depth → 1.0**       | Academy, campaign voyages, exam mode, assists, i18n, accessibility, polish                | 14 weeks | end of Feb 2028 | **M4:** Version 1.0             |
| **5: Expansion**         | Historical challenges, real regions, classroom, races, scenario editor                    | ongoing  | 2028+           | per feature                     |

```
        2026 Dec | 2027 Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec | 2028 Jan Feb
P0      ███████
P1               ██████████████████
P2                                   ████████████
P3                                                ████████
P4                                                         ██████████████
                 ▲M0                ▲M1          ▲M2      ▲M3          ▲M4
```

Each phase ends with a **playtest + retrospective week**, included in the durations.

**What changed compared to the first plan:** the Daily Fix moves from Phase 3 to Phase 1 and becomes the launch product. The coastal "voyage MVP" with 3 voyages and 6 lessons moves to Phase 4. Celestial navigation is now built as daily templates first and as full voyages later. The overall timeline grows by about two months, mainly for the puzzle pipeline and mobile tools.

---

## 4. Impact on the Existing Prototype

The Phase 0 code is a good base, but the daily needs these changes:

| Area          | Today (Phase 0)                                         | Needed for the daily                                                                                             |
| ------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Noise         | `Simulation` draws from one sequential seeded RNG       | **Keyed noise:** hash of (seed, instrument, target, time slot), so readings don't depend on the order of actions |
| Content model | `Scenario` (region + truth) and `Voyage` (free sailing) | **Challenge** format with situation, kit, conditions, tasks, truth and solution, as versioned JSON               |
| Game flow     | One open-ended voyage, fixes scored at the end          | **Challenge session:** tasks answered in order, each with answer type, tolerance, rating and reveal              |
| Tools         | Fixed toolbar (pan, ruler, DR, fix, eraser)             | **Kit-driven** tool tray; plotter, dividers and compass as separate tools; ruler readout becomes optional        |
| Layout        | Desktop: chart + side panel                             | **Mobile first:** full-screen chart, briefing card, tool tray, answer bar; pinch zoom and loupe                  |
| Persistence   | None                                                    | Local progress per puzzle, one scored attempt per day, stats and streaks                                         |
| Delivery      | One built-in scenario                                   | Puzzle files fetched by puzzle number; archive                                                                   |
| Tooling       | Unit tests                                              | Generator, reference solver, difficulty estimator, review page, publish job                                      |

What stays: geodesy, projection, the deterministic DOM-free core, the chart renderer and the Svelte setup. `Voyage` stays for Sunday voyages and the campaign.

---

## 5. Work Breakdown

### Phase 0: Setup & Prototype (7 weeks)

| #    | Task                                                                                                                                     | Est. | Status                                |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------- |
| 0.1  | Repo setup: Vite + TypeScript, ESLint/Prettier, Vitest, CI, Pages deploy                                                                 | 3 d  | Done                                  |
| 0.2  | UI framework decision (React vs. Svelte spikes) → Svelte 5                                                                               | 2 d  | Done                                  |
| 0.3  | Geodesy module: rhumb line, Mercator, formatting, tests                                                                                  | 4 d  | Done                                  |
| 0.4  | Simulation core: fixed timestep, seeded RNG, vessel model, current, grounding                                                            | 5 d  | Done                                  |
| 0.5  | Instruments: steering compass, log, hand-bearing compass                                                                                 | 3 d  | Done                                  |
| 0.6  | Chart: Mercator chart of a test region, pan/zoom, scales, compass rose                                                                   | 4 d  | Done                                  |
| 0.7  | Tools: ruler with readout and snapping, DR mark, eraser                                                                                  | 4 d  | Done                                  |
| 0.8  | Bearing observation                                                                                                                      | 2 d  | Done                                  |
| 0.9  | Fix declaration + debrief                                                                                                                | 3 d  | Done                                  |
| 0.10 | Paper prototype of plotting tools                                                                                                        | 2 d  | Open                                  |
| 0.11 | Playtest with 3–5 people, go/no-go                                                                                                       | 3 d  | Open                                  |
| 0.12 | **Daily-format spike:** one hand-made snapshot challenge with 3 tasks, ratings and a share card, tested in the same playtest, on a phone | 4 d  | Done (as a vertical slice, see below) |

**M0 exit criteria:** Playtesters understand the hidden-truth idea, manage a bearing fix, want to try again, and the daily-format spike gets them to share or say they would share the result.

---

### Phase 1: Daily Fix Launch (18 weeks)

**Simplification (2026-11-28):** the daily was too complicated. It now asks one question ("Where is the ship?") with three tries and direction hints, uses degrees true only, offers a Draw button per clue and the full kit every day (concept.md §4.0). Simple templates: DR legs, cross bearings, bearing and distance. The classic multi-task templates are kept for a later pro mode.

**Hints and celestial (2026-11-28):** drawing the clues is the player's job again. The Draw button became a hint that unlocks after the first try, costs 10 points and shows as 💡 in the share card; no tutorial day. Two celestial templates are in the weekly rotation: latitude by noon sun or Polaris crossed with a bearing (Wed) and a three-star intercept fix on an ocean plotting sheet (Sat). This brings parts of Phase 2 forward in simplified form (pre-reduced sights; the sextant view, almanac and sight reduction are still Phase 2).

**Progress (2026-11-28):** a first playable vertical slice of the daily exists. It covers, fully or in part: 1A.1 keyed noise (done), 1A.2 challenge format (done; versioned JSON, validation through the reference solver, no separate JSON schema yet), 1A.3 answer engine (position, direction, distance; "decision" still open), 1A.4 snapshot challenges (passages still open), 1A.5 kit system (done; conditions only as labels), 1B.1 mobile layout, 1B.2 pinch zoom (loupe and nudge still open), 1B.5 kit-driven tool tray, 1B.6 answer inputs (degree dial still open), 1C.1–1C.3, 1C.4 share text with Web Share API and clipboard (Open Graph image still open), 1C.5–1C.7, 1D.1 generator CLI, 1D.2 reference solver, 1D.3 three of eight templates (DR from the log, bearing fix, doubling the angle), 1D.4 weekday scheduling (difficulty estimator still open), 1D.5 a development-only preview route instead of a review page. 60 puzzles are generated in `public/daily/`.

Five work streams. 1A and 1B can partly run in parallel; 1D needs 1A.

**1A: Challenge Engine (≈ 5 weeks)**

| #    | Task                                                                                                                   | Est. |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | ---- |
| 1A.1 | Keyed noise: replace sequential RNG noise; tests that action order doesn't change readings                             | 3 d  |
| 1A.2 | Challenge format: JSON schema (situation, kit, conditions, tasks, truth, solution), engine version, loader, validation | 4 d  |
| 1A.3 | Answer types (position, direction, distance/time, value, decision), tolerance scoring, score curve, rating bands       | 4 d  |
| 1A.4 | Challenge session: snapshot and short passage (observation slots, observation budget)                                  | 4 d  |
| 1A.5 | Kit system: items, capabilities, rules; conditions (haze, overcast, sea state)                                         | 3 d  |
| 1A.6 | Tide model and two more fictional regions (tidal estuary, archipelago)                                                 | 5 d  |
| 1A.7 | Cross-browser determinism test: same puzzle, same readings and scores in Chrome, Firefox, Safari                       | 1 d  |

**1B: Mobile Chart & Tools (≈ 5 weeks)**

| #    | Task                                                                                          | Est. |
| ---- | --------------------------------------------------------------------------------------------- | ---- |
| 1B.1 | Mobile-first daily layout: chart, briefing card, tool tray, answer bar                        | 3 d  |
| 1B.2 | Touch: pinch zoom, pan, magnifier loupe, nudge controls                                       | 4 d  |
| 1B.3 | Portland-style plotter and parallel rulers                                                    | 4 d  |
| 1B.4 | Dividers and drawing compass                                                                  | 3 d  |
| 1B.5 | Kit-driven tool tray with greyed-out missing items                                            | 1 d  |
| 1B.6 | Answer inputs: tap a position, degree dial, number field, choices; confirm step               | 3 d  |
| 1B.7 | Chart features: soundings, depth contours, lights with characteristics, buoys, tidal diamonds | 5 d  |

**1C: Daily Product (≈ 3 weeks)**

| #    | Task                                                                          | Est. |
| ---- | ----------------------------------------------------------------------------- | ---- |
| 1C.1 | Puzzle number from local date, fetch puzzle file, countdown to the next one   | 2 d  |
| 1C.2 | Local progress, one scored attempt per day, resume after reload               | 2 d  |
| 1C.3 | Reveal per task, debrief, expert walkthrough                                  | 4 d  |
| 1C.4 | Share card: text builder, Web Share API, clipboard fallback, Open Graph image | 3 d  |
| 1C.5 | Local stats and streaks                                                       | 2 d  |
| 1C.6 | Archive and practice mode                                                     | 2 d  |
| 1C.7 | How to play, first-time help                                                  | 2 d  |

**1D: Puzzle Pipeline & Content (≈ 5 weeks)**

| #    | Task                                                                                                                         | Est. |
| ---- | ---------------------------------------------------------------------------------------------------------------------------- | ---- |
| 1D.1 | Generator CLI: template + seed → puzzle file with truth and pre-computed readings                                            | 4 d  |
| 1D.2 | Reference solver framework + validation (solvable with the kit, within tolerance)                                            | 5 d  |
| 1D.3 | 8 templates: DR, EP, course to steer, compass conversion, bearing fix, running fix, doubling the angle, light identification | 8 d  |
| 1D.4 | Difficulty estimator and weekday scheduling                                                                                  | 2 d  |
| 1D.5 | Review page: play, tweak, approve                                                                                            | 3 d  |
| 1D.6 | Publish job (scheduled CI), alert when fewer than 14 puzzles are queued                                                      | 2 d  |
| 1D.7 | Produce and review 60 puzzles                                                                                                | 4 d  |

**1E: Launch (≈ 2 weeks, incl. beta)**

| #    | Task                                                                     | Est. |
| ---- | ------------------------------------------------------------------------ | ---- |
| 1E.1 | PWA: install, offline caching of today's puzzle                          | 2 d  |
| 1E.2 | Cookie-free analytics (plays, completion, shares), privacy page, imprint | 2 d  |
| 1E.3 | Closed beta: 2 weeks, 20–30 players incl. sailors and newcomers          | 5 d  |
| 1E.4 | Name and domain decision, soft launch (friends, sailing forums)          | 1 d  |

**M1 exit criteria:** The concept's MVP scope (concept.md §17) is complete. The beta meets the retention, share and newcomer goals from section 1 or the gaps are understood. 60 puzzles approved, publishing automated.

---

### Phase 2: Celestial Dailies (12 weeks)

| #    | Task                                                                                 | Est. |
| ---- | ------------------------------------------------------------------------------------ | ---- |
| 2.1  | Ephemeris library integration, navigational star catalogue (57 + Polaris)            | 3 d  |
| 2.2  | Almanac generator: daily pages (GHA, Dec, SHA, corrections) as diegetic UI           | 6 d  |
| 2.3  | **Validation suite** against published almanac values and worked examples            | 4 d  |
| 2.4  | Altitude correction pipeline (IE, dip, refraction, SD, HP) with step-by-step display | 4 d  |
| 2.5  | Sight reduction: formula and table emulation, intercept, LOP plotting                | 5 d  |
| 2.6  | Sky view (2.5D) and sextant interaction for passage dailies                          | 8 d  |
| 2.7  | Chronometer with error and rate                                                      | 1 d  |
| 2.8  | Ocean regions (plotting sheets)                                                      | 2 d  |
| 2.9  | Templates + solvers: noon sight, longitude by noon, Polaris, sun line + DR, star fix | 8 d  |
| 2.10 | Saturday rotation, 30 celestial puzzles reviewed                                     | 3 d  |
| 2.11 | Playtest with celestial navigators & polish                                          | 5 d  |

**M2 exit criteria:** Saturdays run celestial puzzles. Every correction step is verified against reference values. Celestial navigators in the playtest rate them "authentic".

---

### Phase 3: Community (8 weeks)

| #   | Task                                                                            | Est. |
| --- | ------------------------------------------------------------------------------- | ---- |
| 3.1 | Backend choice (Supabase vs. Node + Postgres), hosting and cost check           | 2 d  |
| 3.2 | Anonymous result submission; truth moves to the server, reveal after submission | 4 d  |
| 3.3 | Server-side verification with the shared core                                   | 3 d  |
| 3.4 | Global stats: distribution, percentile, "most common mistake today"             | 4 d  |
| 3.5 | Groups / private leagues via invite link                                        | 4 d  |
| 3.6 | Optional account for streak sync across devices; privacy policy and GDPR basics | 4 d  |
| 3.7 | Load test, monitoring, error tracking                                           | 2 d  |
| 3.8 | Playtest & rollout                                                              | 3 d  |

**M3 exit criteria:** Global stats work for 2 weeks without manual intervention. Faked results are rejected. The daily keeps working if the backend is down (falls back to local-only).

---

### Phase 4: Depth → 1.0 (14 weeks)

| #    | Task                                                                                     | Est. |
| ---- | ---------------------------------------------------------------------------------------- | ---- |
| 4.1  | Academy: lessons for every daily template, linked from the walkthroughs (concept.md §11) | 10 d |
| 4.2  | Campaign voyages Acts I–IV on the `Voyage` engine, deck view in 3D                       | 15 d |
| 4.3  | Mistake detector with links to lessons                                                   | 4 d  |
| 4.4  | Assists for archive, Academy and voyages                                                 | 3 d  |
| 4.5  | Exam mode                                                                                | 4 d  |
| 4.6  | More daily templates: soundings, clearing lines, bad observation, combined LOPs          | 5 d  |
| 4.7  | Audio, art polish, share-card themes                                                     | 4 d  |
| 4.8  | Accessibility pass (concept.md §15)                                                      | 3 d  |
| 4.9  | i18n + German translation (including share card)                                         | 3 d  |
| 4.10 | Beta, bug fixing, release                                                                | 8 d  |

**M4 exit criteria:** Academy and campaign are completable, accessibility checklist fulfilled, no blocker bugs.

---

### Phase 5: Expansion (2028+, prioritised by player feedback)

- Historical challenges and voyages (lunar distances, period instruments)
- Real regions from open data (Natural Earth, OSM, GEBCO)
- Classroom mode (teacher assigns dailies and voyages)
- Async races with shared weather
- Scenario editor and community puzzles
- Radar / RDF instruments
- Spin-offs: aviation, land orienteering

---

## 6. Dependencies (Critical Path)

```
Keyed noise ─► Challenge format ─► Answer engine & session ─┬─► Generator ─► Solver ─► Templates ─► 60 puzzles ─► M1
                                                            │
Mobile layout ─► Touch tools ─► Kit-driven tool tray ───────┴─► Daily product (reveal, share, stats) ─────────────► M1

Ephemeris ─► Almanac + validation ─► Sight reduction ─► Celestial templates + solvers ─► M2

Shared deterministic core ─► Server verification (P3)
```

- **Keyed noise and the challenge format** come first: everything in the pipeline and the client depends on them.
- **Touch plotting** is the biggest UX risk, so 1B starts at the same time as 1A.
- **Content is on the critical path.** The pipeline (1D) must be ready about 6 weeks before launch to build the 60-puzzle buffer.

---

## 7. Risk Register

| Risk                                              | Probability | Impact | Mitigation                                                                                             |
| ------------------------------------------------- | ----------- | ------ | ------------------------------------------------------------------------------------------------------ |
| A broken or unsolvable daily goes out to everyone | Medium      | High   | Reference solver on every puzzle, review page, 30-day buffer, hot-fix by replacing one file            |
| Dailies feel repetitive                           | Medium      | High   | Weekly rhythm, varying kit and conditions, 8+ templates at launch, 3 regions, new templates each phase |
| Too hard for newcomers                            | High        | High   | Easy Mondays, generous tolerances, first-time help, newcomers in every playtest                        |
| Plotting on phones is fiddly                      | High        | High   | Spike in 0.12, loupe and nudge controls, number input as an alternative, phone tests from day one      |
| Readings differ between devices                   | Low         | High   | Pre-computed readings and fixed observation slots, cross-browser determinism test (1A.7)               |
| Spoilers and cheating (truth in static files)     | Medium      | Low    | Accepted for launch; truth moves to the server in Phase 3                                              |
| Daily operations overwhelm a part-time developer  | Medium      | Medium | Automated publishing, buffer alerts, batch puzzle review sessions                                      |
| Maths errors damage credibility                   | Medium      | High   | Tests against reference values, instructor review before M1 and M2                                     |
| Scope creep                                       | High        | Medium | Daily first; voyages and campaign strictly in Phase 4                                                  |

---

## 8. Working Method

- **Iterations:** 2-week blocks, each ending in a playable build (preview deploy).
- **Board:** GitHub Issues + Projects, one issue per task ID (e.g. `1A.2`), labels by phase and work stream.
- **Branching:** `main` is always deployable. Feature branches + PRs, CI must pass (lint, typecheck, tests).
- **Definition of Done:** works in the preview build on a phone and on desktop, has unit tests (core/solver) or a manual test note (UI), no new lint errors.
- **Content Definition of Done:** a puzzle is approved only if the reference solver passes, a human has played it once, and the walkthrough reads well.
- **Playtests:** at least one round per phase with sailors and newcomers; from Phase 1 on, a standing group of beta players who play the daily every day.
- **Reviews:** at the end of each phase, update this plan (estimates vs. actual).

---

## 9. Next Steps

1. Run the Phase 0 playtest (0.10, 0.11) with the daily slice on phones.
2. Implement keyed noise (1A.1) and draft the challenge JSON schema (1A.2), including one example puzzle by hand.
3. Decide the open concept questions: local date vs. UTC, hard mode, hints (concept.md §19).
4. Pick a short name and check domain availability for the daily.
5. Recruit a beta group of 20–30 players, mixing sailors and newcomers.
6. Contact a sailing school or navigation instructor about a correctness review (before M1).
