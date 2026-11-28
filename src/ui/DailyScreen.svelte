<script lang="ts">
  import { regionFor } from '../core/challenge/generate';
  import {
    RATING_EMOJI,
    RATING_LABEL,
    formatError,
    scoreTask,
    type TaskResult,
  } from '../core/challenge/scoring';
  import { DISCIPLINE_LABEL, buildShareText } from '../core/challenge/share';
  import {
    HINT_COST,
    dailyScore,
    directionHint,
    isFinished,
    isSolved,
  } from '../core/challenge/tries';
  import type { Challenge } from '../core/challenge/types';
  import { parseIsoDate, puzzleFileName, weekdayOf } from '../core/daily';
  import type { LatLon } from '../core/geo';
  import Chart from './Chart.svelte';
  import {
    loadProgress,
    loadStats,
    recordCompletion,
    saveProgress,
    type Stats,
  } from './dailyStore';
  import {
    FULL_AIDS,
    TOOL_INFO,
    type ChartMark,
    type PencilLine,
    type Pin,
    type Reveal,
    type Tool,
  } from './plot';

  interface Props {
    /** Puzzle number. */
    n: number;
    /** Today's puzzle counts for stats; archive puzzles are practice. */
    practice: boolean;
    today: number;
  }

  let { n, practice, today }: Props = $props();

  let challenge = $state.raw<Challenge | null>(null);
  let loadError: string | null = $state(null);

  /** One result per try at the ship's position. */
  let tries: TaskResult[] = $state([]);
  let pendingPos: LatLon | null = $state(null);
  let stats: Stats = $state(loadStats(0));
  let shareStatus: string | null = $state(null);

  let tool: Tool = $state('line');
  let lines: PencilLine[] = $state([]);
  /** Clues drawn with the Draw hint (by index). They cost points and show in the share card. */
  let hinted: number[] = $state([]);
  let nextId = 1;

  const TOOLS = [
    { ...TOOL_INFO.line, label: '✏️ Pencil' },
    {
      ...TOOL_INFO.point,
      label: '📍 Mark ship',
      hint: 'Tap the chart where you think the ship is.',
    },
    { ...TOOL_INFO.pan, label: '✋ Move' },
    { ...TOOL_INFO.erase, label: '🧽 Eraser' },
  ];

  $effect(() => {
    const num = n;
    challenge = null;
    loadError = null;
    tries = [];
    pendingPos = null;
    lines = [];
    hinted = [];
    stats = loadStats(today);
    fetch(`${import.meta.env.BASE_URL}daily/${puzzleFileName(num)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Puzzle #${String(num)} is not available yet.`);
        return r.json() as Promise<Challenge>;
      })
      .then((c) => {
        challenge = c;
        const saved = practice ? null : loadProgress(num);
        if (saved) {
          tries = saved.results;
          hinted = saved.hints ?? [];
          for (const i of hinted) addClueLines(i);
        }
      })
      .catch((err: unknown) => {
        loadError = err instanceof Error ? err.message : String(err);
      });
  });

  const region = $derived(challenge ? regionFor(challenge) : null);
  const task = $derived(challenge?.tasks[0]);
  const maxTries = $derived(challenge?.maxTries ?? 3);
  const done = $derived(challenge !== null && isFinished(tries, maxTries));
  const solved = $derived(isSolved(tries));
  const lastTry = $derived(tries.at(-1));
  const weekday = $derived(challenge ? weekdayOf(parseIsoDate(challenge.date)) : '');
  const score = $derived(dailyScore(tries, hinted.length));
  /** Hints unlock after the first try, so everyone starts by drawing the lines themselves. */
  const hintsUnlocked = $derived(tries.length >= 1 || done);

  const chartMarks: ChartMark[] = $derived(
    challenge?.knownPositions.map((k) => ({ pos: k.pos, label: k.label, kind: k.kind })) ?? [],
  );

  const pins: Pin[] = $derived.by(() => {
    const out: Pin[] = tries.flatMap((r, i) =>
      r.answer.type === 'position'
        ? [
            {
              id: 1000 + i,
              pos: r.answer.pos,
              label: `Try ${String(i + 1)}`,
              kind: 'answer' as const,
              erasable: false,
            },
          ]
        : [],
    );
    if (pendingPos) {
      out.push({ id: 1, pos: pendingPos, label: 'Here?', kind: 'pending', erasable: true });
    }
    return out;
  });

  const reveal: Reveal | null = $derived.by(() => {
    if (!done || task?.type !== 'position') return null;
    return {
      track: [],
      points: [{ pos: task.truth, label: task.truthLabel }],
      errors: tries.flatMap((r) =>
        r.answer.type === 'position' ? [{ a: r.answer.pos, b: task.truth }] : [],
      ),
    };
  });

  const hint = $derived.by(() => {
    if (!lastTry || done || task?.type !== 'position' || lastTry.answer.type !== 'position') {
      return null;
    }
    return directionHint(lastTry.answer.pos, task.truth);
  });

  function addClueLines(i: number) {
    for (const l of challenge?.clues[i]?.lines ?? []) lines.push({ id: nextId++, a: l.a, b: l.b });
  }

  /** The Draw hint. Free once the puzzle is over (to study the solution). */
  function useHint(i: number) {
    if (!challenge || hinted.includes(i) || !hintsUnlocked) return;
    addClueLines(i);
    if (done) return;
    hinted = [...hinted, i];
    if (!practice) saveProgress(n, { results: tries, done: false, hints: hinted });
  }

  function submit() {
    if (!challenge || !task || !pendingPos || done) return;
    tries = [...tries, scoreTask(task, { type: 'position', pos: pendingPos })];
    pendingPos = null;
    const finished = isFinished(tries, maxTries);
    if (!practice) {
      saveProgress(n, { results: tries, done: finished, hints: hinted });
      const last = tries.at(-1);
      if (finished && last) stats = recordCompletion(n, [last], dailyScore(tries, hinted.length));
    }
  }

  const shareText = $derived(
    challenge && done
      ? buildShareText({
          challenge,
          results: tries,
          streak: practice ? 0 : stats.streak,
          hints: hinted.length,
          url: `${location.origin}${location.pathname}`,
        })
      : '',
  );

  async function share() {
    shareStatus = null;
    try {
      if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text: shareText });
        return;
      }
      await navigator.clipboard.writeText(shareText);
      shareStatus = 'Copied! Paste it into any chat.';
    } catch {
      shareStatus = 'Could not share automatically. Copy the text below.';
    }
  }

  // Countdown to the next puzzle (local midnight).
  let now = $state(Date.now());
  $effect(() => {
    const id = setInterval(() => (now = Date.now()), 1000);
    return () => {
      clearInterval(id);
    };
  });
  const countdown = $derived.by(() => {
    const d = new Date(now);
    const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    const s = Math.max(0, Math.floor((midnight - now) / 1000));
    const pad = (v: number) => String(v).padStart(2, '0');
    return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  });
</script>

{#if loadError}
  <div class="message">
    <p>{loadError}</p>
    <p><a href="#/archive">Play an earlier puzzle from the archive</a></p>
  </div>
{:else if !challenge || !region || !task}
  <div class="message">Loading puzzle #{n} …</div>
{:else}
  <div class="daily">
    <section class="question card">
      <div class="title-row">
        <span class="meta">
          #{challenge.id} · {weekday}
          <span title="Difficulty">{'⚓'.repeat(challenge.difficulty)}</span>
          · {challenge.disciplines.map((d) => DISCIPLINE_LABEL[d]).join(' · ')}
        </span>
        {#if practice}<span class="badge">Practice</span>{/if}
      </div>
      <h2>{task.prompt}</h2>
      <p class="briefing">{challenge.briefing}</p>

      <ul class="clues">
        {#each challenge.clues as clue, i (i)}
          <li>
            <span>{clue.text}</span>
            <button
              class="draw"
              disabled={!hintsUnlocked || hinted.includes(i)}
              title={hintsUnlocked
                ? `Draw this clue for you (−${String(HINT_COST)} points, shown as 💡 when you share)`
                : 'Hints unlock after your first try'}
              onclick={() => {
                useHint(i);
              }}
            >
              {hinted.includes(i) ? '💡 drawn' : hintsUnlocked ? '💡 Draw' : '🔒 Hint'}
            </button>
          </li>
        {/each}
      </ul>
      <p class="fineprint">
        Draw the clues with the ✏️ pencil: start on a mark and drag. The pencil shows the direction
        and length and snaps to whole degrees. To draw a line of latitude, start the pencil on the
        scale at the side of the chart and slide it up or down. Directions are clockwise from north;
        1 nm is one minute of latitude on the chart's side scale. Stuck? After your first try, 💡
        Draw puts a clue on the chart for −{HINT_COST} points.
      </p>
    </section>

    <section class="chart-area">
      <div class="toolbar" role="toolbar" aria-label="Chart tools">
        {#each TOOLS as t (t.id)}
          <button class:active={tool === t.id} onclick={() => (tool = t.id)} title={t.hint}>
            {t.label}
          </button>
        {/each}
      </div>
      <Chart
        {region}
        {tool}
        aids={FULL_AIDS}
        {lines}
        marks={[]}
        {chartMarks}
        {pins}
        {reveal}
        magnetic={false}
        onaddline={(a: LatLon, b: LatLon) => {
          lines.push({ id: nextId++, a, b });
        }}
        onaddmark={() => {}}
        onpoint={(pos: LatLon) => {
          if (!done) pendingPos = pos;
        }}
        onerase={(kind: 'line' | 'mark' | 'pin', id: number) => {
          if (kind === 'line') lines = lines.filter((l) => l.id !== id);
          else if (kind === 'pin') pendingPos = null;
        }}
      />
    </section>

    <section class="answer-panel card">
      {#if !done}
        {#if lastTry && hint}
          <p class="feedback">
            {RATING_EMOJI[lastTry.rating]} <strong>{formatError(lastTry)} off.</strong>
            The ship is {hint.arrow} <strong>{hint.name}</strong> of your mark.
          </p>
        {/if}
        <div class="answer-row">
          <span class="try">Try {tries.length + 1} of {maxTries}</span>
          <span class="hint">
            {pendingPos
              ? 'Tap again to move your mark.'
              : tool === 'point'
                ? 'Tap the chart where the ship is.'
                : 'Draw your lines, then mark the ship.'}
          </span>
          {#if tool !== 'point'}
            <button onclick={() => (tool = 'point')}>📍 Mark ship</button>
          {/if}
          <button class="primary" disabled={!pendingPos} onclick={submit}>Check position</button>
        </div>
      {:else}
        <div class="result">
          <p class="squares">{tries.map((r) => RATING_EMOJI[r.rating]).join('')}</p>
          <p class="verdict">
            {#if solved}
              Found it in {tries.length}
              {tries.length === 1 ? 'try' : 'tries'}! {lastTry ? RATING_LABEL[lastTry.rating] : ''}
            {:else}
              Not quite: your last mark was {lastTry ? formatError(lastTry) : ''} off.
            {/if}
          </p>
          <p class="explain">{task.explanation}</p>
          <p class="score">
            Score <strong>{score}</strong>/100
            {#if hinted.length > 0}
              <span>· 💡 {hinted.length} {hinted.length === 1 ? 'hint' : 'hints'}</span>
            {/if}
          </p>
          {#if !practice}
            <div class="stats">
              <div><strong>{stats.played}</strong><span>played</span></div>
              <div><strong>{stats.streak}</strong><span>streak</span></div>
              <div><strong>{stats.maxStreak}</strong><span>best</span></div>
            </div>
          {/if}
          <button class="primary share" onclick={share}>Share result</button>
          {#if shareStatus}<p class="fineprint">{shareStatus}</p>{/if}
          <pre class="share-text">{shareText}</pre>
          <details>
            <summary>How to solve it</summary>
            <ol>
              {#each challenge.solution as step, i (i)}<li>{step}</li>{/each}
            </ol>
          </details>
          {#if !practice && n === today}
            <p class="next">Next puzzle in <strong>{countdown}</strong></p>
          {/if}
          <p class="links"><a href="#/archive">Archive</a> · <a href="#/voyage">Free voyage</a></p>
        </div>
      {/if}
    </section>
  </div>
{/if}

<style>
  .message {
    padding: 24px 16px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 10px 12px;
  }
  .daily {
    display: grid;
    grid-template-columns: 1fr;
    grid-template-areas: 'question' 'chart' 'answer';
    gap: 8px;
    padding: 8px;
  }
  .question {
    grid-area: question;
  }
  .chart-area {
    grid-area: chart;
    display: flex;
    flex-direction: column;
    height: min(62vh, calc(100vw + 60px));
    min-height: 320px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .answer-panel {
    grid-area: answer;
  }
  @media (min-width: 900px) {
    .daily {
      grid-template-columns: minmax(0, 1fr) 380px;
      grid-template-rows: auto 1fr;
      grid-template-areas: 'chart question' 'chart answer';
      height: calc(100vh - 51px);
      box-sizing: border-box;
    }
    .chart-area {
      height: auto;
    }
    .question,
    .answer-panel {
      overflow-y: auto;
    }
  }
  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .meta {
    font-size: 12px;
    opacity: 0.8;
  }
  .badge {
    font-size: 11px;
    padding: 1px 6px;
    border: 1px solid var(--accent);
    border-radius: 10px;
    color: var(--accent);
  }
  h2 {
    margin: 4px 0;
    font-size: 20px;
  }
  .briefing {
    margin: 4px 0 8px;
    font-size: 14px;
  }
  .clues {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .clues li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
    border-top: 1px solid var(--line);
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
  .draw {
    white-space: nowrap;
  }
  .fineprint {
    font-size: 12px;
    opacity: 0.7;
    margin: 8px 0 0;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 6px;
    border-bottom: 1px solid var(--line);
    background: var(--panel);
  }
  .feedback {
    margin: 0 0 8px;
    font-size: 15px;
  }
  .answer-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .try {
    font-weight: 600;
  }
  .hint {
    font-size: 13px;
    opacity: 0.75;
    flex: 1;
  }
  .answer-row .primary {
    font-size: 15px;
    padding: 6px 16px;
  }
  .result {
    text-align: center;
  }
  .squares {
    font-size: 40px;
    margin: 4px 0;
    letter-spacing: 4px;
  }
  .verdict {
    font-size: 16px;
    font-weight: 600;
    margin: 4px 0;
  }
  .explain {
    font-size: 14px;
    margin: 4px 0 8px;
  }
  .score {
    margin: 0 0 8px;
  }
  .stats {
    display: flex;
    justify-content: center;
    gap: 24px;
    margin-bottom: 10px;
  }
  .stats div {
    display: flex;
    flex-direction: column;
  }
  .stats strong {
    font-size: 22px;
  }
  .stats span {
    font-size: 11px;
    opacity: 0.7;
  }
  .share {
    font-size: 16px;
    padding: 8px 24px;
  }
  .share-text {
    text-align: left;
    display: inline-block;
    font-size: 13px;
    background: var(--sea);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 8px 10px;
    white-space: pre-wrap;
  }
  .result details {
    text-align: left;
    font-size: 14px;
  }
  .result ol {
    padding-left: 18px;
  }
  .next {
    font-variant-numeric: tabular-nums;
  }
  .links {
    font-size: 13px;
  }
</style>
