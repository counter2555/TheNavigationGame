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
  import type { Region } from '../core/scenario';
  import type { ChartMark, DrMark, LineAids, PencilLine, Pin, Reveal, Tool } from './plot';

  interface Props {
    region: Region;
    tool: Tool;
    aids: LineAids;
    lines: PencilLine[];
    marks: DrMark[];
    chartMarks: ChartMark[];
    pins: Pin[];
    reveal: Reveal | null;
    /** Show the magnetic arrow and variation on the compass rose. */
    magnetic?: boolean;
    onaddline: (a: LatLon, b: LatLon) => void;
    onaddmark: (pos: LatLon) => void;
    onpoint: (pos: LatLon) => void;
    onerase: (kind: 'line' | 'mark' | 'pin', id: number) => void;
  }

  let {
    region,
    tool,
    aids,
    lines,
    marks,
    chartMarks,
    pins,
    reveal,
    magnetic = true,
    onaddline,
    onaddmark,
    onpoint,
    onerase,
  }: Props = $props();

  const MARGIN = 80;
  const SNAP_PX = 14;

  const proj = $derived(new MercatorProjection(region.chartBounds));
  /** Visible chart area. Resets when the region changes; pan and zoom overwrite it. */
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

  type Drag =
    | { kind: 'pan'; x: number; y: number; vbx: number; vby: number }
    | { kind: 'line' | 'dividers'; a: LatLon; b: LatLon }
    /** Pencil started on a border scale: a full parallel of latitude or meridian. */
    | { kind: 'scale'; axis: 'lat' | 'lon'; a: LatLon; b: LatLon };
  let drag: Drag | null = $state(null);
  let hover: LatLon | null = $state(null);

  /** Active touch pointers, for pinch zoom. */
  // Not reactive on purpose: only read inside event handlers.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch: { dist: number; vb: typeof vb; mid: Point } | null = null;

  const xy = (p: LatLon): Point => proj.toXY(p);

  function clientToSvg(clientX: number, clientY: number): Point {
    const ctm = svgEl?.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }

  /** Snap to a charted mark, a known position or a player's mark when the pointer is close. */
  function snapToMark(pt: Point): LatLon | null {
    const candidates: LatLon[] = [
      ...region.landmarks.map((l) => l.pos),
      ...chartMarks.map((m) => m.pos),
      ...pins.map((p) => p.pos),
      ...marks.map((m) => m.pos),
      // Line ends, so a leg or an intercept can be continued exactly where the last one ended.
      ...lines.flatMap((l) => [l.a, l.b]),
    ];
    for (const c of candidates) {
      const q = xy(c);
      if (Math.hypot(q.x - pt.x, q.y - pt.y) <= SNAP_PX * px) return c;
    }
    return null;
  }

  function lineEnd(a: LatLon, pt: Point, free: boolean): LatLon {
    const raw = proj.fromXY(pt);
    if (free) return raw;
    const mark = snapToMark(pt);
    if (mark) return mark;
    if (aids.angle !== 'snap' && aids.distance !== 'snap') return raw;
    let brg = rhumbBearing(a, raw);
    let dist = rhumbDistanceNm(a, raw);
    if (aids.angle === 'snap') brg = Math.round(brg) % 360;
    if (aids.distance === 'snap') dist = Math.round(dist * 10) / 10;
    return rhumbDestination(a, brg, dist);
  }

  /** A parallel or meridian across the whole chart through the pointer, snapped to 0.1′. */
  function scaleLine(axis: 'lat' | 'lon', pt: Point): { a: LatLon; b: LatLon } {
    const b = region.chartBounds;
    const p = proj.fromXY(pt);
    const snap = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, Math.round(v * 600) / 600));
    if (axis === 'lat') {
      const lat = snap(p.lat, b.south, b.north);
      return { a: { lat, lon: b.west }, b: { lat, lon: b.east } };
    }
    const lon = snap(p.lon, b.west, b.east);
    return { a: { lat: b.north, lon }, b: { lat: b.south, lon } };
  }

  /** Which border scale a point is on, if any (the margins outside the chart frame). */
  function scaleAt(pt: Point): 'lat' | 'lon' | null {
    const inX = pt.x >= 0 && pt.x <= proj.width;
    const inY = pt.y >= 0 && pt.y <= proj.height;
    if (inY && (pt.x < 0 || pt.x > proj.width)) return 'lat';
    if (inX && (pt.y < 0 || pt.y > proj.height)) return 'lon';
    return null;
  }

  function zoomAt(pt: Point, factor: number) {
    const w = Math.min(Math.max(vb.w * factor, proj.width / 25), proj.width * 2);
    const k = w / vb.w;
    vb = { x: pt.x - (pt.x - vb.x) * k, y: pt.y - (pt.y - vb.y) * k, w, h: vb.h * k };
  }

  function onpointerdown(e: PointerEvent) {
    if (!svgEl) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      svgEl.setPointerCapture(e.pointerId);
    } catch {
      // Capture can fail for pointers the browser no longer tracks; dragging still works.
    }
    if (pointers.size === 2) {
      // Second finger: switch to pinch zoom and drop whatever the first finger started.
      const [p1, p2] = [...pointers.values()];
      if (p1 && p2) {
        pinch = {
          dist: Math.hypot(p1.x - p2.x, p1.y - p2.y),
          vb: { ...vb },
          mid: clientToSvg((p1.x + p2.x) / 2, (p1.y + p2.y) / 2),
        };
      }
      drag = null;
      return;
    }
    if (e.button === 1 || (e.button === 0 && tool === 'pan')) {
      drag = { kind: 'pan', x: e.clientX, y: e.clientY, vbx: vb.x, vby: vb.y };
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    const pt = clientToSvg(e.clientX, e.clientY);
    const pos = (e.shiftKey ? null : snapToMark(pt)) ?? proj.fromXY(pt);
    const axis = tool === 'line' ? scaleAt(pt) : null;
    if (axis) drag = { kind: 'scale', axis, ...scaleLine(axis, pt) };
    else if (tool === 'line' || tool === 'dividers') drag = { kind: tool, a: pos, b: pos };
    else if (tool === 'dr') onaddmark(pos);
    // Answers and fixes go exactly where the player taps: snapping would pull them onto a
    // nearby line end or mark and quietly change the answer.
    else if (tool === 'point') onpoint(proj.fromXY(pt));
  }

  function onpointermove(e: PointerEvent) {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      if (!p1 || !p2) return;
      const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      vb = { ...pinch.vb };
      zoomAt(pinch.mid, pinch.dist / Math.max(dist, 1));
      return;
    }
    const pt = clientToSvg(e.clientX, e.clientY);
    hover = proj.fromXY(pt);
    if (!drag) return;
    if (drag.kind === 'pan') {
      vb = {
        ...vb,
        x: drag.vbx - (e.clientX - drag.x) * px,
        y: drag.vby - (e.clientY - drag.y) * px,
      };
    } else if (drag.kind === 'scale') {
      const line = scaleLine(drag.axis, pt);
      drag.a = line.a;
      drag.b = line.b;
    } else if (drag.kind === 'line') {
      drag.b = lineEnd(drag.a, pt, e.shiftKey);
    } else {
      drag.b = e.shiftKey ? proj.fromXY(pt) : (snapToMark(pt) ?? proj.fromXY(pt));
    }
  }

  function onpointerup(e: PointerEvent) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (
      (drag?.kind === 'line' || drag?.kind === 'scale') &&
      rhumbDistanceNm(drag.a, drag.b) >= 0.05
    ) {
      onaddline(drag.a, drag.b);
    }
    drag = null;
  }

  // Wheel zoom needs a non-passive listener so the page does not scroll.
  $effect(() => {
    const el = svgEl;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(clientToSvg(e.clientX, e.clientY), e.deltaY > 0 ? 1.15 : 1 / 1.15);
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
  const latMinutes = $derived(minutes(region.chartBounds.south, region.chartBounds.north));
  const lonMinutes = $derived(minutes(region.chartBounds.west, region.chartBounds.east));

  const landPaths = $derived(
    region.land.map((l) =>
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
    const b = region.chartBounds;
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
    `Var ${String(Math.abs(region.variationDeg))}°${region.variationDeg < 0 ? 'W' : 'E'}`,
  );

  const radiusUnits = (pos: LatLon, nm: number) =>
    Math.abs(xy(pos).y - xy(rhumbDestination(pos, 0, nm)).y);

  const readout = $derived.by(() => {
    if (!drag || drag.kind === 'pan') return null;
    if (drag.kind === 'scale') {
      const text = drag.axis === 'lat' ? formatLat(drag.a.lat) : formatLon(drag.a.lon);
      const at = xy(drag.axis === 'lat' ? drag.a : drag.b);
      return { text, at: drag.axis === 'lat' ? { x: at.x + 10 * px, y: at.y } : at };
    }
    const dist = rhumbDistanceNm(drag.a, drag.b);
    const parts: string[] = [];
    if (drag.kind === 'dividers') {
      parts.push(`${dist.toFixed(2)} nm`);
    } else {
      const brg = rhumbBearing(drag.a, drag.b);
      if (aids.angle === 'snap') {
        parts.push(`${formatBearing(brg)}T / ${formatBearing(normalizeDeg(brg + 180))}T`);
      } else if (aids.angle === 'readout') {
        parts.push(`${normalizeDeg(brg).toFixed(1)}°T`);
      }
      if (aids.distance === 'snap') parts.push(`${dist.toFixed(1)} nm`);
    }
    return parts.length ? { text: parts.join(' · '), at: xy(drag.b) } : null;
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
    onpointercancel={onpointerup}
    onpointerleave={() => (hover = null)}
  >
    <rect class="sea" x="0" y="0" width={proj.width} height={proj.height} />

    <!-- graticule every 5' -->
    {#each latMinutes.filter((m) => m % 5 === 0) as m (m)}
      {@const y = xy({ lat: m / 60, lon: region.chartBounds.west }).y}
      <line class="grid" x1="0" y1={y} x2={proj.width} y2={y} />
    {/each}
    {#each lonMinutes.filter((m) => m % 5 === 0) as m (m)}
      {@const x = xy({ lat: region.chartBounds.north, lon: m / 60 }).x}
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
      {#each magnetic ? [region.variationDeg] : [] as v (v)}
        {@const tip = polar(rose.c, rose.r * 0.7, v)}
        {@const tail = polar(rose.c, rose.r * 0.7, v + 180)}
        <line class="mag" x1={tail.x} y1={tail.y} x2={tip.x} y2={tip.y} />
        <circle class="mag-tip" cx={tip.x} cy={tip.y} r="3" />
      {/each}
      {#if magnetic}
        <text x={rose.c.x} y={rose.c.y + 36} class="rose-label" font-size="10">
          {variationLabel}
        </text>
      {/if}
    </g>

    <!-- landmarks -->
    {#each region.landmarks as l (l.id)}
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

    <!-- briefing marks: departure fix, DR, destination -->
    {#each chartMarks as m, i (i)}
      {@const p = xy(m.pos)}
      {#if m.kind === 'destination'}
        {@const r = radiusUnits(m.pos, m.radiusNm ?? 0.5)}
        <circle class="destination" cx={p.x} cy={p.y} {r} />
        <text class="label" x={p.x + r + 4 * px} y={p.y} font-size={11 * px}>{m.label}</text>
      {:else if m.kind === 'fix'}
        <g class="fix-symbol">
          <circle cx={p.x} cy={p.y} r={6 * px} />
          <circle cx={p.x} cy={p.y} r={1.5 * px} class="dot" />
        </g>
        <text class="label" x={p.x + 9 * px} y={p.y + 4 * px} font-size={11 * px}>{m.label}</text>
      {:else}
        <g class="known-dr">
          <line x1={p.x - 6 * px} y1={p.y} x2={p.x + 6 * px} y2={p.y} />
          <line x1={p.x} y1={p.y - 6 * px} x2={p.x} y2={p.y + 6 * px} />
        </g>
        <text class="label" x={p.x + 9 * px} y={p.y - 3 * px} font-size={11 * px}>{m.label}</text>
      {/if}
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
          stroke-width={14 * px}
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

    {#each pins as f (f.id)}
      {@const p = xy(f.pos)}
      <g
        class="fix-symbol player {f.kind}"
        role="button"
        tabindex="-1"
        onpointerdown={(e) => {
          if (tool !== 'erase' || !f.erasable) return;
          e.stopPropagation();
          onerase('pin', f.id);
        }}
      >
        <circle cx={p.x} cy={p.y} r={7 * px} />
        <circle cx={p.x} cy={p.y} r={1.5 * px} class="dot" />
        <text class="label pencil-label" x={p.x + 10 * px} y={p.y + 4 * px} font-size={10 * px}>
          {f.label}
        </text>
      </g>
    {/each}

    <!-- reveal: the truth -->
    {#if reveal}
      {#if reveal.track.length > 1}
        <polyline
          class="true-track"
          points={reveal.track.map((t) => `${String(xy(t).x)},${String(xy(t).y)}`).join(' ')}
        />
      {/if}
      {#each reveal.errors as err, i (i)}
        {@const a = xy(err.a)}
        {@const b = xy(err.b)}
        <line class="error" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      {/each}
      {#each reveal.points as t, i (i)}
        {@const p = xy(t.pos)}
        <circle class="true-pos" cx={p.x} cy={p.y} r={4.5 * px} />
        <text class="label truth-label" x={p.x + 8 * px} y={p.y + 14 * px} font-size={10 * px}>
          {t.label}
        </text>
      {/each}
    {/if}

    {#if drag && drag.kind !== 'pan'}
      {@const a = xy(drag.a)}
      {@const b = xy(drag.b)}
      <line
        class={drag.kind === 'dividers' ? 'dividers' : 'ruler'}
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
      />
      {#if readout}
        <g transform="translate({readout.at.x + 12 * px},{readout.at.y - 12 * px})">
          <rect
            class="readout-bg"
            x={-4 * px}
            y={-14 * px}
            width={(readout.text.length * 6.6 + 8) * px}
            height={20 * px}
            rx={3 * px}
          />
          <text class="readout" font-size={12 * px}>{readout.text}</text>
        </g>
      {/if}
    {/if}

    <!-- border with latitude / longitude scales -->
    <rect class="border" x="0" y="0" width={proj.width} height={proj.height} />
    {#each latMinutes as m (m)}
      {@const y = xy({ lat: m / 60, lon: region.chartBounds.west }).y}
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
      {@const x = xy({ lat: region.chartBounds.north, lon: m / 60 }).x}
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
    min-height: 260px;
  }
  svg.chart {
    width: 100%;
    height: 100%;
    display: block;
    background: var(--chart-margin);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  svg.tool-pan {
    cursor: grab;
  }
  svg.tool-line,
  svg.tool-dividers,
  svg.tool-dr,
  svg.tool-point {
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
  .fix-symbol circle,
  .known-dr line {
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
  .fix-symbol.pending circle {
    stroke: var(--accent);
    stroke-width: 2.5;
  }
  .fix-symbol.pending .dot {
    fill: var(--accent);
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
  .dividers {
    stroke: var(--accent);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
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
  .truth-label {
    fill: var(--truth);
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
