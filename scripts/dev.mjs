import './prepare.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { createInterface } from 'node:readline';
const child = spawn(process.execPath, ['build/engine/server.js'], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, LIQUIDBRINX_HOME: process.env.LIQUIDBRINX_HOME ?? resolve('.local') } });
let endpoint;
const lines = createInterface({ input: child.stdout });
lines.on('line', line => { try {
    endpoint = JSON.parse(line);
}
catch {
    console.log(line);
} });
child.on('exit', code => console.error('Motor terminado:', code));
const root = resolve('frontend');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const server = createServer(async (req, res) => { const url = new URL(req.url ?? '/', 'http://127.0.0.1:1420'); if (url.pathname === '/bootstrap') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = endpoint ? 200 : 503;
    res.end(JSON.stringify(endpoint ?? {}));
    return;
} const path = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname)); if (!path.startsWith(root + sep)) {
    res.statusCode = 403;
    res.end();
    return;
} if (!await stat(path).then(s => s.isFile()).catch(() => false)) {
    res.statusCode = 404;
    res.end();
    return;
} res.setHeader('Content-Type', types[extname(path)] ?? 'application/octet-stream'); createReadStream(path).pipe(res); });
server.listen(1420, '127.0.0.1', () => console.log('UI: http://127.0.0.1:1420'));
function stop() { child.kill(); server.close(); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
