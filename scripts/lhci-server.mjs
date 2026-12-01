#!/usr/bin/env node
/**
 * Serves the built site for Lighthouse CI the way production does: the Node entry behind a
 * compressing proxy (Caddy runs `encode zstd gzip` in front of it in production).
 * Listens on PORT (default 4321) and runs the app on PORT + 1.
 */
import { spawn } from 'node:child_process';
import http from 'node:http';
import { createGzip } from 'node:zlib';

const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 4321);
const appPort = port + 1;
const COMPRESSIBLE = /^(text\/|application\/(json|javascript|xml|ld\+json)|image\/svg\+xml)/;

const app = spawn('node', ['./dist/server/entry.mjs'], {
  stdio: 'inherit',
  env: { ...process.env, HOST: host, PORT: String(appPort) },
});
const stop = () => {
  app.kill();
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
app.on('exit', (code) => process.exit(code ?? 1));

const server = http.createServer((req, res) => {
  const upstream = http.request(
    { host, port: appPort, path: req.url, method: req.method, headers: req.headers },
    (up) => {
      const headers = { ...up.headers };
      const type = String(headers['content-type'] ?? '');
      const gzip =
        !headers['content-encoding'] &&
        COMPRESSIBLE.test(type) &&
        String(req.headers['accept-encoding'] ?? '').includes('gzip');
      if (gzip) {
        delete headers['content-length'];
        headers['content-encoding'] = 'gzip';
        headers.vary = 'Accept-Encoding';
        res.writeHead(up.statusCode ?? 200, headers);
        up.pipe(createGzip()).pipe(res);
      } else {
        res.writeHead(up.statusCode ?? 200, headers);
        up.pipe(res);
      }
    },
  );
  upstream.on('error', () => {
    res.writeHead(502).end('Upstream not ready');
  });
  req.pipe(upstream);
});

server.listen(port, host, () => console.log(`Server listening on http://${host}:${port}`));
