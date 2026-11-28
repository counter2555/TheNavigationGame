import { mount } from 'svelte';
import '../../shared/spike.css';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('#app element missing');
mount(App, { target });
