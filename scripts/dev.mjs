// Runs the server and the client dev servers side by side; Ctrl+C stops both.
import { spawn } from 'node:child_process';

const procs = ['server', 'client'].map((ws) =>
  spawn('npm', ['run', 'dev', '-w', ws], { stdio: 'inherit', shell: true }),
);
const stop = () => procs.forEach((p) => p.kill());
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
procs.forEach((p) => p.on('exit', (code) => { if (code) { stop(); process.exit(code); } }));
