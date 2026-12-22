// Entorno explícitamente simulado, nunca sustituye a Minecraft en producción.
import { createApi } from '../build/engine/http.js';
import { Manager } from '../build/engine/manager.js';
import { Storage } from '../build/engine/storage.js';
import { defaultAccount } from '../build/shared/protocol.js';
import { mockAdapter } from './mock.mjs';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, extname, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
const dir = await mkdtemp(join(tmpdir(), 'liquidbrinx-preview-'));
const adapter = mockAdapter(), manager = new Manager(adapter, new Storage(dir));
await manager.init();
const token = randomBytes(32).toString('hex');
const api = createApi(manager, token);
await new Promise(r => api.listen(0, '127.0.0.1', r));
const endpoint = { port: api.address().port, token };
const root = resolve('frontend');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
if (process.env.DEMO === '1') {
    await manager.dispatch({ type: 'save', account: { ...defaultAccount('demo1'), username: 'Flyzx1', label: 'Minería principal', host: 'localhost', color: '#4f8ab8' } });
    await manager.dispatch({ type: 'save', account: { ...defaultAccount('demo2'), username: 'FarmBot', label: 'Granja', host: 'localhost', color: '#438e72' } });
    await manager.dispatch({ type: 'connect', id: 'demo1' });
    await manager.dispatch({ type: 'connect', id: 'demo2' });
    await new Promise(r => setTimeout(r, 30));
    const b = adapter.bots[0];
    b.inventory.slots[36] = { slot: 36, name: 'diamond_pickaxe', count: 1, type: 1 };
    b.inventory.slots[37] = { slot: 37, name: 'bread', count: 24, type: 2 };
    b.inventory.slots[38] = { slot: 38, name: 'cobblestone', count: 64, type: 3 };
    b.food = 16;
    b.emit('messagestr', '[SIMULACIÓN] Motor de pruebas, no hay servidor Minecraft.');
}
const ui = createServer(async (req, res) => { const url = new URL(req.url, 'http://127.0.0.1:1420'); if (url.pathname === '/bootstrap') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(endpoint));
    return;
} const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname)); if (!file.startsWith(root + sep)) {
    res.statusCode = 403;
    res.end();
    return;
} try {
    const data = await readFile(file);
    res.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream');
    res.end(data);
}
catch {
    res.statusCode = 404;
    res.end();
} });
ui.listen(1420, '127.0.0.1', () => console.log('PREVIEW MOCK: http://127.0.0.1:1420'));
async function stop() { await manager.shutdown(); ui.close(); api.close(); await rm(dir, { recursive: true, force: true }); }
process.on('SIGTERM', () => void stop());
process.on('SIGINT', () => void stop());
