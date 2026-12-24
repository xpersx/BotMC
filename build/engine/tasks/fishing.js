import { bounded, Waiting } from './context.js';
export async function fishing(c) {
    const t = c.job.task;
    if (t.kind !== 'fish')
        return;
    const rod = c.item(i => i.name === 'fishing_rod');
    if (!rod)
        throw new Waiting('Falta caña');
    const water = c.blocks(b => b.name === 'water', 24, 32)[0];
    if (!water)
        throw new Waiting('No hay agua visible');
    await c.go(water.position, 3);
    await c.bot.equip(rod, 'hand');
    const p = water.position;
    await c.bot.look(Math.atan2(-(p.x - c.bot.entity.position.x), -(p.z - c.bot.entity.position.z)), -0.2);
    while (c.job.done < t.count) {
        c.check();
        await bounded(c.bot.fish(), c.signal, 90000, () => c.bot.activateItem());
        c.progress();
    }
}
