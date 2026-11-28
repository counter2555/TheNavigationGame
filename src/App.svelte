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
          A ship has lost its GPS. Every day there is one new puzzle, the same for everyone:
          <strong>find the ship on the chart.</strong>
        </p>
        <ul>
          <li>
            Read the clues: a bearing to a lighthouse, a course you sailed, the sun at noon, a star
            sight.
          </li>
          <li>
            Turn each clue into a line with the <strong>✏️ pencil</strong>: start on a mark and
            drag. The pencil shows direction and distance.
          </li>
          <li>Where the lines meet or end, that's the ship. Tap <strong>📍 Mark ship</strong>.</li>
          <li>
            Stuck? After your first try, <strong>💡 Draw</strong> puts a clue on the chart for you. It
            costs points and shows in your shared result.
          </li>
          <li>
            You have <strong>3 tries</strong>. After a miss you see how far off you were and in
            which direction the ship is.
          </li>
          <li>🟩 spot on · 🟨 close · 🟧 roughly · 🟥 far off. Share your result with friends.</li>
        </ul>
        <p class="muted">
          Directions are degrees clockwise from north: 0° north, 90° east, 180° south, 270° west.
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
