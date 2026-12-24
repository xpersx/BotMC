import { Waiting } from './context.js';
import { deposit } from './deposit.js';
const crops = { wheat: [7, 'wheat_seeds'], carrots: [7, 'carrot'], potatoes: [7, 'potato'], beetroots: [3, 'beetroot_seeds'], nether_wart: [3, 'nether_wart'] };
export async function farm(c) {
    const t = c.job.task;
    if (t.kind !== 'stone' && t.kind !== 'crop')
        return;
    while (true) {
        c.check();
        if (c.bot.inventory.emptySlotCount() < 1)
            await deposit(c);
        if (t.kind === 'stone') {
            const b = c.blocks(b => b.name === 'cobblestone', t.radius, 8)[0];
            if (!b)
                throw new Waiting('No hay piedra cercana');
            if (await c.dig(b, true))
                c.progress();
        }
        else {
            const b = c.blocks(b => Boolean(crops[b.name]) && Number(b.getProperties().age) === crops[b.name]?.[0], t.radius, 12)[0];
            if (!b) {
                await c.wait(3000);
                continue;
            }
            const seed = crops[b.name]?.[1];
            if (!seed)
                continue;
            if (!c.item(i => i.name === seed))
                throw new Waiting('Faltan semillas para replantar');
            if (await c.dig(b)) {
                const item = c.item(i => i.name === seed);
                const soil = c.bot.blockAt(b.position.offset(0, -1, 0));
                if (item && soil) {
                    await c.bot.equip(item, 'hand');
                    await c.bot.placeBlock(soil, c.adapter.vec({ x: 0, y: 1, z: 0 }));
                }
                c.progress();
            }
        }
        await c.wait(350);
    }
}
