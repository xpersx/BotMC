import { Waiting } from './context.js';
export async function deposit(c, names) {
    const block = c.blocks(b => ['chest', 'trapped_chest', 'barrel'].includes(b.name), 24, 8)[0];
    if (!block)
        throw new Waiting('No hay cofre o barril cercano');
    await c.go(block.position, 2);
    const container = await c.bot.openContainer(block);
    try {
        for (const item of c.bot.inventory.items()) {
            c.check();
            if (names ? !names.includes(item.name) : /pickaxe|axe|shovel|hoe|sword|bow|shield|helmet|chestplate|leggings|boots|fishing_rod|totem|sapling|seed/.test(item.name) || Boolean(c.bot.registry.foodsByName?.[item.name]))
                continue;
            try {
                await container.deposit(item.type, null, item.count);
            }
            catch {
                throw new Waiting('Contenedor lleno o depósito rechazado');
            }
        }
    }
    finally {
        container.close();
    }
}
