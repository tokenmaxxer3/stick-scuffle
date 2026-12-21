import './style.css';
import './ui/ui.css';
import { App } from './app';

const app = new App();
// Dev builds only: lets the console (and automated checks) inspect the running game.
if (import.meta.env.DEV) (window as unknown as { app: App }).app = app;
