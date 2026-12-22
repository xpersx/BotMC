import { Context, Waiting } from './context.js';
import { inLayer } from '../rules.js';
export async function mining(c: Context) {
    const t = c.job.task;
    if (t.kind !== 'ore' && t.kind !== 'layer')
        return;
    if (!c.item(i => i.name.endsWith('_pickaxe')))
        throw new Waiting('Falta pico');
    const origin = c.job.origin ?? c.bot.entity.position.clone();
    c.job.origin = { x: origin.x, y: origin.y, z: origin.z };
    const counts = c.job.counts ??= {};
    const route = [c.bot.entity.position.clone()];
    while (true) {
        c.check();
        if (t.kind === 'ore' && Object.entries(t.ores).every(([k, v]) => (counts[k] ?? 0) >= v))
            break;
        const block = c.blocks(b => t.kind === 'ore' ? (t.ores[b.name] ?? 0) > (counts[b.name] ?? 0) : b.name === t.block && inLayer(b.position, origin, t.minY, t.maxY, t.radius), 32, 24)[0];
        if (!block) {
            if (t.kind === 'layer')
                throw new Waiting('Sin bloques visibles; no se puede verificar que toda el área esté excavada');
            throw new Waiting('No hay mineral visible en el radio');
        }
        route.push(c.bot.entity.position.clone());
        if (await c.dig(block, true)) {
            counts[block.name] = (counts[block.name] ?? 0) + 1;
            c.progress();
        }
    } // Regreso por puntos visitados; no equivale a reconstruir cada paso de la ruta.
    for (const p of route.reverse())
        await c.go(p, 1);
    await c.go(origin, 1);
}
