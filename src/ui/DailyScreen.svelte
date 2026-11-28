<script lang="ts">
  import { formatBearing } from '../core/angle';
  import { regionFor } from '../core/challenge/generate';
  import { KIT_ITEMS } from '../core/challenge/kit';
  import {
    RATING_EMOJI,
    RATING_LABEL,
    formatError,
    overallScore,
    scoreTask,
    type TaskResult,
  } from '../core/challenge/scoring';
  import { DISCIPLINE_LABEL, buildShareText } from '../core/challenge/share';
  import type { Answer, Challenge } from '../core/challenge/types';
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
    TOOL_INFO,
    aidsForKit,
    type ChartMark,
    type DrMark,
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

  let results: TaskResult[] = $state([]);
  /** Index of the task whose feedback is showing, or null while answering. */
  let feedbackFor: number | null = $state(null);
  let pendingPos: LatLon | null = $state(null);
  let numberInput = $state('');
  let stats: Stats = $state(loadStats(0));
  let shareStatus: string | null = $state(null);

  let tool: Tool = $state('line');
  let lines: PencilLine[] = $state([]);
  let marks: DrMark[] = $state([]);
  let nextId = 1;

  $effect(() => {
    const num = n;
    challenge = null;
    loadError = null;
    results = [];
    feedbackFor = null;
    pendingPos = null;
    lines = [];
    marks = [];
    stats = loadStats(today);
    fetch(`${import.meta.env.BASE_URL}daily/${puzzleFileName(num)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Puzzle #${String(num)} is not available yet.`);
        return r.json() as Promise<Challenge>;
      })
      .then((c) => {
        challenge = c;
        const saved = practice ? null : loadProgress(num);
        if (saved) results = saved.results;
      })
      .catch((err: unknown) => {
        loadError = err instanceof Error ? err.message : String(err);
      });
  });

  const region = $derived(challenge ? regionFor(challenge) : null);
  const taskIndex = $derived(results.length);
  const done = $derived(challenge !== null && results.length >= challenge.tasks.length);
  const task = $derived(challenge && !done ? challenge.tasks[taskIndex] : undefined);
  const aids = $derived(aidsForKit(challenge?.kit ?? []));
  const score = $derived(overallScore(results));
  const weekday = $derived(challenge ? weekdayOf(parseIsoDate(challenge.date)) : '');

  const tools = $derived(
    (['pan', 'line', 'dividers', 'dr', 'point', 'erase'] as const)
      .filter((id) => id !== 'dividers' || challenge?.kit.includes('dividers'))
      .map((id) =>
        id === 'point'
          ? { ...TOOL_INFO.point, label: 'Answer ○', hint: 'Tap the chart to place your answer.' }
          : TOOL_INFO[id],
      ),
  );

  const chartMarks: ChartMark[] = $derived(
    challenge?.knownPositions.map((k) => ({ pos: k.pos, label: k.label, kind: k.kind })) ?? [],
  );

  const pins: Pin[] = $derived.by(() => {
    const out: Pin[] = [];
    results.forEach((r, i) => {
      if (r.answer.type === 'position') {
        out.push({
          id: 1000 + i,
          pos: r.answer.pos,
          label: 'Your answer',
          kind: 'answer',
          erasable: false,
        });
      }
    });
    if (pendingPos)
      out.push({ id: 1, pos: pendingPos, label: 'Answer?', kind: 'pending', erasable: true });
    return out;
  });

  const reveal: Reveal | null = $derived.by(() => {
    if (!challenge) return null;
    const points: Reveal['points'] = [];
    const errors: Reveal['errors'] = [];
    results.forEach((r, i) => {
      const t = challenge?.tasks[i];
      if (t?.type === 'position' && r.answer.type === 'position') {
        points.push({ pos: t.truth, label: t.truthLabel });
        errors.push({ a: r.answer.pos, b: t.truth });
      }
    });
    return points.length ? { track: [], points, errors } : null;
  });

  const parsedNumber = $derived.by(() => {
    const v = Number(numberInput.replace(',', '.'));
    return numberInput.trim() !== '' && Number.isFinite(v) ? v : null;
  });

  const canSubmit = $derived(
    task !== undefined &&
      feedbackFor === null &&
      (task.type === 'position' ? pendingPos !== null : parsedNumber !== null),
  );

  function submit() {
    if (!challenge || !task || !canSubmit) return;
    let answer: Answer;
    if (task.type === 'position' && pendingPos) answer = { type: 'position', pos: pendingPos };
    else if (task.type === 'direction') answer = { type: 'direction', deg: parsedNumber ?? 0 };
    else answer = { type: 'distance', nm: parsedNumber ?? 0 };
    const result = scoreTask(task, answer);
    results = [...results, result];
    feedbackFor = results.length - 1;
    pendingPos = null;
    numberInput = '';
    const finished = results.length >= challenge.tasks.length;
    if (!practice) {
      saveProgress(n, { results, done: finished });
      if (finished) stats = recordCompletion(n, results, overallScore(results));
    }
  }

  function next() {
    feedbackFor = null;
  }

  const shareText = $derived(
    challenge && done
      ? buildShareText({
          challenge,
          results,
          streak: practice ? 0 : stats.streak,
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
      shareStatus = 'Copied to the clipboard. Paste it into any chat.';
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

  function onkeydown(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = tools.find((x) => x.key === e.key.toLowerCase());
    if (t) tool = t.id;
  }

  const fmtDev = (d: number) => `${Math.abs(d).toFixed(1)}°${d < 0 ? 'W' : d > 0 ? 'E' : ''}`;
</script>

<svelte:window {onkeydown} />

{#if loadError}
  <div class="message card">
    <p>{loadError}</p>
    <p><a href="#/archive">Play an earlier puzzle from the archive</a></p>
  </div>
{:else if !challenge || !region}
  <div class="message">Loading puzzle #{n} …</div>
{:else}
  <div class="daily">
    <section class="briefing">
      <div class="title-row">
        <h2>
          #{challenge.id} · {weekday}
          <span class="anchors" title="Difficulty">{'⚓'.repeat(challenge.difficulty)}</span>
        </h2>
        {#if practice}<span class="badge">Practice</span>{/if}
      </div>
      <p class="disciplines">
        {challenge.disciplines.map((d) => DISCIPLINE_LABEL[d]).join(' · ')} — {challenge.title}
      </p>
      <details open={!done}>
        <summary>Briefing</summary>
        <p>{challenge.briefing}</p>

        {#if challenge.log.length > 0}
          <table>
            <caption>Log extract</caption>
            <thead><tr><th>Time</th><th>Course</th><th>Log</th><th>Remarks</th></tr></thead>
            <tbody>
              {#each challenge.log as row, i (i)}
                <tr>
                  <td>{row.time}</td>
                  <td>
                    {row.compassCourse === null ? '–' : `${formatBearing(row.compassCourse)}C`}
                  </td>
                  <td>{row.logNm === null ? '–' : row.logNm.toFixed(1)}</td>
                  <td>{row.remark}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}

        {#if challenge.observations.length > 0 && challenge.template !== 'distance-off'}
          <table>
            <caption>Observations</caption>
            <thead><tr><th>Time</th><th>Mark</th><th>Reading</th></tr></thead>
            <tbody>
              {#each challenge.observations as o, i (i)}
                <tr><td>{o.time}</td><td>{o.mark}</td><td>{o.reading}</td></tr>
              {/each}
            </tbody>
          </table>
        {/if}

        {#if challenge.deviationCard.length > 0}
          <table class="dev-card">
            <caption>Deviation card (ship's head °C → deviation)</caption>
            <tbody>
              <tr>
                {#each challenge.deviationCard as d (d.heading)}<th>
                    {formatBearing(d.heading)}
                  </th>{/each}
              </tr>
              <tr>
                {#each challenge.deviationCard as d (d.heading)}<td>
                    {fmtDev(d.deviation)}
                  </td>{/each}
              </tr>
            </tbody>
          </table>
        {/if}
      </details>

      <div class="kit" aria-label="Today's kit">
        <span class="kit-label">🧰 Today's kit</span>
        {#each challenge.kit as k (k)}
          <span class="chip" title={KIT_ITEMS[k].description}>{KIT_ITEMS[k].label}</span>
        {/each}
        {#each challenge.missing as k (k)}
          <span class="chip missing" title="Lost overboard today">{KIT_ITEMS[k].label}</span>
        {/each}
        {#each challenge.conditions as c (c)}
          <span class="chip condition">{c}</span>
        {/each}
      </div>
    </section>

    <section class="chart-area">
      <div class="toolbar" role="toolbar" aria-label="Chart tools">
        {#each tools as t (t.id)}
          <button
            class:active={tool === t.id}
            disabled={t.id === 'point' && task?.type !== 'position'}
            onclick={() => (tool = t.id)}
            title="{t.hint} (key {t.key.toUpperCase()})"
          >
            {t.label}
          </button>
        {/each}
      </div>
      <Chart
        {region}
        {tool}
        {aids}
        {lines}
        {marks}
        {chartMarks}
        {pins}
        {reveal}
        onaddline={(a: LatLon, b: LatLon) => {
          lines.push({ id: nextId++, a, b });
        }}
        onaddmark={(pos: LatLon) => {
          marks.push({ id: nextId++, pos, label: 'DR' });
        }}
        onpoint={(pos: LatLon) => {
          if (task?.type === 'position' && feedbackFor === null) pendingPos = pos;
        }}
        onerase={(kind: 'line' | 'mark' | 'pin', id: number) => {
          if (kind === 'line') lines = lines.filter((l) => l.id !== id);
          else if (kind === 'mark') marks = marks.filter((m) => m.id !== id);
          else pendingPos = null;
        }}
      />
    </section>

    <section class="task-panel">
      {#if feedbackFor !== null}
        {@const r = results[feedbackFor]}
        {@const t = challenge.tasks[feedbackFor]}
        {#if r && t}
          <div class="feedback {r.rating}">
            <p class="rating">
              {RATING_EMOJI[r.rating]} <strong>{RATING_LABEL[r.rating]}</strong> · {formatError(r)} off
            </p>
            <p>{t.explanation}</p>
            <button class="primary" onclick={next}>
              {done ? 'See your result' : 'Next task'}
            </button>
          </div>
        {/if}
      {:else if task}
        <p class="step">Task {taskIndex + 1} of {challenge.tasks.length}</p>
        <p class="prompt">{task.prompt}</p>
        <form
          class="answer"
          onsubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {#if task.type === 'position'}
            <span class="hint">
              {pendingPos
                ? 'Answer placed. Tap again to move it.'
                : 'Use “Answer ○” and tap the chart.'}
            </span>
            {#if tool !== 'point'}
              <button type="button" onclick={() => (tool = 'point')}>Place answer</button>
            {/if}
          {:else}
            <label>
              <input
                type="text"
                inputmode="decimal"
                autocomplete="off"
                placeholder={task.type === 'direction' ? '000' : '0.0'}
                bind:value={numberInput}
              />
              {task.type === 'direction' ? `°${task.reference}` : 'nm'}
            </label>
          {/if}
          <button class="primary" type="submit" disabled={!canSubmit}>Submit answer</button>
        </form>
        <p class="note">One try per task. Your answer is final once submitted.</p>
      {:else if done}
        <div class="result">
          <p class="squares">{results.map((r) => RATING_EMOJI[r.rating]).join('')}</p>
          <p class="score">Score <strong>{score}</strong>/100</p>
          {#if !practice}
            <div class="stats">
              <div><strong>{stats.played}</strong><span>played</span></div>
              <div><strong>{stats.streak}</strong><span>streak</span></div>
              <div><strong>{stats.maxStreak}</strong><span>best</span></div>
            </div>
          {/if}
          <button class="primary share" onclick={share}>Share result</button>
          {#if shareStatus}<p class="note">{shareStatus}</p>{/if}
          <pre class="share-text">{shareText}</pre>
          <details>
            <summary>How an expert solved it</summary>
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
  .daily {
    display: grid;
    grid-template-columns: 1fr;
    grid-template-areas: 'briefing' 'chart' 'task';
    gap: 8px;
    padding: 8px;
  }
  .briefing {
    grid-area: briefing;
  }
  .chart-area {
    grid-area: chart;
    display: flex;
    flex-direction: column;
    height: min(62vh, calc(100vw + 80px));
    min-height: 320px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .task-panel {
    grid-area: task;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 10px 12px;
  }
  @media (min-width: 900px) {
    .daily {
      grid-template-columns: minmax(0, 1fr) 380px;
      grid-template-rows: auto 1fr;
      grid-template-areas: 'chart briefing' 'chart task';
      height: calc(100vh - 50px);
      box-sizing: border-box;
    }
    .chart-area {
      height: auto;
    }
    .briefing,
    .task-panel {
      overflow-y: auto;
    }
  }
  .title-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
  }
  .anchors {
    font-size: 14px;
  }
  .badge {
    font-size: 11px;
    padding: 1px 6px;
    border: 1px solid var(--accent);
    border-radius: 10px;
    color: var(--accent);
  }
  .disciplines {
    margin: 2px 0 6px;
    font-size: 13px;
    opacity: 0.85;
  }
  details {
    font-size: 13px;
  }
  summary {
    cursor: pointer;
    font-weight: 600;
  }
  table {
    border-collapse: collapse;
    font-size: 12px;
    margin: 6px 0;
    font-variant-numeric: tabular-nums;
  }
  caption {
    text-align: left;
    opacity: 0.75;
    padding-bottom: 2px;
  }
  th,
  td {
    text-align: left;
    padding: 2px 6px 2px 0;
    border-bottom: 1px solid var(--line);
  }
  .dev-card th,
  .dev-card td {
    padding: 2px 4px;
    text-align: center;
  }
  .kit {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    margin-top: 6px;
    font-size: 12px;
  }
  .kit-label {
    margin-right: 2px;
  }
  .chip {
    padding: 1px 8px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--panel);
  }
  .chip.missing {
    text-decoration: line-through;
    opacity: 0.55;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 6px;
    border-bottom: 1px solid var(--line);
    background: var(--panel);
  }
  .step {
    margin: 0;
    font-size: 12px;
    opacity: 0.7;
  }
  .prompt {
    margin: 4px 0 8px;
    font-size: 16px;
    font-weight: 600;
  }
  .answer {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .answer input {
    width: 90px;
    font-size: 18px;
    font-variant-numeric: tabular-nums;
  }
  .hint,
  .note {
    font-size: 12px;
    opacity: 0.75;
  }
  .note {
    margin: 6px 0 0;
  }
  .feedback p {
    margin: 4px 0 8px;
    font-size: 14px;
  }
  .feedback .rating {
    font-size: 16px;
  }
  .result {
    text-align: center;
  }
  .squares {
    font-size: 40px;
    margin: 4px 0;
    letter-spacing: 4px;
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
