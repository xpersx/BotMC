import { Waiting } from './context.js';
import { bounds } from '../rules.js';
export async function flatten(c) {
    const t = c.job.task;
    if (t.kind !== 'flatten')
        return;
    const b = bounds(t.corners);
    let n = 0;
    for (let x = b.minX; x <= b.maxX; x++)
        for (let z = b.minZ; z <= b.maxZ; z++) {
            c.check();
            if (n++ < c.job.done)
                continue;
            await c.go({ x, y: t.y + 1, z }, 3);
            for (let y = Math.min(319, t.y + 12); y > t.y; y--) {
                const block = c.bot.blockAt(c.adapter.vec({ x, y, z }));
                if (!block)
                    throw new Waiting('Columna no cargada');
                if (block.boundingBox === 'block')
                    await c.dig(block);
            }
            const p = c.adapter.vec({ x, y: t.y, z });
            const at = c.bot.blockAt(p);
            if (!at)
                throw new Waiting('Columna no cargada');
            if (at.boundingBox !== 'block') {
                const item = c.item(i => i.name === t.fill);
                const support = c.bot.blockAt(p.offset(0, -1, 0));
                if (!item)
                    throw new Waiting('Faltan bloques de relleno');
                if (!support || support.boundingBox !== 'block')
                    throw new Waiting('Falta apoyo sólido para rellenar');
                await c.bot.equip(item, 'hand');
                await c.bot.placeBlock(support, c.adapter.vec({ x: 0, y: 1, z: 0 }));
            }
            c.progress();
        }
}
