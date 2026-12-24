import { Waiting } from './context.js';
export async function wood(c) {
    const t = c.job.task;
    if (t.kind !== 'wood')
        return;
    while (c.job.done < t.count) {
        const b = c.blocks(b => b.name === t.wood + '_log' || b.name === t.wood + '_stem', 24, 64)[0];
        if (!b)
            throw new Waiting('No hay troncos visibles');
        if (await c.dig(b))
            c.progress();
        await c.wait(200);
    }
}
