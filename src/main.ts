import './style.css';
import { formatBearing } from './core/angle';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app element missing');

app.innerHTML = `
  <main>
    <h1>The Navigation Game</h1>
    <p>Phase 0 prototype. Steer ${formatBearing(90)} and see where you end up.</p>
  </main>
`;
