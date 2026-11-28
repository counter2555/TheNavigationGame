# Phase 0 Playtest Guide (tasks 0.10 and 0.11)

The goal of this playtest is the M0 go/no-go decision from [projectplan.md](../projectplan.md):

> A player can leave a harbour on DR, take bearings, declare a fix and see their error.
> Playtesters understand the idea without explanation and want to "do better next time".

## Setup

- Live build: GitHub Pages (once Pages is enabled), or locally with `npm install` and `npm run dev`.
- 3–5 testers, ideally at least one sailor and at least two people with no navigation background.
- One session per tester, about 30 minutes. One facilitator watches and takes notes and does not help
  unless the tester is stuck for more than 2 minutes.

## Script for the tester

Read this out, then stay quiet:

> "You're the navigator of a small boat without GPS. Read the briefing and bring the boat to
> Gull Haven. Say out loud what you're thinking. When you think you know where you are, mark it
> on the chart as a fix. End the voyage whenever you like."

## What to observe

| Question                                                                                        | Notes |
| ----------------------------------------------------------------------------------------------- | ----- |
| Does the tester understand that the ship is not shown on the chart? How long until they get it? |       |
| Do they find the ruler, DR and fix tools without help?                                          |       |
| Can they draw a line at a given bearing with the ruler? How many tries?                         |       |
| Do they convert magnetic bearings to true (variation 4°W)? Unprompted?                          |       |
| Do they use the deviation card when choosing a compass course?                                  |       |
| Do they keep a DR plot between bearings?                                                        |       |
| Reaction to the debrief: surprise, frustration, "let me try again"?                             |       |
| Do they press "Sail again" without being asked?                                                 |       |
| Anything confusing, broken or slow?                                                             |       |

## Questions after the session

1. What did you think the game wanted you to do? (Before any explanation.)
2. What was the most satisfying moment? The most frustrating?
3. How did the ruler and the other plotting tools feel? Mouse, trackpad or touch?
4. Did the debrief help you understand what went wrong?
5. On a scale of 1–5, how much do you want to play another scenario?
6. Sailors only: does anything feel wrong compared to real chartwork?

## Paper prototype (task 0.10)

Before or alongside the digital test, try the plotting tools on paper with one or two testers:

- Print the chart (browser print of the start screen) at A3 if possible.
- Give them a Portland-style plotter or a protractor, dividers and a pencil.
- Hand them the same bearings the game produces (see facilitator notes) and time how long a fix takes.
- Compare: what does paper do better than the digital ruler? (Typical candidates: rotating the
  ruler freely, walking parallel lines across the chart, quick distance checks with dividers.)

## Go / no-go (task 0.11)

**Go to Phase 1** if most testers:

- understand the hidden-truth idea within the first few minutes,
- manage at least one bearing fix, and
- want to play again after the debrief.

Otherwise, fix the biggest usability problem first and run a second short round.
Record the results and the decision at the bottom of this file.

## Facilitator notes (spoilers)

- Rhumb line departure → Gull Haven fairway: about 050°T, 16.5 nm.
- A good plan: allow for the forecast stream (340° 0.5 kn) and leeway (3° to port), about 060°T,
  064°M, which is **about 062°C** after deviation.
- The real stream is stronger than forecast (335° 0.8 kn) and the log over-reads by 5 %, so a pure
  DR plot drifts to the left of the truth and too far along the track.
- With course 062°C at 7 kn, all four marks are in sight at 10:00. A four-bearing fix then was
  0.03 nm off the truth in our test run.
- The scenario seed is fixed, so every tester gets the same noise for the same sequence of actions.

## Results

_To be filled in after the playtest._
