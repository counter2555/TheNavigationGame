<script lang="ts">
  import { formatBearing } from '../../../src/core/angle';
  import {
    CHART,
    LIGHTHOUSE,
    START,
    bearingDeg,
    createVoyage,
    distanceNm,
    formatTime,
    svgPoint,
    type Point,
  } from '../../shared/model';

  const voyage = createVoyage(START, 60, 6);
  voyage.setTime(3);
  const END = voyage.get().pos;
  voyage.setTime(0);

  type Handle = 'a' | 'b';
  const gridLines = Array.from({ length: 15 }, (_, i) => i * 40);

  let ship = $state(voyage.get());
  $effect(() =>
    voyage.subscribe(() => {
      ship = voyage.get();
    }),
  );

  let ruler: Record<Handle, Point> = $state({ a: { x: 200, y: 260 }, b: { x: 360, y: 160 } });
  let drag: Handle | null = $state(null);
  let svg: SVGSVGElement | undefined = $state();

  function onPointerMove(e: PointerEvent) {
    if (!drag || !svg) return;
    ruler[drag] = svgPoint(svg, e.clientX, e.clientY);
  }

  function startDrag(h: Handle, e: PointerEvent) {
    svg?.setPointerCapture(e.pointerId);
    drag = h;
  }
</script>

<div class="layout">
  <svg
    bind:this={svg}
    class="chart"
    viewBox="0 0 {CHART.width} {CHART.height}"
    role="application"
    onpointermove={onPointerMove}
    onpointerup={() => (drag = null)}
  >
    {#each gridLines as v (v)}
      <line class="grid" x1={v} y1={0} x2={v} y2={CHART.height} />
      <line class="grid" x1={0} y1={v} x2={CHART.width} y2={v} />
    {/each}
    <polygon class="land" points="440,60 500,45 535,85 495,120 450,105" />
    <circle cx={LIGHTHOUSE.x} cy={LIGHTHOUSE.y} r={4} fill="#c0392b" />
    <line class="track" x1={START.x} y1={START.y} x2={END.x} y2={END.y} />
    <circle class="ship" cx={ship.pos.x} cy={ship.pos.y} r={6} />
    <line class="ruler" x1={ruler.a.x} y1={ruler.a.y} x2={ruler.b.x} y2={ruler.b.y} />
    {#each ['a', 'b'] as const as h (h)}
      <circle
        class="handle"
        cx={ruler[h].x}
        cy={ruler[h].y}
        r={8}
        role="slider"
        aria-valuenow={0}
        tabindex="0"
        onpointerdown={(e) => startDrag(h, e)}
      />
    {/each}
  </svg>

  <dl class="panel">
    <dt>Time</dt>
    <dd>
      <input
        type="range"
        min={0}
        max={3}
        step={0.05}
        value={ship.timeH}
        oninput={(e) => voyage.setTime(Number(e.currentTarget.value))}
      />
      {formatTime(ship.timeH)}
    </dd>
    <dt>Ruler bearing</dt>
    <dd>{formatBearing(bearingDeg(ruler.a, ruler.b))}</dd>
    <dt>Ruler distance</dt>
    <dd>{distanceNm(ruler.a, ruler.b).toFixed(1)} nm</dd>
    <dt>Lighthouse from ship</dt>
    <dd>
      {formatBearing(bearingDeg(ship.pos, LIGHTHOUSE))} · {distanceNm(ship.pos, LIGHTHOUSE).toFixed(
        1,
      )} nm
    </dd>
  </dl>
</div>
