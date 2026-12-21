import { createServer } from 'node:http';

// Milestone 1 placeholder: rooms and input relay arrive in milestone 4.
const port = Number(process.env.PORT) || 8080;
createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('ok');
    return;
  }
  res.writeHead(404);
  res.end();
}).listen(port, () => console.log(`server listening on :${port}`));
