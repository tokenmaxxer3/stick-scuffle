import { createServer } from './server';

const port = Number(process.env.PORT) || 8080;
// Comma-separated page origins allowed to connect, e.g. https://you.github.io. Unset allows any (local dev).
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const server = createServer({ port, allowedOrigins });
server.listen().then((p) => console.log(`Stick Scuffle server on port ${p}${allowedOrigins.length ? `, origins: ${allowedOrigins.join(' ')}` : ''}`));

for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => server.close().then(() => process.exit(0)));
