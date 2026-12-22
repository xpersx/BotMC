// Esta prueba necesita un servidor Java propio de pruebas, en loopback.
import { Manager } from '../build/engine/manager.js';
import { minecraftAdapter } from '../build/engine/adapter.js';
import { Storage } from '../build/engine/storage.js';
import { defaultAccount } from '../build/shared/protocol.js';
import { delay } from '../build/engine/tasks/context.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const count = Number(process.env.BOT_COUNT ?? 1), seconds = Number(process.env.TEST_SECONDS ?? 30);
if (!Number.isInteger(count) || count < 1 || count > 10 || seconds < 5 || seconds > 3600)
    throw Error('BOT_COUNT 1-10; TEST_SECONDS 5-3600');
const dir = await mkdtemp(join(tmpdir(), 'liquidbrinx-live-'));
const manager = new Manager(minecraftAdapter(), new Storage(dir));
await manager.init();
try {
    await manager.dispatch({ type: 'settings', settings: { theme: 'auto', economy: true, staggerSeconds: 3 } });
    for (let i = 0; i < count; i++)
        await manager.dispatch({ type: 'save', account: { ...defaultAccount('live' + i), username: 'LBTest' + i, host: '127.0.0.1', port: Number(process.env.MC_PORT ?? 25565), reconnect: true, jump: process.env.TEST_JUMP === '1' } });
    await manager.dispatch({ type: 'connectAll' });
    const deadline = Date.now() + 90000;
    while (Date.now() < deadline && manager.state().accounts.some(s => s.status !== 'online'))
        await delay(1000);
    assert.equal(manager.state().accounts.filter(s => s.status === 'online').length, count, 'No conectaron todos los bots reales');
    const start = process.cpuUsage(), time = performance.now();
    let peak = process.memoryUsage().rss;
    for (let i = 0; i < seconds; i++) {
        await delay(1000);
        peak = Math.max(peak, process.memoryUsage().rss);
        assert.equal(manager.state().accounts.filter(s => s.status === 'online').length, count, 'Se perdió una conexión');
    }
    const cpu = process.cpuUsage(start);
    console.log(JSON.stringify({ count, seconds, cpuPercentOneCore: (cpu.user + cpu.system) / 1000 / (performance.now() - time) * 100, rssMiB: process.memoryUsage().rss / 1048576, peakRssMiB: peak / 1048576 }, null, 2));
}
finally {
    await manager.shutdown();
    await rm(dir, { recursive: true, force: true });
}
