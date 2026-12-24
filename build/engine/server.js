import { createApi } from './http.js';
import { randomBytes } from 'node:crypto';
import { Manager } from './manager.js';
import { Storage } from './storage.js';
import { minecraftAdapter } from './adapter.js';
const token = process.env.LIQUIDBRINX_TOKEN ?? randomBytes(32).toString('hex');
const port = Number(process.env.LIQUIDBRINX_PORT ?? 0);
const manager = new Manager(minecraftAdapter(), new Storage());
await manager.init();
const server = createApi(manager, token);
server.listen(port, '127.0.0.1', () => {
    const address = server.address();
    if (address && typeof address !== 'string')
        console.log(JSON.stringify({ port: address.port, token }));
});
async function shutdown() { await manager.shutdown(); server.close(); }
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
process.on('unhandledRejection', e => console.error('Rechazo no controlado', e));
process.on('uncaughtException', e => { console.error('Excepción no controlada', e); void shutdown(); });
