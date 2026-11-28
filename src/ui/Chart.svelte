<script lang="ts">
  import { formatBearing, normalizeDeg } from '../core/angle';
  import {
    formatLat,
    formatLon,
    rhumbBearing,
    rhumbDestination,
    rhumbDistanceNm,
    type LatLon,
  } from '../core/geo';
  import { MercatorProjection, type Point } from '../core/projection';
  import type { Scenario } from '../core/scenario';
  import type { Debrief, DeclaredFix } from '../core/voyage';
  import type { DrMark, PencilLine, Tool } from './plot';

  interface Props {
    scenario: Scenario;
    tool: Tool;
    lines: PencilLine[];
    marks: DrMark[];
    fixes: readonly DeclaredFix[];
    fixLabel: (fix: DeclaredFix) => string;
    departureLabel: string;
    debrief: Debrief | null;
    onaddline: (a: LatLon, b: LatLon) => void;
    onaddmark: (pos: LatLon) => void;
    ondeclarefix: (pos: LatLon) => void;
    onerase: (kind: 'line' | 'mark' | 'fix', id: number) => void;
  }

  let {
    scenario,
    tool,
    lines,
    marks,
    fixes,
    fixLabel,
    departureLabel,
    debrief,
    onaddline,
    onaddmark,
    ondeclarefix,
    onerase,
  }: Props = $props();

  const MARGIN = 80;
  const SNAP_PX = 12;

  const proj = $derived(new MercatorProjection(scenario.chartBounds));
  /** Visible chart area. Resets when the scenario changes; pan and zoom overwrite it. */
  let vb = $derived({
    x: -MARGIN,
    y: -MARGIN,
    w: proj.width + 2 * MARGIN,
    h: proj.height + 2 * MARGIN,
  });

  let svgEl: SVGSVGElement | undefined = $state();
  let clientW = $state(1);
  let clientH = $state(1);
  /** Chart units per screen pixel (preserveAspectRatio "meet"). */
  const px = $derived(Math.max(vb.w / clientW, vb.h / clientH));

  let pan: { x: number; y: number; vbx: number; vby: number } | null = null;
  let draft: { a: LatLon; b: LatLon } | null = $state(null);
  let hover: LatLon | null = $state(null);

  const xy = (p: LatLon): Point => proj.toXY(p);

  function toSvg(e: PointerEvent | WheelEvent): Point {
    const ctm = svgEl?.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }

  /** Snap to a charted mark, the departure or a fix when the pointer is close to it. */
  function snapToMark(pt: Point): LatLon | null {
    const candidates: LatLon[] = [
      ...scenario.landmarks.map((l) => l.pos),
      scenario.start,
      ...fixes.map((f) => f.pos),
      ...marks.map((m) => m.pos),
    ];
    for (const c of candidates) {
      const q = xy(c);
      if (Math.hypot(q.x - pt.x, q.y - pt.y) <= SNAP_PX * px) return c;
    }
    return null;
  }

  function rulerEnd(a: LatLon, pt: Point, free: boolean): LatLon {
    const raw = proj.fromXY(pt);
    if (free) return raw;
    const mark = snapToMark(pt);
    if (mark) return mark;
    const brg = Math.round(rhumbBearing(a, raw)) % 360;
    const dist = Math.round(rhumbDistanceNm(a, raw) * 10) / 10;
    return rhumbDestination(a, brg, dist);
  }

  function onpointerdown(e: PointerEvent) {
    if (!svgEl) return;
    if (e.button === 1 || (e.button === 0 && tool === 'pan')) {
      pan = { x: e.clientX, y: e.clientY, vbx: vb.x, vby: vb.y };
      svgEl.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    const pt = toSvg(e);
    const pos = (e.shiftKey ? null : snapToMark(pt)) ?? proj.fromXY(pt);
    if (tool === 'ruler') {
      draft = { a: pos, b: pos };
      svgEl.setPointerCapture(e.pointerId);
    } else if (tool === 'dr') {
      onaddmark(pos);
    } else if (tool === 'fix') {
      ondeclarefix(pos);
    }
  }

  function onpointermove(e: PointerEvent) {
    const pt = toSvg(e);
    hover = proj.fromXY(pt);
    if (pan) {
      vb = {
        ...vb,
        x: pan.vbx - (e.clientX - pan.x) * px,
        y: pan.vby - (e.clientY - pan.y) * px,
      };
    } else if (draft) {
      draft.b = rulerEnd(draft.a, pt, e.shiftKey);
    }
  }

  function onpointerup() {
    if (draft && rhumbDistanceNm(draft.a, draft.b) >= 0.05) onaddline(draft.a, draft.b);
    draft = null;
    pan = null;
  }

  // Wheel zoom needs a non-passive listener so the page does not scroll.
  $effect(() => {
    const el = svgEl;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const pt = toSvg(e);
      const factor = e.deltaY > 0 ? 1.15 : 1 / 1.15;
      const w = Math.min(Math.max(vb.w * factor, proj.width / 25), proj.width * 2);
      const k = w / vb.w;
      vb = { x: pt.x - (pt.x - vb.x) * k, y: pt.y - (pt.y - vb.y) * k, w, h: vb.h * k };
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  });

  // --- Static chart furniture -------------------------------------------------------------

  const minutes = (from: number, to: number) => {
    const out: number[] = [];
    for (let m = Math.ceil(from * 60 - 1e-9); m <= to * 60 + 1e-9; m++) out.push(m);
    return out;
  };
  const latMinutes = $derived(minutes(scenario.chartBounds.south, scenario.chartBounds.north));
  const lonMinutes = $derived(minutes(scenario.chartBounds.west, scenario.chartBounds.east));

  const landPaths = $derived(
    scenario.land.map((l) =>
      l.polygon
        .map((p, i) => {
          const q = xy(p);
          return `${i === 0 ? 'M' : 'L'}${q.x.toFixed(1)},${q.y.toFixed(1)}`;
        })
        .join(' ')
        .concat(' Z'),
    ),
  );

  const rose = $derived.by(() => {
    const b = scenario.chartBounds;
    const c = xy({
      lat: b.south + 0.2 * (b.north - b.south),
      lon: b.east - 0.35 * (b.east - b.west),
    });
    return { c, r: 90 };
  });

  const roseTicks = Array.from({ length: 72 }, (_, i) => i * 5);
  const polar = (c: Point, r: number, deg: number): Point => ({
    x: c.x + r * Math.sin((deg * Math.PI) / 180),
    y: c.y - r * Math.cos((deg * Math.PI) / 180),
  });

  const variationLabel = $derived(
    `Var ${String(Math.abs(scenario.variationDeg))}°${scenario.variationDeg < 0 ? 'W' : 'E'}`,
  );

  const destinationRadius = $derived.by(() => {
    const d = scenario.destination;
    return Math.abs(xy(d.pos).y - xy(rhumbDestination(d.pos, 0, d.radiusNm)).y);
  });

  const draftInfo = $derived.by(() => {
    if (!draft) return null;
    const brg = rhumbBearing(draft.a, draft.b);
    return {
      text: `${formatBearing(brg)}T / ${formatBearing(normalizeDeg(brg + 180))}T · ${rhumbDistanceNm(draft.a, draft.b).toFixed(1)} nm`,
      at: xy(draft.b),
    };
  });
</script>

<div class="chart-wrap" bind:clientWidth={clientW} bind:clientHeight={clientH}>
  <svg
    bind:this={svgEl}
    class="chart tool-{tool}"
    viewBox="{vb.x} {vb.y} {vb.w} {vb.h}"
    role="application"
    aria-label="Nautical chart"
    {onpointerdown}
    {onpointermove}
    {onpointerup}
    onpointerleave={() => (hover = null)}
  >
    <rect class="sea" x="0" y="0" width={proj.width} height={proj.height} />

    <!-- graticule every 5' -->
    {#each latMinutes.filter((m) => m % 5 === 0) as m (m)}
      {@const y = xy({ lat: m / 60, lon: scenario.chartBounds.west }).y}
      <line class="grid" x1="0" y1={y} x2={proj.width} y2={y} />
    {/each}
    {#each lonMinutes.filter((m) => m % 5 === 0) as m (m)}
      {@const x = xy({ lat: scenario.chartBounds.north, lon: m / 60 }).x}
      <line class="grid" x1={x} y1="0" x2={x} y2={proj.height} />
    {/each}

    {#each landPaths as d, i (i)}
      <path class="land" {d} />
    {/each}

    <!-- compass rose: outer ring true, inner arrow magnetic -->
    <g class="rose">
      <circle cx={rose.c.x} cy={rose.c.y} r={rose.r} />
      {#each roseTicks as t (t)}
        {@const len = t % 30 === 0 ? 14 : t % 10 === 0 ? 9 : 5}
        {@const p1 = polar(rose.c, rose.r, t)}
        {@const p2 = polar(rose.c, rose.r - len, t)}
        <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
        {#if t % 30 === 0}
          {@const lp = polar(rose.c, rose.r + 12, t)}
          <text x={lp.x} y={lp.y} class="rose-label" font-size="11">{t}</text>
        {/if}
      {/each}
      {#each [scenario.variationDeg] as v (v)}
        {@const tip = polar(rose.c, rose.r * 0.7, v)}
        {@const tail = polar(rose.c, rose.r * 0.7, v + 180)}
        <line class="mag" x1={tail.x} y1={tail.y} x2={tip.x} y2={tip.y} />
        <circle class="mag-tip" cx={tip.x} cy={tip.y} r="3" />
      {/each}
      <text x={rose.c.x} y={rose.c.y + 36} class="rose-label" font-size="10">{variationLabel}</text>
    </g>

    <!-- destination and departure -->
    <circle
      class="destination"
      cx={xy(scenario.destination.pos).x}
      cy={xy(scenario.destination.pos).y}
      r={destinationRadius}
    />
    <text
      class="label"
      x={xy(scenario.destination.pos).x + destinationRadius + 4 * px}
      y={xy(scenario.destination.pos).y}
      font-size={11 * px}
    >
      {scenario.destination.name}
    </text>
    <g class="fix-symbol">
      <circle cx={xy(scenario.start).x} cy={xy(scenario.start).y} r={6 * px} />
      <circle cx={xy(scenario.start).x} cy={xy(scenario.start).y} r={1.5 * px} class="dot" />
    </g>
    <text
      class="label"
      x={xy(scenario.start).x + 9 * px}
      y={xy(scenario.start).y + 4 * px}
      font-size={11 * px}
    >
      {departureLabel}
    </text>

    <!-- landmarks -->
    {#each scenario.landmarks as l (l.id)}
      {@const p = xy(l.pos)}
      {@const s = 5 * px}
      <g class="landmark {l.kind}">
        {#if l.kind === 'lighthouse'}
          <path class="flare" d="M{p.x},{p.y} l{2.5 * s},{-3.5 * s} a{s},{s} 0 0 1 {s},{s} z" />
          <circle cx={p.x} cy={p.y} r={s * 0.5} />
        {:else if l.kind === 'beacon'}
          <path d="M{p.x},{p.y - s} L{p.x + s},{p.y + s * 0.7} L{p.x - s},{p.y + s * 0.7} Z" />
        {:else if l.kind === 'spire'}
          <circle cx={p.x} cy={p.y} r={s} class="hollow" />
          <line x1={p.x} y1={p.y - 2 * s} x2={p.x} y2={p.y + s} />
          <line x1={p.x - s * 0.6} y1={p.y - 1.4 * s} x2={p.x + s * 0.6} y2={p.y - 1.4 * s} />
        {:else}
          <circle cx={p.x} cy={p.y} r={s} class="hollow" />
          <circle cx={p.x} cy={p.y} r={s * 0.3} />
        {/if}
        <text class="label" x={p.x + 8 * px} y={p.y - 6 * px} font-size={11 * px}>{l.name}</text>
      </g>
    {/each}

    <!-- player's plot -->
    {#each lines as l (l.id)}
      {@const a = xy(l.a)}
      {@const b = xy(l.b)}
      <line class="pencil" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      {#if tool === 'erase'}
        <line
          class="hit"
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke-width={10 * px}
          role="button"
          tabindex="-1"
          onpointerdown={(e) => {
            e.stopPropagation();
            onerase('line', l.id);
          }}
        />
      {/if}
    {/each}

    {#each marks as m (m.id)}
      {@const p = xy(m.pos)}
      {@const s = 6 * px}
      <g
        class="dr"
        role="button"
        tabindex="-1"
        onpointerdown={(e) => {
          if (tool !== 'erase') return;
          e.stopPropagation();
          onerase('mark', m.id);
        }}
      >
        <line x1={p.x - s} y1={p.y} x2={p.x + s} y2={p.y} />
        <line x1={p.x} y1={p.y - s} x2={p.x} y2={p.y + s} />
        <circle class="hit-area" cx={p.x} cy={p.y} r={s * 1.5} />
        <text class="label pencil-label" x={p.x + s + 2 * px} y={p.y - 2 * px} font-size={10 * px}>
          {m.label}
        </text>
      </g>
    {/each}

    {#each fixes as f (f.id)}
      {@const p = xy(f.pos)}
      <g
        class="fix-symbol player"
        role="button"
        tabindex="-1"
        onpointerdown={(e) => {
          if (tool !== 'erase' || debrief) return;
          e.stopPropagation();
          onerase('fix', f.id);
        }}
      >
        <circle cx={p.x} cy={p.y} r={6 * px} />
        <circle cx={p.x} cy={p.y} r={1.5 * px} class="dot" />
        <text class="label pencil-label" x={p.x + 9 * px} y={p.y + 4 * px} font-size={10 * px}>
          {fixLabel(f)}
        </text>
      </g>
    {/each}

    <!-- debrief: the truth -->
    {#if debrief}
      <polyline
        class="true-track"
        points={debrief.trueTrack
          .map((t) => `${String(xy(t.pos).x)},${String(xy(t.pos).y)}`)
          .join(' ')}
      />
      {#each debrief.fixes as f (f.id)}
        {@const a = xy(f.pos)}
        {@const b = xy(f.truePos)}
        <line class="error" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
        <circle class="true-pos" cx={b.x} cy={b.y} r={4 * px} />
      {/each}
      <circle
        class="true-pos final"
        cx={xy(debrief.finalTruePos).x}
        cy={xy(debrief.finalTruePos).y}
        r={6 * px}
      />
    {/if}

    {#if draft && draftInfo}
      {@const a = xy(draft.a)}
      {@const b = xy(draft.b)}
      <line class="ruler" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      <g transform="translate({draftInfo.at.x + 12 * px},{draftInfo.at.y - 12 * px})">
        <rect
          class="readout-bg"
          x={-4 * px}
          y={-14 * px}
          width={190 * px}
          height={20 * px}
          rx={3 * px}
        />
        <text class="readout" font-size={12 * px}>{draftInfo.text}</text>
      </g>
    {/if}

    <!-- border with latitude / longitude scales -->
    <rect class="border" x="0" y="0" width={proj.width} height={proj.height} />
    {#each latMinutes as m (m)}
      {@const y = xy({ lat: m / 60, lon: scenario.chartBounds.west }).y}
      {@const len = m % 5 === 0 ? 12 : 6}
      <line class="tick" x1={-len} y1={y} x2="0" y2={y} />
      <line class="tick" x1={proj.width} y1={y} x2={proj.width + len} y2={y} />
      {#if m % 5 === 0}
        <text class="scale-label" x="-16" y={y + 4} text-anchor="end" font-size="11">
          {formatLat(m / 60).replace(".0'", "'")}
        </text>
      {/if}
    {/each}
    {#each lonMinutes as m (m)}
      {@const x = xy({ lat: scenario.chartBounds.north, lon: m / 60 }).x}
      {@const len = m % 5 === 0 ? 12 : 6}
      <line class="tick" x1={x} y1={-len} x2={x} y2="0" />
      <line class="tick" x1={x} y1={proj.height} x2={x} y2={proj.height + len} />
      {#if m % 5 === 0}
        <text class="scale-label" {x} y="-18" text-anchor="middle" font-size="11">
          {formatLon(m / 60).replace(".0'", "'")}
        </text>
      {/if}
    {/each}
  </svg>

  {#if hover}
    <div class="cursor-pos">{formatLat(hover.lat)} {formatLon(hover.lon)}</div>
  {/if}
</div>

<style>
  .chart-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 320px;
  }
  svg.chart {
    width: 100%;
    height: 100%;
    display: block;
    background: var(--chart-margin);
    touch-action: none;
    user-select: none;
  }
  svg.tool-pan {
    cursor: grab;
  }
  svg.tool-ruler,
  svg.tool-dr,
  svg.tool-fix {
    cursor: crosshair;
  }
  svg.tool-erase {
    cursor: not-allowed;
  }
  .sea {
    fill: var(--sea);
  }
  .grid {
    stroke: var(--grid);
    stroke-width: 0.6;
    vector-effect: non-scaling-stroke;
  }
  .land {
    fill: var(--land);
    stroke: var(--land-edge);
    stroke-width: 1.2;
    vector-effect: non-scaling-stroke;
  }
  .border {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
  .tick {
    stroke: var(--ink);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .scale-label,
  .label,
  .rose-label {
    fill: var(--ink);
    font-family: Georgia, 'Times New Roman', serif;
  }
  .rose-label {
    text-anchor: middle;
    dominant-baseline: middle;
    fill: var(--magenta);
  }
  .rose circle {
    fill: none;
    stroke: var(--magenta);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .rose line {
    stroke: var(--magenta);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .rose .mag {
    stroke-width: 1.5;
  }
  .rose .mag-tip {
    fill: var(--magenta);
  }
  .landmark path,
  .landmark circle {
    fill: var(--ink);
  }
  .landmark line {
    stroke: var(--ink);
    stroke-width: 1.2;
    vector-effect: non-scaling-stroke;
  }
  .landmark .hollow {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.2;
    vector-effect: non-scaling-stroke;
  }
  .landmark .flare {
    fill: var(--magenta);
    opacity: 0.85;
  }
  .destination {
    fill: none;
    stroke: var(--magenta);
    stroke-dasharray: 4 3;
    stroke-width: 1.2;
    vector-effect: non-scaling-stroke;
  }
  .fix-symbol circle {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
  .fix-symbol .dot {
    fill: var(--ink);
  }
  .fix-symbol.player circle {
    stroke: var(--pencil);
  }
  .fix-symbol.player .dot {
    fill: var(--pencil);
  }
  .pencil {
    stroke: var(--pencil);
    stroke-width: 1.3;
    vector-effect: non-scaling-stroke;
  }
  .pencil-label {
    fill: var(--pencil);
  }
  .dr line {
    stroke: var(--pencil);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
  .hit,
  .hit-area {
    stroke: transparent;
    fill: transparent;
    cursor: pointer;
  }
  .ruler {
    stroke: var(--accent);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
  .readout-bg {
    fill: var(--panel);
    opacity: 0.92;
  }
  .readout {
    fill: var(--ink);
    font-variant-numeric: tabular-nums;
  }
  .true-track {
    fill: none;
    stroke: var(--truth);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
  .error {
    stroke: var(--truth);
    stroke-dasharray: 3 2;
    stroke-width: 1.2;
    vector-effect: non-scaling-stroke;
  }
  .true-pos {
    fill: var(--truth);
  }
  .true-pos.final {
    fill: none;
    stroke: var(--truth);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
  .cursor-pos {
    position: absolute;
    left: 8px;
    bottom: 8px;
    padding: 2px 6px;
    background: var(--panel);
    border-radius: 4px;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }
</style>
