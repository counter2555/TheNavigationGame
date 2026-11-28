# The Navigation Game: Concept

> **Working title:** _The Navigation Game_. Name of the daily mode: _Daily Fix_ (alternatives: _Fix_, _No GPS_, _Plotted_)
> **Platform:** Web browser, **mobile first** for the daily challenge, desktop and tablet for longer voyages
> **Genre:** Daily puzzle / simulation / skill trainer
> **Status:** Concept draft, revised 2026-11-28: the daily challenge is now the core of the game

---

## 1. Pitch

**One position. One day. Everyone in the world gets the same ship, the same sea and the same instruments. No GPS. Where are you?**

_The Navigation Game_ is a browser game about the old craft of finding your way at sea. Its heart is the **Daily Fix**: a 5–10 minute navigation puzzle that is the same for every player on the same day, in the spirit of daily games like Wordle, Tradle or Catfishing. One day it's a dead-reckoning plot, the next a cross-bearing fix at dusk, then a noon sight in mid-ocean. Some days you have dividers and a plotter. Some days the dividers are "lost overboard" and you have to make do.

When you finish, you get a spoiler-free result you can paste into any messenger:

```
🧭 Daily Fix #142 · Sat ⚓⚓⚓⚓
☀️ Noon sight · 🧮 DR
🟩🟨🟩  0.9 nm
🧰 no dividers · ☁️ 1 sight
🔥 12
```

Behind it sits a real navigation simulation: the game always knows the ship's true position, but the player only sees what a real navigator would see. Every answer is scored on how close it lands to the truth. Longer voyages, an Academy and a campaign build on the same engine for players who want more than one puzzle a day.

---

## 2. Design Pillars

1. **Same sea for everyone.** Every player gets exactly the same challenge, tools and instrument readings on the same day. Comparing results is only fun if it's fair.
2. **Five minutes, every day.** A daily challenge fits into a coffee break on a phone. Depth comes from variety across days, not from length.
3. **Share without spoilers.** The result tells your friends how well you did, never where the ship was.
4. **Authentic, not arcade.** The methods, corrections and tables are the real ones. A skill learned in the game works on a real boat.
5. **The truth is hidden, the feedback is honest.** The true position is revealed only after you answer. The gap between your plot and reality is the lesson, and every daily ends with a short "how an expert solved it".
6. **Tactile tools.** Dividers, plotter and pencil on a paper-style chart. Working the plot is the gameplay, not a menu.

---

## 3. Target Audience

| Segment                                                                   | Motivation                                                   | What they need                                               |
| ------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| **Daily-puzzle players** (Wordle, Tradle, Catfishing crowd)               | A short, clever ritual and something to share in group chats | Fast start, clear rules, satisfying result card, streaks     |
| **Sailors and sailing students** (RYA, ASA, USPS, yachtmaster candidates) | Practise for exams, keep skills sharp                        | Realistic chartwork, real methods, varied daily drills       |
| **Puzzle and sim fans**                                                   | A deep, systemic challenge                                   | Hard days, longer voyages, no hand-holding                   |
| **History and exploration fans**                                          | Navigate like Cook, Bligh or Shackleton's Worsley            | Historical challenges and voyages, period instruments        |
| **Teachers and schools**                                                  | Teach geometry, trigonometry and astronomy hands-on          | The daily as a warm-up, classroom mode and assignments later |

The **primary** audience for the launch is the first group: curious people with no navigation background. Everything in the daily must be solvable by a newcomer who reads the in-game help, while sailors still find the hard days challenging.

---

## 4. The Daily Fix

### 4.0 Launch Format: Keep It Simple

Feedback on the first version: several tasks per day, compass conversions and a random kit were too much for newcomers. The daily therefore launches in a much simpler form, in the spirit of Tradle:

- **One question per day:** "Where is the ship at 10:20?" The answer is a tap on the chart.
- **Three tries.** After a miss the game shows how far off the mark was and in which direction the ship lies (⬆️ ↗️ ➡️ …).
- **Everything in degrees true.** No variation, no deviation card, no compass courses.
- **Clues in plain language** ("Skerrow Beacon bears 172°", "Sailed 215° for 4.0 nm", "Polaris stood 47°33.2′ above the horizon").
- **Players draw the lines themselves** with the pencil, which snaps to marks, line ends and whole degrees and shows direction and distance. Drawing the clue is the skill.
- **💡 Draw is a hint, not a shortcut.** It unlocks after the first try, puts one clue on the chart, costs 10 points and shows in the share card (e.g. 🟧🟩 0.6 nm · 💡3), so friends can see who had help. There is no tutorial day: every day starts unaided.
- **Full kit every day.** The pencil always shows angle and distance.
- **Five simple templates across the week:** dead reckoning from a known start (Mon: 2 legs, Fri: 3 legs), cross bearings (Tue: 3 marks, Sun: 2 marks in haze), latitude by noon sun or Polaris crossed with a bearing (Wed), bearing and distance by radar (Thu) and a three-star fix with the intercept method on an ocean plotting sheet (Sat). Celestial clues are pre-reduced (corrected altitudes, intercepts and azimuths), so the player works with simple formulas and lines rather than almanac tables.
- **Share card:** one square per try plus the final distance and any hints, e.g. 🟧🟩 0.4 nm · 💡1.

The richer design in the rest of this section (several tasks, magnetic and compass bearings, kit restrictions, celestial work) remains the plan for **harder days and a later "pro" mode**. The classic templates already exist in the code and are kept working by tests.

### 4.1 Daily Loop

```
 ┌─────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌─────────────┐
 │  OPEN       │ → │  BRIEFING    │ → │  SOLVE       │ → │  REVEAL      │ → │  SHARE      │
 │ puzzle #142 │   │ situation,   │   │ plot, observe│   │ truth vs.    │   │ emoji card, │
 │ (today)     │   │ today's kit, │   │ calculate,   │   │ answer,      │   │ streak,     │
 │             │   │ tasks        │   │ answer tasks │   │ expert path  │   │ tomorrow ⏳ │
 └─────────────┘   └──────────────┘   └──────────────┘   └──────────────┘   └─────────────┘
```

1. **Open:** The page opens straight into today's puzzle. No account, no menu. First-time players get a 30-second "how to play".
2. **Briefing:** A short situation ("You left Gull Haven at 06:40 …"), **today's kit** (which tools and instruments you have) and **today's conditions** (visibility, cloud, sea state).
3. **Solve:** Work on the chart and with the instruments. Each daily has **one to three tasks**, answered one after another, for example "Plot your DR at 09:00", then "Take bearings and fix your position", then "Which course do you steer for the harbour?".
4. **Reveal:** After each task the truth is shown for that task, with an error rating. At the end comes a debrief with the true track, the error per task and a short walkthrough of how an expert would have solved it.
5. **Share:** A spoiler-free result card, copied to the clipboard or sent via the phone's share sheet. Then a countdown to tomorrow's puzzle.

There are **no retries** on the daily. One attempt per day keeps it fair and makes the result mean something. Past dailies can be replayed in the **archive** as practice, without affecting stats.

### 4.2 Anatomy of a Challenge

| Part           | Content                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Setting**    | Region and chart (fictional at first), date and time, ship profile (speed, deviation card), weather                           |
| **Situation**  | What happened so far: departure fix, log extract, course changes, observations already taken                                  |
| **Kit**        | The plotting tools, instruments and reference books available today (see 4.5)                                                 |
| **Conditions** | Visibility, cloud cover, horizon quality, sea state. They limit which observations are possible and how accurate they are     |
| **Tasks**      | One to three questions, each with an answer type and a tolerance                                                              |
| **Truth**      | The real position, track and values, hidden until the task is answered                                                        |
| **Solution**   | A reference solution: the expected method, intermediate values and the expert answer, used for the debrief and for validation |

**Answer types:**

- **Position:** tap a point on the chart (fix, DR, EP)
- **Direction:** a course or bearing in degrees (course to steer, danger bearing)
- **Distance or time:** nm, minutes, ETA (distance off, time of arrival)
- **Value:** latitude, longitude, altitude, intercept
- **Decision:** a choice ("Which light is that?", "Is the anchorage reachable before the stream turns?")

**Challenge formats:**

- **Snapshot (most days, 3–6 min):** Everything has happened already. The briefing lists the log and the observations, and the player works them out on the chart.
- **Short passage (some days, 6–10 min):** The player controls time within a small window. They decide when to advance, which marks to take bearings on and when to take sights, within an **observation budget** (for example "3 observations").
- **Sunday voyage (10–20 min):** A mini voyage of 2–4 hours that combines several disciplines.

### 4.3 Challenge Types

The puzzle generator works from **templates**. Each template is one navigation method with randomised parameters. The catalogue grows over time.

| Template                        | Discipline | Answer    | Typical kit                    | Difficulty |
| ------------------------------- | ---------- | --------- | ------------------------------ | ---------- |
| DR from a log extract           | DR         | Position  | Plotter, dividers              | ★          |
| EP with current and leeway      | DR         | Position  | Plotter, dividers, tidal atlas | ★★         |
| Course to steer against a tide  | DR         | Direction | Plotter, dividers, tidal atlas | ★★         |
| Compass conversion (T/M/C)      | DR         | Direction | Deviation card, compass rose   | ★          |
| Two- or three-bearing fix       | Coastal    | Position  | Hand-bearing compass, plotter  | ★          |
| Running fix                     | Coastal    | Position  | Hand-bearing compass, log      | ★★         |
| Doubling the angle on the bow   | Coastal    | Distance  | Steering compass, log          | ★★         |
| Distance off by vertical angle  | Coastal    | Distance  | Sextant, light list            | ★★         |
| Night: identify the light       | Coastal    | Decision  | Light list, stopwatch          | ★          |
| Line of soundings in fog        | Coastal    | Position  | Echo sounder, chart            | ★★★        |
| Clearing line / danger bearing  | Coastal    | Decision  | Plotter                        | ★★         |
| Noon sight for latitude         | Celestial  | Value     | Sextant, almanac               | ★★         |
| Longitude from the time of noon | Celestial  | Value     | Chronometer, almanac           | ★★★        |
| Polaris latitude                | Celestial  | Value     | Sextant, almanac               | ★★         |
| Sun line + DR                   | Celestial  | Position  | Sextant, almanac, tables       | ★★★        |
| Twilight three-star fix         | Celestial  | Position  | Sextant, almanac, tables       | ★★★★       |
| Find the bad observation        | Mixed      | Decision  | Varies                         | ★★★        |
| Combine a sun line and a depth  | Mixed      | Position  | Sextant, echo sounder, tables  | ★★★★       |

### 4.4 Weekly Rhythm

Like a newspaper crossword, difficulty and theme follow the week, so players know what to expect:

| Day       | Theme                                   | Difficulty |
| --------- | --------------------------------------- | ---------- |
| Monday    | Dead reckoning and compass work         | ★          |
| Tuesday   | Bearings and fixes                      | ★–★★       |
| Wednesday | Tides, currents and course to steer     | ★★         |
| Thursday  | Running fix, distance off, night        | ★★         |
| Friday    | Fog, soundings and mixed coastal        | ★★–★★★     |
| Saturday  | Celestial (until Phase 2: hard coastal) | ★★★        |
| Sunday    | Mini voyage combining 2–3 disciplines   | ★★★–★★★★   |

Difficulty shows in the share card as anchors (⚓ to ⚓⚓⚓⚓).

### 4.5 Today's Kit: Varying Tools and Instruments

Each daily comes with a **kit** drawn from the day's seed. Missing tools make the same method feel different and reward players who know more than one way to do something.

| Category          | Possible items                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Plotting tools    | Portland-style plotter, parallel rulers, protractor, dividers, drawing compass, ruler readout (shows angle and distance) |
| Instruments       | Steering compass, hand-bearing compass, log, echo sounder or lead line, sextant, chronometer, stopwatch, binoculars      |
| Reference         | Deviation card, tidal atlas, light list, Nautical Almanac, sight reduction tables, star finder                           |
| Calculation       | Calculator, or "by hand" (tables only)                                                                                   |
| Conditions (mods) | Haze (lower range), overcast (fewer sights), rough sea (noisier sights), chronometer error (known or to be found)        |

**Rules that keep the kit fair:**

- Every template declares the **capabilities** it needs, for example "measure distance", "draw a line at an angle", "do arithmetic", "observe a bearing".
- Each capability can be covered by several items: distance by dividers **or** the ruler readout **or** a drawing compass; angles by the plotter **or** parallel rulers with the compass rose **or** the protractor.
- The generator removes items at random but always leaves **at least one way** to cover each capability. The reference solver (4.10) proves the challenge is still solvable with exactly that kit.
- The kit is shown up front ("🧰 Today: no dividers, no calculator") so nobody is surprised mid-puzzle.

### 4.6 Fairness: Everyone Gets the Same Challenge

- **Puzzle number by calendar day.** Puzzle #N belongs to the Nth day since launch, in the player's **local** time zone (like Wordle). Everyone on the same calendar date plays the same puzzle, and a new one unlocks at local midnight.
- **Puzzles are data, not code.** Each daily is a versioned JSON file (`daily/0142.json`), generated and checked weeks ahead. A later engine update cannot change a past or upcoming puzzle, and a broken puzzle can be fixed by replacing one file.
- **Identical readings for everyone.** Observation noise must not depend on the order of the player's actions. In the daily it comes from a **keyed hash** of (puzzle seed, instrument, target, simulation time) rather than from a shared random sequence. For snapshot puzzles all readings are pre-computed in the file. For passages, readings are tied to fixed **observation slots** (for example every 5 minutes), so two players who take the same bearing at the same time see exactly the same number.
- **Same numbers on every device.** Floating-point maths can differ slightly between browser engines. Because readings are pre-computed or rounded at fixed slots, and scoring compares against the stored truth, results don't depend on the device.
- **One scored attempt per day.** Progress is saved locally, so reloading the page doesn't give a second try.

### 4.7 Scoring

Every task has a **tolerance** that reflects how precise an expert can be with today's kit and conditions, for example 0.3 nm for a three-bearing fix in good visibility, 3 nm for a single sun line, 2° for a course to steer. The error is rated relative to that tolerance:

| Rating | Error vs. tolerance | Meaning                      |
| ------ | ------------------- | ---------------------------- |
| 🟩     | ≤ 1×                | Expert level                 |
| 🟨     | ≤ 2×                | Good seamanship              |
| 🟧     | ≤ 4×                | You'd find the harbour       |
| 🟥     | > 4×                | Time to check your working   |
| 💥     | ran aground         | Only in passages and voyages |

- **Daily score:** 0–100, averaged over the tasks, with a smooth curve rather than hard steps, so small improvements still count.
- **Headline number:** the error of the **final** position task in nm (or degrees or minutes for non-position tasks). This is what people will brag about: "0.9 nm".
- Speed is shown but not scored, so the game stays relaxed.

### 4.8 The Share Card

The result card is plain text with a few emoji, so it works in WhatsApp, Signal, Telegram, iMessage, Slack, Discord and SMS:

```
🧭 Daily Fix #142 · Sat ⚓⚓⚓⚓
☀️ Noon sight · 🧮 DR
🟩🟨🟩  0.9 nm
🧰 no dividers · ☁️ 1 sight
🔥 12
navgame.example/142
```

- **Line 1:** puzzle number, weekday, difficulty
- **Line 2:** disciplines of the day (🧮 DR, 🔭 bearings, ☀️ sun, ⭐ stars, 🌊 tides, 🌫️ fog, 💡 lights)
- **Line 3:** one square per task, plus the headline error
- **Line 4:** today's kit restrictions and conditions, the "hard mode" others had too
- **Line 5:** current streak
- **Link:** to the puzzle, without any position data. The page has an Open Graph preview image, so messengers show a nice card.

On phones the **Web Share API** opens the native share sheet. On desktop the text goes to the clipboard. An optional "spoiler mode" for friends who have already played can share a small image of your plot against the truth.

### 4.9 Stats, Streaks and Archive

- **Local stats (no account):** played, current and best streak, rating distribution, average error per discipline, "your strongest and weakest skill".
- **Global stats (from Phase 3):** "Median error today: 1.4 nm. You beat 72% of navigators." Anonymous result submission, no account needed.
- **Archive:** all past dailies as practice, with assists available.
- **Friends and groups (later):** compare results with a group, like a private league.

### 4.10 After the Daily: Learning

- **Expert walkthrough:** a short, illustrated solution: the method, the key intermediate values and the most common mistake today ("38% of players applied the variation the wrong way").
- **Learn more:** a link to the matching Academy lesson.
- This turns the daily into a gentle on-ramp into real navigation, and into the rest of the game.

### 4.11 Puzzle Pipeline

```
Templates ─► Generator ─► Reference solver ─► Difficulty estimate ─► Review ─► Publish
 (method)    (seeded       (solves with the    (expected error,       (human     (daily/NNNN.json,
             parameters,    given kit, checks   steps, time)           check,     30+ days ahead)
             kit, truth)    tolerance)                                 tweak)
```

- **Generator:** picks the template for the weekday, randomises region, situation, errors and kit from a seed, simulates the truth and pre-computes all readings.
- **Reference solver:** solves the challenge the way an expert would with exactly the kit available. If it can't reach the tolerance, the puzzle is rejected. Its result is the expert answer in the debrief.
- **Difficulty estimate:** number of steps, expected error, whether arithmetic is needed. Used to match the weekday's target difficulty.
- **Review:** a simple internal page to play, tweak and approve puzzles. Early on every puzzle is reviewed; later, spot checks.
- **Publish:** a scheduled CI job publishes approved puzzles as static files, always at least 30 days ahead.

---

## 5. Navigation Disciplines

These are the building blocks for both the daily templates and the longer modes.

### 5.1 Dead Reckoning (DR) and Estimated Position (EP)

- **Speed × time = distance** and the 3-minute rule (in 3 minutes a ship covers its speed in knots × 100 metres).
- **Compass conversions:** True ↔ Magnetic ↔ Compass, using variation (from the compass rose, which changes by year) and deviation (from the ship's deviation card, which changes by heading).
- **Leeway:** The ship drifts downwind of its heading by a wind-dependent angle.
- **Set and drift:** Tidal stream and ocean current vectors, from tidal diamonds, tidal atlases or pilot charts.
- **Course to steer (CTS):** The vector triangle that cancels out a known current.
- **Hidden errors:** helmsman wander, log calibration error and currents that differ from the forecast make the DR drift away from the truth, which is exactly why fixes are needed.

### 5.2 Coastal Navigation and Pilotage

- **Visual bearings** with a hand-bearing compass, with binoculars to identify marks.
- **Cross bearings / three-point fix:** The "cocked hat" shows how good the fix is. Marks about 60–120° apart work best.
- **Transits (ranges):** Two objects in line give a perfect line of position, and a way to check deviation.
- **Running fix:** Carry an earlier bearing forward by the run between sights.
- **Doubling the angle on the bow** and the **four-point bearing** (45°/90°) for distance off.
- **Distance off by vertical sextant angle** and **dipping distance** of lights.
- **Light identification:** Match light characteristics (Fl(3) 15s, Oc WR 6s, Iso …) to what you see at night.
- **Depth contours:** Echo-sounder or lead-line readings matched against charted depths.
- **Clearing lines and danger bearings:** Stay safe without knowing your exact position.
- **Radar ranges and bearings** (later, modern-era kit).

### 5.3 Celestial Navigation

- **Sextant view:** Bring the body down to the horizon, rock the sextant, fine-tune with the micrometer drum, and mark the chronometer time. In snapshot dailies the sight is given as a reading, in passages and voyages the player takes it.
- **Sight reduction pipeline**, each step visible and optionally done by hand:
  1. Sextant altitude (Hs)
  2. Index error → **dip** (height of eye) → apparent altitude (Ha)
  3. Refraction, semi-diameter, parallax → **observed altitude (Ho)**
  4. GHA and declination from the **Nautical Almanac** (generated in-game for the puzzle date)
  5. Assumed position, then **Hc and Zn** from sight reduction tables or the formula
  6. **Intercept** (Ho − Hc, toward or away) → plot the **line of position**
- **Special sights:** noon sight (latitude, and longitude from the time of noon), Polaris, twilight star fixes, sun-run-sun, moon and planets on hard days.
- **Time is position:** chronometer error matters (4 seconds ≈ 1 nm at the equator). Historical challenges can use **lunar distances**.
- **Conditions:** overcast skies, hazy horizons and heavy seas limit sights or make them less accurate.

### 5.4 Cross-Referencing and Position Confidence

- Combine **different types of LOP**: a sun line plus a depth contour, a radar range plus a visual bearing.
- **Spotting inconsistencies:** a misidentified lighthouse, a compass near iron, a stopped chronometer, a buoy off station. Several daily templates are built around finding the bad data.
- **Position confidence (voyages):** the player draws a confidence circle around each fix and is scored on accuracy and calibration.

### 5.5 Later Expansions

- **Environmental and traditional navigation:** swell, clouds over islands, birds, latitude sailing. A Polynesian wayfinding challenge needs careful, respectful treatment with cultural consultation.
- **Spin-offs** on the same engine: aviation (VFR pilotage, wind triangle, VOR radials), land orienteering (resection, pacing).

---

## 6. Game Modes

| Mode                   | Description                                                                                | When    |
| ---------------------- | ------------------------------------------------------------------------------------------ | ------- |
| **Daily Fix**          | The core: one shared challenge per day, 5–10 minutes, shareable result (section 4)         | Launch  |
| **Archive / Practice** | Replay past dailies with optional assists. Does not count for stats                        | Launch  |
| **Academy**            | Short lessons per method, linked from each daily's walkthrough                             | Phase 4 |
| **Voyages (Campaign)** | Longer hand-designed passages with a story hook, from harbour skipper to ocean navigator   | Phase 4 |
| **Exam Mode**          | Timed papers in the style of real certifications (not affiliated with any certifying body) | Phase 4 |
| **Historical Voyages** | Period instruments and charts, inspired by real passages                                   | Phase 5 |
| **Race (async)**       | Everyone sails the same longer race with the same weather                                  | Phase 5 |
| **Classroom**          | A teacher assigns dailies or voyages to a class and sees results                           | Phase 5 |

---

## 7. The Interface

### 7.1 Daily Screen (mobile first)

- **Top bar:** puzzle number, weekday and difficulty, help, stats.
- **Briefing card:** situation, today's kit (as icons with labels), conditions, the current task.
- **Chart:** fills most of the screen. Pinch to zoom, one-finger drag to pan when no tool is active.
- **Tool tray:** only the tools in today's kit. Missing tools are shown greyed out with a short note ("lost overboard"), so players learn what exists.
- **Answer bar:** the input for the current task (tap on the chart, a degree dial, a number field or choices) and a clear "Submit answer" step that can't be undone.
- **Reveal and result:** truth overlay on the chart, rating per task, expert walkthrough, share button, countdown to tomorrow.

### 7.2 Chart Table

- A paper-style nautical chart with depth soundings and contours, lights, buoys, compass roses, latitude and longitude scales, and tidal diamonds.
- **Tools:** pencil (lines, labels, DR/EP/fix symbols `+ DR`, `△ EP`, `○ fix`), eraser, Portland-style plotter or parallel rulers, dividers, drawing compass, protractor, optional ruler readout.
- **Touch precision:** magnifier loupe, nudge buttons, snapping to marks and whole degrees (snapping counts as part of the kit on harder days).

### 7.3 Deck View and Instruments

- A view from the deck: horizon, coastline silhouettes, lights at night, an accurate sky. 2.5D is enough for the daily; 3D comes with voyages.
- **Hand-bearing compass** overlay, **binoculars**, **sextant** mode.
- **Instruments panel:** steering compass, log, chronometer, echo sounder, barometer, wind.

### 7.4 Logbook and Reference Library

- **Logbook:** time, course, log reading, weather, remarks. In snapshot dailies it is given; in passages it fills as you go.
- **Reference library:** Nautical Almanac pages for the puzzle date, sight reduction tables, light list, tidal atlas, deviation card, star finder and glossary, all diegetic.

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

The simulation integrates true motion step by step. Every instrument is a function of the true state plus systematic error plus noise. For the daily, noise is a **keyed hash** of (seed, instrument, target, time slot), so readings never depend on the order of the player's actions (see 4.6).

### 8.2 World Data

- **Fictional regions** for the daily at launch: designed for clear, fair puzzles, with no chart licensing issues. A handful of regions with different character (rocky coast, estuary with strong tides, archipelago, open ocean) keep the dailies varied.
- **Real regions** later: coastlines from open data (Natural Earth, OpenStreetMap, GEBCO), rendered in the game's own chart style and labelled **"Not for navigation."**
- **Tides and currents:** a simplified harmonic model.
- **Weather:** part of the puzzle data (visibility, cloud, sea state, fog banks).

### 8.3 Astronomy

- Accurate positions for the sun, moon, planets and the 57 navigational stars plus Polaris, for any date, from an open-source ephemeris library.
- Almanac pages are generated from the same model, so hand calculation and the simulated sky always agree.
- Refraction and dip are modelled.

### 8.4 Time

- Snapshot dailies have no running clock. Passages advance in steps chosen by the player. Voyages use compressed watches with real-time moments for observations.

---

## 9. Scoring and Feedback

The daily uses the tolerance-based ratings from 4.7. Longer voyages add:

| Metric            | How it's measured                                                          |
| ----------------- | -------------------------------------------------------------------------- |
| **Fix accuracy**  | Distance (nm) between each declared fix and the true position at that time |
| **Calibration**   | Whether the truth falls inside the declared confidence radius              |
| **DR discipline** | Regular DR/EP updates and a complete log                                   |
| **Safety**        | Hard fail on grounding, penalties for crossing clearing lines              |
| **Efficiency**    | Distance sailed vs. the ideal route, and time to destination               |

- **Debrief:** true track, DR track and each fix with its error, plus error attribution ("62% of your error came from the 1.2 kn current you didn't allow for").
- **Mistake detector:** flags common slips, such as variation applied with the wrong sign or a wrong dip correction, and links to the matching lesson. In the daily it powers the "most common mistake today" line.

---

## 10. Difficulty and Assists

- **Daily:** no assist toggles. Difficulty comes from the weekday, the template, the kit and the conditions, the same for everyone. First-time help and the expert walkthrough make it accessible.
- **Archive, Academy and voyages:** independent assist toggles (automatic arithmetic, automatic sight reduction, snapping, auto-converted compass readings, disclosed instrument errors, pause while plotting).

---

## 11. Curriculum (Academy and Campaign)

**Act I: The Harbour (coastal basics)**

1. Reading the chart: lat/long, distance, the compass rose
2. Your first DR: a straight line out of the bay
3. Variation and deviation: why your compass is lying
4. Three-bearing fix: the cocked hat
5. Night lights: identify the lighthouse
6. Tidal stream: the course to steer

**Act II: The Coast (intermediate pilotage)**

7. Running fix along a featureless shore
8. Fog passage with a line of soundings
9. Clearing lines into a rocky anchorage
10. Doubling the angle on the bow
11. Instrument failure: the log breaks

**Act III: Offshore (celestial)**

12. The sextant: index error, dip, the noon sight
13. Polaris for latitude
14. Sun-run-sun
15. Twilight three-star fix
16. Multi-day ocean passage with intermittent cloud

**Act IV: Mastery (cross-referencing under pressure)**

17. Conflicting fixes: one lighthouse is misidentified
18. Unknown current: work out set and drift from successive fixes
19. Chronometer error discovered mid-ocean
20. Final voyage: an ocean crossing ending in a night landfall on a reef-fringed island

Each lesson matches one or more daily templates, so the daily walkthrough can link to it.

---

## 12. Example: Daily Fix #142 (Saturday)

- **Briefing:** "Mid-Atlantic, 14 June. You are sailing west at 6 kn. Your last fix was yesterday at 16:00. The sky has been overcast all morning, but it clears just before noon."
- **Kit:** sextant, chronometer (correct), Nautical Almanac, plotter, pencil. **No dividers, no calculator.** Conditions: ☁️ only one sight possible.
- **Task 1: DR at noon.** The log extract gives three course changes since the last fix. The player plots the DR, measuring distances with the plotter's scale instead of dividers. 🟩 (0.6 nm off, tolerance 1 nm)
- **Task 2: Latitude by noon sight.** The meridian altitude is given (Hs 62°14.3'). The player applies index error, dip, refraction and semi-diameter, looks up the declination and gets the latitude by hand. 🟨 (1.4' off, tolerance 1')
- **Task 3: Noon position.** Combine the noon latitude with the DR longitude and tap the position on the chart. 🟩 (0.9 nm off)
- **Reveal:** The truth overlay shows the DR was close because the current was weak today. Walkthrough: "The most common mistake today: adding the dip instead of subtracting it (21% of players)."
- **Share:**

```
🧭 Daily Fix #142 · Sat ⚓⚓⚓⚓
☀️ Noon sight · 🧮 DR
🟩🟨🟩  0.9 nm
🧰 no dividers, no calculator · ☁️ 1 sight
🔥 12
```

---

## 13. Technology Concept

| Layer           | Choice                                                                                        | Notes                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Language        | **TypeScript** throughout                                                                     | One language for simulation, generator, UI and backend                                 |
| UI framework    | **Svelte 5** (decided, see `docs/decisions/0001-ui-framework.md`)                             | Small bundle and fine-grained updates suit a mobile daily                              |
| Chart rendering | **SVG** (custom), Canvas where needed                                                         | Paper-chart look, Mercator projection, touch-friendly tools                            |
| Deck and sky    | 2.5D SVG/Canvas for the daily, **Three.js** later for voyages                                 | Keeps the daily light on phones                                                        |
| Astronomy       | Open-source ephemeris library (e.g. _astronomy-engine_, MIT) + navigational star catalogue    | Also generates almanac pages                                                           |
| Simulation      | Deterministic, DOM-free core with **keyed noise**                                             | Same readings for every player; used by the generator, the client and later the server |
| Daily content   | **Static JSON files** per puzzle, generated and validated offline, published by a CI job      | No backend needed for the daily itself; cacheable and offline-friendly                 |
| Puzzle tooling  | Node scripts reusing the core: generator, reference solver, difficulty estimator, review page | Runs locally and in CI                                                                 |
| Sharing         | Web Share API with clipboard fallback, Open Graph preview image                               | Works in every messenger                                                               |
| Persistence     | localStorage/IndexedDB for progress, stats and streaks                                        | No account needed                                                                      |
| Backend (later) | Small API + database (e.g. Supabase or Node + Postgres)                                       | Anonymous result submission, global stats, verification, optional streak sync          |
| Analytics       | Cookie-free, privacy-friendly analytics                                                       | Daily players, completion and share rate, without tracking individuals                 |
| Delivery        | Static hosting + **PWA**                                                                      | Add to home screen, works offline once the day's puzzle is loaded                      |
| Testing         | Unit tests against published worked examples, plus solver checks on every generated puzzle    | Correctness is the brand                                                               |

**Architecture sketch**

```
┌──────────────── Offline / CI ────────────────┐        ┌──────────────── Browser ───────────────┐
│ Templates ─► Generator ─► Reference solver   │        │ Daily screen (Svelte)                  │
│               │              │               │        │   Chart + tools (kit-driven)           │
│               └──► Simulation core ◄─────────┼─same──►│   Simulation core (display, scoring)   │
│                                              │  code  │   Local stats, streaks, share card     │
│ Review page ─► Publish daily/NNNN.json ──────┼──────► │ fetch daily/NNNN.json (static)         │
└──────────────────────────────────────────────┘        └───────────────┬────────────────────────┘
                                                                        │ (from Phase 3, optional)
                                                          ┌─────────────┴──────────────┐
                                                          │ Backend: result submission, │
                                                          │ global stats, verification  │
                                                          └─────────────────────────────┘
```

**Puzzle file (sketch):**

```json
{
  "id": 142,
  "date": "2027-05-22",
  "engine": "1.3.0",
  "template": "noon-sight-with-dr",
  "difficulty": 4,
  "region": "mid-atlantic-1",
  "kit": {
    "tools": ["plotter", "pencil"],
    "instruments": ["sextant", "chronometer"],
    "reference": ["almanac"],
    "calculator": false
  },
  "conditions": { "cloud": "overcast-clearing", "sightBudget": 1 },
  "situation": { "...": "log extract, observations" },
  "tasks": [{ "type": "position", "prompt": "Plot your DR at 12:00", "tolerance": 1.0 }],
  "truth": { "...": "hidden values, revealed after answering" },
  "solution": { "...": "reference solver steps for the walkthrough" }
}
```

---

## 14. Art and Audio Direction

- **Chart:** warm, tactile, cream paper, fine linework, hand-drawn pencil marks.
- **Share and preview images:** a recognisable look (compass rose, paper texture) so the game is identifiable in a chat at a glance.
- **UI:** brass and teak accents used sparingly. Dark mode as "red night light".
- **Audio (optional, off by default on mobile):** waves, the chronometer ticking, foghorns, pencil on paper.

---

## 15. Accessibility

- Every chart value is also available as text, and every answer can be entered without precise dragging (number input as an alternative to tapping).
- Rating colours are paired with distinct shapes in the app, and the share card has a text-only variant for screen readers ("Task 1 expert, task 2 good, task 3 expert").
- Colour-blind-safe chart palettes, scalable fonts, full keyboard support on desktop.

---

## 16. Monetisation Options (to be decided)

- **The daily is free forever**, without ads inside the puzzle.
- **Supporter tier:** full archive with assists, extra puzzle packs, Academy and campaign, custom share-card themes.
- **Education licence** for schools and sailing clubs (classroom mode).

---

## 17. MVP Scope: Daily Fix Launch

The MVP proves that a daily navigation puzzle is fun, fair and worth sharing.

**In:**

- Daily screen, mobile first, with briefing, kit, tasks, answer input, reveal and expert walkthrough
- Puzzle numbering by local date, static puzzle files, one scored attempt per day
- Keyed noise and pre-computed readings, so everyone sees the same values
- Coastal and DR templates: DR, EP, course to steer, compass conversion, two/three-bearing fix, running fix, doubling the angle, light identification (at least 8 templates)
- Kit system with capability rules and at least 6 removable items
- Chart tools for touch: plotter, dividers, pencil, eraser, loupe, optional ruler readout
- Share card (Web Share API + clipboard), local stats and streaks, archive as practice
- Generator, reference solver and review page; 60 puzzles approved before launch
- 2–3 fictional regions

**Out (later phases):** celestial templates (Phase 2), global stats and backend (Phase 3), Academy, campaign and exam mode (Phase 4), real regions, classroom, races (Phase 5).

## 18. Roadmap

| Phase                    | Content                                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------- |
| **0: Prototype**         | Simulation core, chart, DR and bearing fix (done), playtest plus a daily-format spike                 |
| **1: Daily Fix launch**  | Section 17                                                                                            |
| **2: Celestial dailies** | Sextant, ephemeris, almanac, sight reduction; noon, Polaris, sun line and star fix templates          |
| **3: Community**         | Backend for anonymous results, global stats ("you beat 72%"), verification, groups, optional accounts |
| **4: Depth → 1.0**       | Academy, campaign voyages, exam mode, assists, i18n, accessibility and art polish                     |
| **5: Expansion**         | Historical challenges, real regions, classroom, async races, scenario editor                          |

---

## 19. Risks and Open Questions

- **Puzzle quality and variety.** One broken or boring daily hurts more than a weak campaign level, because everyone sees it. Mitigation: reference solver, review page, a buffer of 30+ approved puzzles, many templates and regions.
- **Too hard for newcomers.** Mitigation: easy Mondays, first-time help, plain-language briefings, generous tolerances on easy days, expert walkthroughs.
- **Plotting precision on phones.** Mitigation: loupe, nudge controls, snapping, number input as an alternative, early phone playtests.
- **Spoilers and cheating.** Puzzle files are static and contain the truth, so a determined player can peek. Accepted for launch, as with other daily games. When global stats arrive, the truth moves to the server and results are verified there.
- **Daily operations for a solo developer.** Mitigation: automated publishing from an approved queue, alerts if the buffer drops below 14 days.
- **Correctness.** One wrong sign ruins credibility. Validate against published worked examples, review by a navigation instructor.
- **Open questions:**
  - Local-date puzzles (like Wordle) or one global UTC day? (Recommendation: local date.)
  - Should a "hard mode" (no snapping, no ruler readout) exist on top of the daily kit, marked in the share card?
  - Allow a single "hint" that costs points, or keep the daily hint-free?
  - Name and domain for the daily (short, easy to type in a chat).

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
| **Kit**          | The tools, instruments and references available in today's daily                     |
| **Tolerance**    | The error an expert can achieve with today's kit; the basis of the rating            |
