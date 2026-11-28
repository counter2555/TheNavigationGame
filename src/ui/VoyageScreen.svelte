<script lang="ts">
  import { formatBearing } from '../core/angle';
  import { formatLat, formatLon, type LatLon } from '../core/geo';
  import { deviationAt } from '../core/scenario';
  import { merrowSound } from '../core/scenarios/merrowSound';
  import { formatClock, Voyage, type Debrief, type DeclaredFix } from '../core/voyage';
  import Chart from './Chart.svelte';
  import {
    FULL_AIDS,
    TOOL_INFO,
    type DrMark,
    type PencilLine,
    type Pin,
    type Reveal,
    type Tool,
  } from './plot';

  const TOOLS = (['pan', 'line', 'dividers', 'dr', 'point', 'erase'] as const).map((id) =>
    id === 'point'
      ? {
          ...TOOL_INFO.point,
          hint: 'Tap to declare where you are now. Fixes are scored after the voyage.',
        }
      : TOOL_INFO[id],
  );

  const scenario = merrowSound;
  let voyage = new Voyage(scenario);
  let view = $state.raw(voyage.view());
  let debrief = $state.raw<Debrief | null>(null);

  let tool: Tool = $state('line');
  let lines: PencilLine[] = $state([]);
  let marks: DrMark[] = $state([]);
  let nextId = 1;

  let courseInput = $state(0);
  let speedInput = $state(scenario.vessel.maxSpeedKn);

  const clockAt = (timeS: number) => formatClock(scenario.startClockMin, timeS);
  const fixLabel = (f: DeclaredFix) => `Fix ${clockAt(f.timeS)}`;
  const toolHint = $derived(TOOLS.find((t) => t.id === tool)?.hint ?? '');

  function refresh() {
    view = voyage.view();
    if (view.ended && !debrief) debrief = voyage.debrief();
  }

  let message: string | null = $state(null);
  let confirmEnd = $state(false);

  function act(fn: () => void) {
    message = null;
    confirmEnd = false;
    try {
      fn();
    } catch (err) {
      message = err instanceof Error ? err.message : String(err);
    }
    refresh();
  }

  const ordersChanged = $derived(
    courseInput !== view.orders.compassCourse || speedInput !== view.orders.speedKn,
  );

  function addLine(a: LatLon, b: LatLon) {
    lines.push({ id: nextId++, a, b });
  }

  function addMark(pos: LatLon) {
    marks.push({ id: nextId++, pos, label: `DR ${view.clock}` });
  }

  function erase(kind: 'line' | 'mark' | 'pin', id: number) {
    if (kind === 'line') lines = lines.filter((l) => l.id !== id);
    else if (kind === 'mark') marks = marks.filter((m) => m.id !== id);
    else
      act(() => {
        voyage.removeFix(id);
      });
  }

  function endVoyage() {
    if (!confirmEnd) {
      confirmEnd = true;
      return;
    }
    act(() => {
      voyage.end();
    });
  }

  function restart() {
    voyage = new Voyage(scenario);
    debrief = null;
    lines = [];
    marks = [];
    courseInput = 0;
    speedInput = scenario.vessel.maxSpeedKn;
    refresh();
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = TOOLS.find((x) => x.key === e.key.toLowerCase());
    if (t) tool = t.id;
  }

  const deviationCard = Array.from({ length: 8 }, (_, i) => {
    const heading = i * 45;
    const dev = deviationAt(scenario.deviation, heading);
    return { heading, dev };
  });
  const pins: Pin[] = $derived(
    view.fixes.map((f) => ({
      id: f.id,
      pos: f.pos,
      label: fixLabel(f),
      kind: 'fix' as const,
      erasable: !debrief,
    })),
  );

  const reveal: Reveal | null = $derived(
    debrief
      ? {
          track: debrief.trueTrack.map((t) => t.pos),
          points: [
            ...debrief.fixes.map((f) => ({ pos: f.truePos, label: '' })),
            { pos: debrief.finalTruePos, label: 'True position' },
          ],
          errors: debrief.fixes.map((f) => ({ a: f.pos, b: f.truePos })),
        }
      : null,
  );

  const fmtDev = (d: number) => `${Math.abs(d).toFixed(1)}°${d < 0 ? 'W' : 'E'}`;
</script>

<svelte:window {onkeydown} />

<div class="app">
  <header>
    <h1><a href="#/">The Navigation Game</a></h1>
    <span class="subtitle">{scenario.title}</span>
    <span class="clock" title="Ship's clock">{view.clock}</span>
  </header>

  <section class="chart-area">
    <div class="toolbar" role="toolbar" aria-label="Chart tools">
      {#each TOOLS as t (t.id)}
        <button
          class:active={tool === t.id}
          onclick={() => (tool = t.id)}
          title="{t.hint} (key {t.key.toUpperCase()})"
        >
          {t.label}
        </button>
      {/each}
      <span class="hint">{toolHint}</span>
    </div>
    <Chart
      region={scenario}
      {tool}
      aids={FULL_AIDS}
      {lines}
      {marks}
      chartMarks={[
        { pos: scenario.start, label: 'Departure ' + clockAt(0), kind: 'fix' },
        {
          pos: scenario.destination.pos,
          label: scenario.destination.name,
          kind: 'destination',
          radiusNm: scenario.destination.radiusNm,
        },
      ]}
      {pins}
      {reveal}
      onaddline={addLine}
      onaddmark={addMark}
      onpoint={(pos: LatLon) => {
        act(() => voyage.declareFix(pos));
      }}
      onerase={erase}
    />
  </section>

  <aside class="panel">
    {#if debrief}
      <section class="card debrief">
        <h2>Debrief</h2>
        <p class="stars" aria-label="{debrief.stars} of 3 stars">
          {'★'.repeat(debrief.stars)}{'☆'.repeat(3 - debrief.stars)}
        </p>
        {#if debrief.aground}
          <p class="bad">You ran aground.</p>
        {:else if debrief.arrived}
          <p class="good">You arrived at {scenario.destination.name}.</p>
        {:else}
          <p>You did not reach {scenario.destination.name}.</p>
        {/if}
        {#if debrief.meanErrorNm === null}
          <p>You declared no fixes, so your navigation could not be scored.</p>
        {:else}
          <p>Mean fix error: <strong>{debrief.meanErrorNm.toFixed(2)} nm</strong></p>
          <table>
            <thead><tr><th>Fix</th><th>Error</th></tr></thead>
            <tbody>
              {#each debrief.fixes as f (f.id)}
                <tr><td>{clockAt(f.timeS)}</td><td>{f.errorNm.toFixed(2)} nm</td></tr>
              {/each}
            </tbody>
          </table>
        {/if}
        <p class="legend">
          <span class="swatch truth"></span> true track and positions ·
          <span class="swatch pencil"></span> your plot
        </p>
        <button class="primary" onclick={restart}>Sail again</button>
      </section>
    {:else}
      <details class="card" open>
        <summary>Briefing</summary>
        <p>{scenario.briefing}</p>
        <ul>
          <li>Departure: {formatLat(scenario.start.lat)} {formatLon(scenario.start.lon)}</li>
          <li>
            Variation: {Math.abs(scenario.variationDeg)}°{scenario.variationDeg < 0 ? 'W' : 'E'}
          </li>
          <li>
            Tidal stream (forecast): {formatBearing(scenario.forecast.current.setDeg)}T
            {scenario.forecast.current.driftKn} kn
          </li>
          <li>
            Leeway: about {Math.abs(scenario.forecast.leewayDeg)}° to {scenario.forecast.leewayDeg <
            0
              ? 'port'
              : 'starboard'}
          </li>
          <li>The log has not been calibrated this season.</li>
        </ul>
        <table class="dev-card">
          <caption>Deviation card (ship's head by steering compass)</caption>
          <tbody>
            {#each deviationCard as d (d.heading)}
              <tr><td>{formatBearing(d.heading)}C</td><td>{fmtDev(d.dev)}</td></tr>
            {/each}
          </tbody>
        </table>
      </details>

      {#if message}
        <p class="card message" role="alert">{message}</p>
      {/if}

      <section class="card">
        <h2>Helm</h2>
        <div class="readings">
          <div>
            <span>Steering compass</span><strong>{formatBearing(view.steeringCompass)}C</strong>
          </div>
          <div><span>Log</span><strong>{view.logReading.toFixed(1)} nm</strong></div>
        </div>
        <form
          class="orders"
          onsubmit={(e) => {
            e.preventDefault();
            act(() => {
              voyage.setOrders({ compassCourse: courseInput, speedKn: speedInput });
            });
            courseInput = view.orders.compassCourse;
            speedInput = view.orders.speedKn;
          }}
        >
          <label>
            Course °C <input type="number" min="0" max="359" bind:value={courseInput} />
          </label>
          <label>
            Speed kn <input
              type="number"
              min="0"
              max={scenario.vessel.maxSpeedKn}
              step="0.5"
              bind:value={speedInput}
            />
          </label>
          <button type="submit" disabled={!ordersChanged}>Give orders</button>
        </form>
        <p class="current-orders">
          Steering {formatBearing(view.orders.compassCourse)}C at {view.orders.speedKn} kn
        </p>
        <div class="advance">
          <span>Run for</span>
          {#each [10, 30, 60] as min (min)}
            <button
              onclick={() => {
                act(() => {
                  voyage.advance(min);
                });
              }}
            >
              {min} min
            </button>
          {/each}
        </div>
      </section>

      <section class="card">
        <h2>Hand-bearing compass</h2>
        {#if view.visibleLandmarks.length === 0}
          <p class="muted">No charted marks in sight.</p>
        {:else}
          <ul class="marks">
            {#each view.visibleLandmarks as l (l.id)}
              <li>
                {l.name}
                <button
                  onclick={() => {
                    act(() => voyage.takeBearing(l.id));
                  }}
                >
                  Take bearing
                </button>
              </li>
            {/each}
          </ul>
        {/if}
        {#if view.observations.length > 0}
          <table>
            <thead><tr><th>Time</th><th>Mark</th><th>Bearing</th></tr></thead>
            <tbody>
              {#each [...view.observations].reverse() as o, i (i)}
                <tr>
                  <td>{clockAt(o.timeS)}</td><td>{o.landmarkName}</td><td>
                    {formatBearing(o.bearingMag)}M
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}
      </section>

      <section class="card">
        <h2>Fixes</h2>
        {#if view.fixes.length === 0}
          <p class="muted">Use the Fix tool to declare where you are.</p>
        {:else}
          <ul class="fixes">
            {#each view.fixes as f (f.id)}
              <li>{clockAt(f.timeS)} · {formatLat(f.pos.lat)} {formatLon(f.pos.lon)}</li>
            {/each}
          </ul>
        {/if}
        <button class="danger" class:primary={confirmEnd} onclick={endVoyage}>
          {confirmEnd ? 'Reveal the truth? Click again' : 'End voyage & debrief'}
        </button>
      </section>
    {/if}

    <section class="card">
      <h2>Logbook</h2>
      <table class="log">
        <thead><tr><th>Time</th><th>Co</th><th>Kn</th><th>Log</th><th>Remarks</th></tr></thead>
        <tbody>
          {#each [...view.log].reverse() as e, i (i)}
            <tr>
              <td>{clockAt(e.timeS)}</td>
              <td>{formatBearing(e.compassCourse)}</td>
              <td>{e.speedKn}</td>
              <td>{e.logNm.toFixed(1)}</td>
              <td>{e.remark}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  </aside>
</div>

<style>
  .app {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 360px;
    grid-template-rows: auto minmax(0, 1fr);
    height: 100vh;
  }
  header {
    grid-column: 1 / -1;
    display: flex;
    align-items: baseline;
    gap: 16px;
    padding: 8px 16px;
    border-bottom: 1px solid var(--line);
  }
  h1 {
    margin: 0;
    font-size: 18px;
    color: var(--accent);
  }
  .subtitle {
    opacity: 0.75;
  }
  .clock {
    margin-left: auto;
    font-size: 20px;
    font-variant-numeric: tabular-nums;
  }
  .chart-area {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-bottom: 1px solid var(--line);
  }
  .toolbar .hint {
    font-size: 12px;
    opacity: 0.75;
  }
  .panel {
    overflow-y: auto;
    border-left: 1px solid var(--line);
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 8px 10px;
  }
  .card h2,
  summary {
    margin: 0 0 6px;
    font-size: 14px;
    font-weight: 600;
    cursor: default;
  }
  summary {
    cursor: pointer;
  }
  .card p,
  .card ul {
    font-size: 13px;
    margin: 4px 0;
  }
  .card ul {
    padding-left: 18px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    text-align: left;
    padding: 2px 4px;
    border-bottom: 1px solid var(--line);
    vertical-align: top;
  }
  caption {
    text-align: left;
    font-size: 12px;
    padding: 4px 0;
    opacity: 0.8;
  }
  .dev-card {
    width: auto;
  }
  .readings {
    display: flex;
    gap: 16px;
  }
  .readings div {
    display: flex;
    flex-direction: column;
  }
  .readings span {
    font-size: 11px;
    opacity: 0.7;
  }
  .readings strong {
    font-size: 20px;
    font-variant-numeric: tabular-nums;
  }
  .orders {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 6px;
    margin-top: 8px;
  }
  .orders label {
    display: flex;
    flex-direction: column;
    font-size: 11px;
  }
  .orders input {
    width: 70px;
  }
  .current-orders {
    opacity: 0.75;
  }
  .advance {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
  }
  .marks li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }
  .marks {
    list-style: none;
    padding: 0 !important;
  }
  .message {
    margin: 0;
    border-color: var(--truth);
    font-size: 13px;
  }
  .muted {
    opacity: 0.7;
  }
  .stars {
    font-size: 28px;
    color: var(--accent);
    margin: 0 !important;
  }
  .good {
    color: var(--good);
  }
  .bad {
    color: var(--truth);
    font-weight: 600;
  }
  .legend {
    font-size: 12px !important;
  }
  .swatch {
    display: inline-block;
    width: 14px;
    height: 3px;
    vertical-align: middle;
  }
  .swatch.truth {
    background: var(--truth);
  }
  .swatch.pencil {
    background: var(--pencil);
  }
  .log td:last-child {
    white-space: normal;
  }
  button.danger {
    margin-top: 6px;
  }

  @media (max-width: 800px) {
    .app {
      grid-template-columns: 1fr;
      grid-template-rows: auto 60vh auto;
      height: auto;
    }
    .panel {
      border-left: none;
      overflow: visible;
    }
  }
</style>
