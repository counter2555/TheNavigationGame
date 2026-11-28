<script lang="ts">
  import { dateForPuzzle, isoDate, puzzleNumberFor, weekdayOf } from './core/daily';
  import DailyScreen from './ui/DailyScreen.svelte';
  import { hasSeenHelp, loadProgress, markHelpSeen } from './ui/dailyStore';
  import VoyageScreen from './ui/VoyageScreen.svelte';

  const localToday = () => {
    const d = new Date();
    return puzzleNumberFor({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
  };

  let hash = $state(location.hash);
  // Recomputed on navigation, so a tab left open overnight moves on to the new puzzle.
  let today = $state(localToday());

  function onhashchange() {
    hash = location.hash;
    today = localToday();
  }

  type Route =
    { name: 'daily'; n: number; practice: boolean } | { name: 'archive' } | { name: 'voyage' };

  const route: Route = $derived.by(() => {
    const parts = hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'voyage') return { name: 'voyage' };
    // Development only: preview any puzzle, including future ones, as practice (puzzle review).
    if (import.meta.env.DEV && parts[0] === 'preview' && Number(parts[1]) >= 1) {
      return { name: 'daily', n: Number(parts[1]), practice: true };
    }
    if (parts[0] === 'archive') {
      const n = Number(parts[1]);
      // Only past puzzles can be practised: no peeking at future ones.
      if (Number.isInteger(n) && n >= 1 && n < today) return { name: 'daily', n, practice: true };
      return { name: 'archive' };
    }
    return { name: 'daily', n: today, practice: false };
  });

  let showHelp = $state(!hasSeenHelp());

  function closeHelp() {
    markHelpSeen();
    showHelp = false;
  }

  const archive = $derived(
    Array.from({ length: Math.max(0, today - 1) }, (_, i) => today - 1 - i).map((n) => {
      const date = dateForPuzzle(n);
      return {
        n,
        date: isoDate(date),
        weekday: weekdayOf(date),
        done: loadProgress(n)?.done ?? false,
      };
    }),
  );
</script>

<svelte:window {onhashchange} />

{#if route.name === 'voyage'}
  <VoyageScreen />
{:else}
  <div class="shell">
    <header>
      <a class="brand" href="#/">🧭 Daily Fix</a>
      <nav>
        <a href="#/archive">Archive</a>
        <a href="#/voyage">Voyage</a>
        <button class="link" onclick={() => (showHelp = true)} aria-label="How to play">?</button>
      </nav>
    </header>

    {#if route.name === 'daily'}
      {#key `${String(route.n)}-${String(route.practice)}`}
        <DailyScreen n={route.n} practice={route.practice} {today} />
      {/key}
    {:else}
      <main class="archive">
        <h2>Archive</h2>
        <p>Replay earlier puzzles as practice. They don't count for your stats.</p>
        {#if archive.length === 0}
          <p class="muted">No earlier puzzles yet. Come back tomorrow.</p>
        {/if}
        <ul>
          {#each archive as a (a.n)}
            <li>
              <a href="#/archive/{a.n}">#{a.n}</a>
              <span>{a.weekday} {a.date}</span>
              {#if a.done}<span class="done">✓ played</span>{/if}
            </li>
          {/each}
        </ul>
      </main>
    {/if}
  </div>

  {#if showHelp}
    <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <div class="help card">
        <h2 id="help-title">How to play</h2>
        <p>
          Every day there is one navigation puzzle, the same for everyone. There is no GPS: work out
          where you are with the chart, the compass and the log.
        </p>
        <ul>
          <li>Read the <strong>briefing</strong>: what happened, what you have, what you see.</li>
          <li>
            Use the <strong>pencil</strong> to draw lines on the chart. Depending on
            <strong>today's kit</strong> it shows angles and distances; some tools may be missing.
          </li>
          <li>Answer each <strong>task</strong>. You get one try, then the truth is revealed.</li>
          <li>Rated against what an expert could do: 🟩 expert · 🟨 good · 🟧 rough · 🟥 off.</li>
          <li>Share your result. It never shows where the ship was.</li>
        </ul>
        <p class="muted">
          Tip: going from compass to true, add easterly and subtract westerly deviation and
          variation. Lines snap to charted marks.
        </p>
        <button class="primary" onclick={closeHelp}>Let's go</button>
      </div>
    </div>
  {/if}
{/if}

<style>
  .shell {
    min-height: 100vh;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
    height: 34px;
  }
  .brand {
    font-weight: 700;
    font-size: 18px;
    color: var(--accent);
    text-decoration: none;
  }
  nav {
    display: flex;
    gap: 14px;
    align-items: center;
    font-size: 14px;
  }
  nav a {
    color: var(--ink);
  }
  .link {
    border-radius: 50%;
    width: 26px;
    height: 26px;
    padding: 0;
  }
  .archive {
    padding: 12px 16px;
    max-width: 600px;
  }
  .archive ul {
    list-style: none;
    padding: 0;
  }
  .archive li {
    display: flex;
    gap: 12px;
    padding: 6px 0;
    border-bottom: 1px solid var(--line);
    font-variant-numeric: tabular-nums;
  }
  .done {
    color: var(--good);
    margin-left: auto;
  }
  .muted {
    opacity: 0.7;
  }
  .overlay {
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / 45%);
    display: grid;
    place-items: center;
    padding: 16px;
    z-index: 10;
  }
  .help {
    max-width: 460px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 16px;
    font-size: 14px;
  }
  .help h2 {
    margin-top: 0;
  }
  .help ul {
    padding-left: 18px;
  }
</style>
