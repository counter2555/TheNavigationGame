# The Navigation Game: Concept

> **Working title:** _The Navigation Game_ (alternatives: _Fix_, _No GPS_, _Plotted_)
> **Platform:** Web browser (desktop first, tablet second, phone for small challenges)
> **Genre:** Simulation / puzzle / skill trainer
> **Status:** Concept draft, 2026-11-28

---

## 1. Pitch

**You're on a ship with no GPS. You have a chart, a compass, a log, a clock, a sextant and your own head. Find out where you are, then get where you're going.**

_The Navigation Game_ is a browser game about the old craft of finding your way at sea. Players plan voyages, keep a dead-reckoning plot, take bearings on landmarks, shoot the sun and stars with a sextant, and work out their position on an interactive chart table. The simulation always knows the ship's true position. The player only ever sees what a real navigator would see. Every fix is scored on how close it lands to the truth.

It should feel like a mix of a puzzle game and a flight simulator: hard but fair, satisfying to master, and good enough as a teaching tool that sailing schools would want to use it.

---

## 2. Design Pillars

1. **Authentic, not arcade.** The methods, corrections and tables are the real ones. A skill learned in the game works on a real boat.
2. **The truth is hidden, the feedback is honest.** The game never shows the true position while you're navigating. After each leg, a debrief shows your plot laid over reality, and the gap between them is the lesson.
3. **Learnable in layers.** You can start with "steer 090° for 2 hours at 6 knots, where are you?" and end with a three-star twilight fix with chronometer error and an unknown current. Assist levels let beginners skip the arithmetic and focus on the concepts.
4. **Tactile tools.** Dividers, parallel rulers, a plotter and a pencil on a paper-style chart. Working the plot is the gameplay, not a menu.
5. **Errors compound.** Small mistakes like a wrong variation sign, a forgotten leeway angle or a misread clock add up over time. Good navigators cross-check, and the game rewards that.

---

## 3. Target Audience

| Segment                                                                   | Motivation                                                   | What they need                                        |
| ------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| **Sailors and sailing students** (RYA, ASA, USPS, yachtmaster candidates) | Practise for exams, keep skills sharp                        | Realistic chartwork, exam-style tasks, printable logs |
| **Puzzle and sim fans**                                                   | A deep, systemic challenge                                   | Clear progression, scores, daily challenges           |
| **History and exploration fans**                                          | Navigate like Cook, Bligh or Shackleton's Worsley            | Historical scenarios, period instruments              |
| **Teachers and schools**                                                  | Teach geometry, trigonometry and astronomy in a hands-on way | Classroom mode, assignments, assist levels            |

---

## 4. Core Gameplay Loop

```
 ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐    ┌─────────────┐
 │  BRIEFING    │ →  │  PASSAGE     │ →  │  NAVIGATE        │ →  │  DEBRIEF    │
 │ voyage, ship,│    │  PLANNING    │    │ steer, observe,  │    │ plot vs.    │
 │ instruments, │    │ courses,     │    │ plot DR, take    │    │ truth,      │
 │ weather      │    │ tides, dangers│   │ fixes, adjust    │    │ score, rank │
 └──────────────┘    └──────────────┘    └──────────────────┘    └─────────────┘
                                              ↑        │
                                              └────────┘
                                      (each watch/leg repeats)
```

1. **Briefing:** Departure point, destination, ship (speed, leeway, compass deviation card), instruments on board, almanac date, weather forecast.
2. **Passage planning:** Draw the intended track, work out the course to steer against the expected current, mark clearing lines and danger bearings, and pick waypoints and landfall marks.
3. **Navigate (the main phase):** Time runs in compressed watches. The player:
   - sets the course and speed for the helm,
   - keeps the log (time, compass course, log reading, weather),
   - advances the DR and EP on the chart,
   - takes observations when conditions allow (bearings, sights, soundings),
   - turns observations into lines of position and fixes,
   - corrects course based on the fix.
4. **Debrief:** The true track appears over the player's plot. The game shows the error at every fix, the source of each error (current, leeway, steering, mistakes), the score, and a "what an expert would have done" replay.

---

## 5. Navigation Disciplines (Skill Modules)

Each discipline is its own module with tutorials, drills and graded challenges. The campaign mixes them together.

### 5.1 Dead Reckoning (DR) and Estimated Position (EP)

- **Speed × time = distance** and the 3-minute rule (in 3 minutes a ship covers its speed in knots × 100 metres).
- **Compass conversions:** True ↔ Magnetic ↔ Compass, using variation (from the chart's compass rose, which changes by year) and deviation (from the ship's deviation card, which changes by heading).
- **Leeway:** The ship drifts downwind of its heading by a wind-dependent angle.
- **Set and drift:** Tidal stream and ocean current vectors, from tidal diamonds, tidal atlases or pilot charts.
- **Course to steer (CTS):** The vector triangle that cancels out a known current.
- **Gameplay twist:** The hidden simulation adds realistic noise, such as helmsman wander, log calibration error (for example the log over-reads by 4%), and currents that differ from the forecast. The player's DR drifts away from the truth, which is exactly why fixes are needed.

### 5.2 Coastal Navigation and Pilotage

- **Visual bearings** with a hand-bearing compass, taken from a first-person deck view with binoculars.
- **Cross bearings / three-point fix:** The "cocked hat" triangle shows how good the fix is. Players learn to choose marks about 60–120° apart.
- **Transits (ranges):** Two objects lining up give a perfect line of position. Players can also use transits to check compass deviation.
- **Running fix:** Carry a single earlier bearing forward by the run between sights.
- **Doubling the angle on the bow** and the **four-point bearing** (45°/90°) for distance off.
- **Distance off by vertical sextant angle** (lighthouse height) and **dipping distance** of lights.
- **Light identification:** Read light characteristics (Fl(3) 15s, Oc WR 6s, Iso…) from the chart and match them to what you see at night.
- **Depth contours:** Echo-sounder or lead-line readings matched against charted depths (a "line of soundings").
- **Clearing lines and danger bearings:** Stay safe without knowing your exact position.
- **Radar ranges and bearings** (unlockable modern-era instrument).

### 5.3 Celestial Navigation

The flagship module, and the part that makes the game stand out.

- **Sextant view:** An interactive first-person view. Bring the body down to the horizon, rock the sextant to find the perpendicular, fine-tune with the micrometer drum, and hit "mark" to record the chronometer time.
- **Sight reduction pipeline:** Every step is visible and can optionally be done by hand:
  1. Sextant altitude (Hs)
  2. Index error → **Dip** (height of eye) → Apparent altitude (Ha)
  3. Refraction, semi-diameter, parallax → **Observed altitude (Ho)**
  4. Look up GHA and declination in the **Nautical Almanac** (generated in-game for the scenario's date)
  5. Choose an assumed position, then compute or look up **Hc and Zn** (sight reduction tables, or the formula)
  6. **Intercept** (Ho − Hc, toward or away) → plot the **line of position**
- **Special sights:**
  - **Noon sight (meridian passage):** Latitude without tables, and longitude from the time of local noon.
  - **Polaris:** Latitude in the northern hemisphere.
  - **Twilight star fixes:** Three to five stars, with a star finder or planisphere to pick bodies. Only possible in the short window when both stars and horizon are visible.
  - **Sun-run-sun:** A morning sun line advanced to the noon latitude.
  - **Moon and planets** at advanced levels.
- **Time is position:** Chronometer error and rate matter (4 seconds of clock error ≈ 1 nautical mile at the equator). Historical scenarios can include **lunar distances** for longitude without a chronometer.
- **Weather gating:** Overcast skies, hazy horizons and heavy seas cut down sight opportunities or make them less accurate. Players must grab their chances when they come.

### 5.4 Cross-Referencing and Position Confidence

The meta-skill that connects everything else.

- Combine **different types of LOP**: a sun line plus a depth contour, a radar range plus a visual bearing, a star line plus a running fix.
- **Position confidence:** The player draws a confidence circle or ellipse around each fix. Scoring rewards being both **accurate** (close to the truth) and **calibrated** (the circle actually contains the truth and isn't excessively large).
- **Spotting inconsistencies:** Some scenarios plant faulty data, such as a misidentified lighthouse, a compass near a ferrous object, a stopped chronometer or a charted buoy moved off station. Experts catch the outlier.
- **Decision points:** "Your fixes disagree by 4 nm and night is falling near a reef. Heave to, stand off, or press on?"

### 5.5 Environmental and Traditional Navigation (later expansion)

- Swell direction, cloud formations over islands, bird flight paths, water colour, smell of land.
- **Polynesian wayfinding scenario:** A star compass and rising and setting points of stars. This needs careful, respectful treatment with cultural consultation.
- **Latitude sailing:** How ships crossed oceans before reliable longitude: sail to the right latitude, then run east or west along it.

### 5.6 Possible Spin-off Domains

The same engine of hidden truth plus noisy observations could later support:

- **Aviation:** VFR pilotage, wind triangle, VOR/NDB radials.
- **Land orienteering:** Topo maps, resection with a compass, pacing.

---

## 6. Game Modes

| Mode                                | Description                                                                                                                                                                                        |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Academy**                         | Guided lessons per discipline. Short, single-concept drills with instant feedback ("Plot this bearing", "Correct this altitude").                                                                  |
| **Voyages (Campaign)**              | A connected career from harbour skipper to ocean navigator. Each voyage is a hand-designed scenario with a story hook (delivery trip, rescue, race, historical passage).                           |
| **Daily Fix**                       | One shared puzzle per day, about 5–10 minutes (for example "Here are two star sights and a DR; find the fix"). Global leaderboard ranked by miles of error. Easy to share ("I was 0.8 nm off 🧭"). |
| **Sandbox / Free Passage**          | Choose any region, date, ship and instruments. Good for exam practice.                                                                                                                             |
| **Exam Mode**                       | Timed papers in the style of real certifications (Day Skipper, Coastal Skipper, Yachtmaster Ocean). Results are generic and not affiliated with any certifying body.                               |
| **Historical Voyages**              | Period-accurate instruments and charts, inspired by real passages: open-boat journeys, early chronometer trials, a wartime convoy with radio silence.                                              |
| **Race (async multiplayer, later)** | Everyone sails the same ocean race with the same weather. The navigator with the best routing and most accurate positioning wins.                                                                  |
| **Classroom**                       | A teacher creates a class, assigns scenarios and sees results. Assist levels are locked by the teacher.                                                                                            |

---

## 7. The Interface

### 7.1 The Chart Table (main screen)

- A paper-style nautical chart with depth soundings, contours, lights, buoys, compass roses, latitude and longitude scales, and tidal diamonds.
- **Tools (drag and drop, with snapping assists that can be turned off):**
  - Pencil (lines, labels, DR/EP/fix symbols: `○ fix`, `△ EP`, `+ DR`)
  - Eraser
  - Parallel rulers / Portland-style plotter (rotate, walk across the chart, read the angle on the rose)
  - Dividers (measure distance against the latitude scale)
  - Compass for drawing range circles
  - Protractor for marking bearings on objects
- Pan and zoom, plus a **chart scale switch** (overview chart ↔ harbour plan).

### 7.2 The Deck View

- A first-person 3D view from the cockpit or bridge: horizon, sea state, coastline silhouettes, lights at night, the sky with accurate stars, sun, moon and planets.
- **Hand-bearing compass** overlay with a slight wobble you have to steady.
- **Binoculars** to identify marks.
- **Sextant** mode (see 5.3).

### 7.3 Instruments Panel

Steering compass, log/speedometer (with trip distance), chronometer or ship's clock, echo sounder or lead line, barometer, wind indicator, and later radar and RDF. Which instruments are available depends on the scenario era and difficulty. Instruments can fail.

### 7.4 Logbook

A structured table: time, course (C/M/T), log reading, speed, wind, weather, barometer, remarks. The player fills it in. Autofill is an assist option. The logbook feeds into scoring and can be exported as PDF.

### 7.5 Reference Library

In-game Nautical Almanac pages (generated for the scenario date), sight reduction tables, a light list, tidal tables and atlases, the deviation card, a star finder and a glossary. All of it is diegetic: it looks and works like the real books.

---

## 8. Simulation Model

### 8.1 Truth vs. Perception

```
TRUE STATE (hidden)                 PERCEIVED STATE (player)
- true position, heading, SOG/COG   - compass reading (+ deviation, + noise)
- real current & wind field         - log reading (+ calibration error)
- actual time                       - chronometer (+ error, + rate)
- real sky (ephemeris)              - sextant reading (+ index error, + hand shake)
                                    - bearing reading (+ observation noise)
```

The simulation integrates true motion step by step. Every instrument is a function of the true state plus systematic error plus random noise. Difficulty controls the size of the errors and whether they are disclosed.

### 8.2 World Data

- **Fictional archipelagos** for Academy and early campaign: hand-designed for learning, with no real-world chart licensing issues.
- **Real regions** for later play: coastlines from open data (Natural Earth, OpenStreetMap coastlines, GEBCO bathymetry), turned into a stylised chart. Clearly labelled **"Not for navigation."**
- **Tides and currents:** A simplified harmonic model for fictional areas. Real areas use approximate models based on public data.
- **Weather:** Scripted per scenario (fronts, fog banks, cloud cover timelines), with optional seeded procedural variation.

### 8.3 Astronomy

- Accurate positions for the sun, moon, planets and the 57 navigational stars plus Polaris, for any date (based on an open-source ephemeris library).
- The game generates almanac pages from the same model, so hand calculation and the simulated sky always agree.
- Refraction and dip are modelled, so low-altitude sights are realistically less reliable.

### 8.4 Time

- Watches are time-compressed (for example 4 hours pass in about 2 minutes, or skip straight to the next event).
- Real-time stretches for observations (taking a sight, timing a light) and for tense pilotage near hazards.
- Optional "pause to plot" (casual) vs. "the clock keeps running" (hardcore).

---

## 9. Scoring and Feedback

| Metric            | How it's measured                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| **Fix accuracy**  | Distance (nm) between each declared fix and the true position at that time                        |
| **Calibration**   | Whether the truth falls inside the declared confidence radius, with a penalty for oversized radii |
| **DR discipline** | Regular DR/EP updates and a complete log                                                          |
| **Safety**        | Hard fail on grounding. Penalties for crossing clearing lines or danger areas                     |
| **Efficiency**    | Distance sailed vs. the ideal route, and time to destination                                      |
| **Landfall**      | Did you sight the expected landmark when and where you predicted?                                 |

- **Debrief replay:** A timeline scrubber showing the true track, the DR track, and each fix with error vectors. Error attribution ("62% of your error came from the unaccounted 1.2 kn current").
- **Ratings:** Per voyage (★–★★★), per discipline (proficiency level), and an overall navigator rank (_Deckhand → Mate → Navigator → Master Navigator_).
- **Mistake detector:** Flags common slips, such as variation applied with the wrong sign, a dip correction with the wrong sign, a missed date-line crossing, or AM/PM GMT confusion. Each flag links to the relevant Academy lesson.

---

## 10. Difficulty and Assist Levels

The assists are independent toggles, so the game can serve both beginners and experts:

| Assist             | Off (hardcore)              | On (assisted)                                           |
| ------------------ | --------------------------- | ------------------------------------------------------- |
| Arithmetic         | Do all corrections by hand  | The game computes the corrections and shows the working |
| Sight reduction    | Tables and formula by hand  | Hc/Zn computed automatically                            |
| Plotting snap      | Freehand                    | Tools snap to angles and marks                          |
| Compass conversion | Manual T/M/C                | Auto-converted readings                                 |
| Instrument errors  | Unknown, must be discovered | Disclosed in briefing                                   |
| Current info       | Must be inferred from fixes | Shown on chart                                          |
| Time pressure      | Clock runs while plotting   | Pause while plotting                                    |

The score multiplier goes up with each assist that is turned off.

---

## 11. Progression and Curriculum (Campaign Outline)

**Act I: The Harbour (coastal basics)**

1. Reading the chart: lat/long, distance, the compass rose
2. Your first DR: a straight line out of the bay
3. Variation and deviation: why your compass is lying
4. Three-bearing fix: the cocked hat
5. Night lights: identify the lighthouse
6. Tidal stream: the course to steer

**Act II: The Coast (intermediate pilotage)** 7. Running fix along a featureless shore 8. Fog passage with a line of soundings 9. Clearing lines into a rocky anchorage 10. Doubling the angle on the bow 11. An instrument failure scenario: the log breaks

**Act III: Offshore (celestial)** 12. The sextant: index error, dip, the noon sight 13. Polaris for latitude 14. Sun-run-sun 15. Twilight three-star fix 16. Multi-day ocean passage with intermittent cloud

**Act IV: Mastery (cross-referencing under pressure)** 17. Conflicting fixes: one lighthouse is misidentified 18. Unknown current: work out set and drift from successive fixes 19. Chronometer error discovered mid-ocean 20. Final exam voyage: an ocean crossing ending in a night landfall on a reef-fringed island

**Bonus: Historical Voyages**, unlocked by rank.

---

## 12. Example Scenario Walkthrough

**"Fog on the Shoals" (Act II, Voyage 8)**

- _Briefing:_ Deliver a 10 m sloop from Port Merrow to Gull Haven, 18 nm NE, by 18:00. Forecast: visibility dropping to under 0.5 nm after noon. Instruments: steering compass, log, echo sounder, hand-bearing compass. A 1.5 kn tidal stream is setting SW, turning NE at 14:00.
- _Planning:_ The player works out the course to steer for the first leg against the ebb and spots a distinctive 20 m depth contour, a deep channel running NE, that can be followed in fog.
- _Play:_ For the first two hours the player takes clear-weather bearings on two headlands and a church spire and gets a solid fix. Then the fog rolls in. From here on the player relies on DR with the changing tidal stream, recording soundings every 15 minutes. At 15:20 the sounder shows 8 m where the DR suggests 20 m, so the player must realise they've been set inshore, alter course, and pick up the contour again. A foghorn (Horn(2) 30s) gives one rough bearing near the entrance.
- _Debrief:_ The true track shows the actual stream was 0.4 kn stronger than predicted. The player's fixes were 0.3 nm, 1.1 nm and 0.4 nm off. ★★☆. The tip: "A transit of the beacon and the water tower at 12:40 could have checked your deviation."

---

## 13. Technology Concept

| Layer             | Proposal                                                                                                         | Notes                                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Language          | **TypeScript** throughout                                                                                        | One language for simulation and UI. The simulation core is shared with the backend for score validation      |
| UI framework      | React or Svelte                                                                                                  | Panels, logbook, menus, almanac                                                                              |
| Chart rendering   | **SVG or Canvas 2D** (custom), possibly PixiJS                                                                   | Full control over the paper-chart look and plotting tools. Mercator projection with accurate lat/long scales |
| Deck and sky view | **Three.js**                                                                                                     | Horizon, sea shader, coastline silhouettes, starfield, sextant overlay                                       |
| Astronomy         | An open-source ephemeris library (e.g. _astronomy-engine_, MIT) + Hipparcos subset for navigational stars        | Also used to generate almanac pages                                                                          |
| Geodesy           | Great-circle / rhumb-line maths, small in-house module                                                           | Mercator sailing, plane sailing, intercept method                                                            |
| Simulation        | Deterministic, seeded, fixed-timestep core with no DOM dependencies                                              | Lets the server re-run and verify scores, and makes Daily Fix replays reproducible                           |
| Persistence       | LocalStorage/IndexedDB for offline play. Optional account backend (e.g. Supabase or Postgres + a small Node API) | Progress sync, leaderboards, classroom mode                                                                  |
| Delivery          | Static hosting + **PWA**                                                                                         | Works offline on a boat                                                                                      |
| Testing           | Unit tests against published worked examples (almanac and sight-reduction examples)                              | Correctness is the brand                                                                                     |

**Architecture sketch**

```
┌─────────────────────────── Browser ───────────────────────────┐
│  UI (React/Svelte)  ── Chart Table (SVG/Canvas) ── Deck (Three) │
│            │                    │                     │         │
│            └──────── Game State Store ────────────────┘         │
│                              │                                  │
│   ┌──────────────── Simulation Core (pure TS) ───────────────┐  │
│   │ World/Chart │ Vessel dynamics │ Tide/Current │ Weather    │  │
│   │ Ephemeris   │ Instruments (truth → noisy readings)        │  │
│   │ Scoring     │ Scenario scripting                          │  │
│   └───────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬──────────────────────────────────┘
                               │ (optional)
                 ┌─────────────┴─────────────┐
                 │  Backend: accounts, daily │
                 │  seeds, leaderboards,     │
                 │  score verification       │
                 └───────────────────────────┘
```

**Scenario format:** Declarative JSON/YAML, with the region, start state, ship profile, instrument error profiles, weather timeline, scripted events, objectives and scoring weights. This makes it easy to add community or teacher-made scenarios later.

---

## 14. Art and Audio Direction

- **Chart table:** A warm, tactile look. Cream paper, fine linework, chart-symbol fonts, pencil marks that look hand-drawn, coffee-cup rings as a nod to real chart tables.
- **Deck view:** Calm, stylised realism with a low-poly coast, soft atmospheric fog, and accurate night skies that are a pleasure to look at.
- **UI:** Brass and teak accents used sparingly. Readability comes first, with dark mode as "red night light", which also protects night vision.
- **Audio:** Waves, rigging creaks, the chronometer ticking, foghorns and bell buoys (each one identifiable, and useful in gameplay), and the scratch of pencil on paper.

---

## 15. Accessibility

- Every number in the deck view is also available as text (for example "Bearing to the lighthouse: 047° C").
- Colour-blind-safe chart palettes, with light sectors marked by both colour and pattern.
- Adjustable time pressure, and keyboard shortcuts for all plotting tools.
- Scalable fonts in the logbook and almanac.

---

## 16. Monetisation Options (to be decided)

- **Free core + premium:** Academy and Daily Fix free. Campaign, historical voyages and real regions as a one-time purchase.
- **Education licence** for schools and sailing clubs (classroom dashboard).
- No pay-to-win and no ads during voyages.

---

## 17. MVP Scope

The goal of the MVP is to prove the core idea: navigating against a hidden truth is fun.

**In:**

- One fictional coastal region (about 40 × 40 nm) with lights, buoys, depth contours and simple tides
- Chart table with pencil, parallel rule/plotter, dividers and eraser
- Deck view (2.5D is fine) with hand-bearing compass and binoculars
- DR, EP, cross-bearing fix, running fix, soundings
- Logbook (manual entry)
- 6 Academy lessons + 3 voyages
- Debrief with true-track overlay and error scoring
- Local save only

**Out (post-MVP):** celestial navigation, real regions, accounts and leaderboards, radar, multiplayer, classroom mode.

## 18. Roadmap

| Phase                       | Content                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **0: Prototype**            | Simulation core + bare chart + DR + one bearing fix. Paper-prototype the tools for feel                    |
| **1: Coastal MVP**          | Section 17                                                                                                 |
| **2: Celestial**            | Sextant view, ephemeris, almanac generator, sight reduction, noon/Polaris/star sights, first ocean passage |
| **3: Daily Fix & Accounts** | Seeded daily puzzle, leaderboard, server-side score verification                                           |
| **4: Campaign Complete**    | Acts I–IV, mistake detector, assist matrix, exam mode                                                      |
| **5: Expansion**            | Historical voyages, real regions, classroom mode, async races, scenario editor                             |

---

## 19. Risks and Open Questions

- **Steep learning curve.** Mitigation: the assist matrix, very short Academy drills, and a playable "story-first" casual path.
- **Plotting precision on a touch screen.** The plotting tools need careful UX (magnifier loupe, nudge controls, snapping). Prototype this early.
- **Correctness.** One wrong sign in a correction ruins credibility. Validate against published worked examples, and consider review by navigation instructors.
- **Chart data licensing** for real regions. Use only open data and a stylised rendering. Never imitate official hydrographic charts or branding.
- **Session length.** Ocean passages take days. Use time compression, events, and "skip to next observation window" to keep play sessions at 10–30 minutes.
- **Open questions:**
  - 2D-only deck view for the MVP, or 3D from the start?
  - How much hand arithmetic should be required at the default difficulty?
  - Should Daily Fix be coastal, celestial, or alternate between them?
  - Partner with a sailing school early for curriculum validation?

---

## 20. Glossary (quick reference)

| Term             | Meaning                                                                              |
| ---------------- | ------------------------------------------------------------------------------------ |
| **DR**           | Dead reckoning: position from course and distance run only                           |
| **EP**           | Estimated position: DR corrected for leeway and current                              |
| **Fix**          | A position found from two or more independent lines of position                      |
| **LOP**          | Line of position: a line somewhere along which the ship is known to be               |
| **Cocked hat**   | The small triangle formed by three imperfect bearing lines                           |
| **Set / Drift**  | Direction / speed of the current                                                     |
| **Leeway**       | Sideways drift caused by wind                                                        |
| **Variation**    | Angle between true and magnetic north (depends on place and year)                    |
| **Deviation**    | Compass error caused by the ship itself (depends on heading)                         |
| **Hs / Ho / Hc** | Sextant altitude / observed (corrected) altitude / computed altitude                 |
| **GHA / Dec**    | Celestial body's "longitude" (westward) / "latitude" on the celestial sphere         |
| **Intercept**    | Ho − Hc. How far toward or away from the body the LOP lies from the assumed position |
| **Transit**      | Two charted objects in line, giving a precise LOP                                    |
