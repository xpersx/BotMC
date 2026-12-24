import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
export function createApi(manager, token) {
    const allowed = new Set(['http://tauri.localhost', 'https://tauri.localhost', 'tauri://localhost', 'http://localhost:1420', 'http://127.0.0.1:1420']);
    const server = createServer(async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        const origin = req.headers.origin;
        if (origin && allowed.has(origin)) {
            res.setHeader('Access-Control-Allow-Origin', origin);
            res.setHeader('Vary', 'Origin');
            res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
            res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
        }
        const send = (code, data) => { res.statusCode = code; res.end(JSON.stringify(data)); };
        if (origin && !allowed.has(origin)) {
            send(403, { error: 'Origen no permitido' });
            return;
        }
        if (req.method === 'OPTIONS') {
            res.statusCode = 204;
            res.end();
            return;
        }
        const expected = Buffer.from('Bearer ' + token), actual = Buffer.from(req.headers.authorization ?? '');
        if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
            send(401, { error: 'No autorizado' });
            return;
        }
        try {
            const url = new URL(req.url ?? '/', 'http://127.0.0.1');
            if (req.method === 'GET' && url.pathname === '/state') {
                send(200, manager.state(url.searchParams.get('selected') ?? undefined));
                return;
            }
            if (req.method === 'POST' && url.pathname === '/command') {
                let body = '';
                for await (const chunk of req) {
                    body += String(chunk);
                    if (body.length > 131072) {
                        send(413, { error: 'Mensaje demasiado grande' });
                        return;
                    }
                }
                const command = JSON.parse(body);
                await manager.dispatch(command);
                send(200, { ok: true });
                return;
            }
            send(404, { error: 'Ruta no encontrada' });
        }
        catch (e) {
            send(400, { error: e instanceof Error ? e.message : String(e) });
        }
    });
    return server;
}
