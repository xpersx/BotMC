import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
export function minecraftAdapter() {
    const mine = req('mineflayer');
    const pf = req('mineflayer-pathfinder');
    const { Vec3 } = req('vec3');
    return {
        create(a) {
            const bot = mine.createBot({ host: a.host, port: a.port, username: a.username, auth: 'offline', version: false, viewDistance: a.view, hideErrors: false });
            bot.loadPlugin(pf.pathfinder);
            bot.loadPlugin(req('mineflayer-tool').plugin);
            bot.loadPlugin(req('mineflayer-pvp').plugin);
            const armor = req('mineflayer-armor-manager');
            const armorPlugin = typeof armor === 'function' ? armor : armor.plugin ?? armor.default;
            if (typeof armorPlugin === 'function')
                bot.loadPlugin(armorPlugin);
            return bot;
        },
        near: (p, r = 2) => new pf.goals.GoalNear(p.x, p.y, p.z, r), follow: e => new pf.goals.GoalFollow(e, 2), vec: p => new Vec3(p.x, p.y, p.z),
        configure(b) {
            const m = new pf.Movements(b);
            m.canDig = false;
            m.canOpenDoors = true;
            m.dontCreateFlow = true;
            m.dontMineUnderFallingBlock = true;
            m.allow1by1towers = false;
            m.allowParkour = false;
            for (const name of ['lava', 'fire', 'soul_fire', 'cobweb', 'cactus', 'sweet_berry_bush', 'powder_snow']) {
                const id = b.registry.blocksByName[name]?.id;
                if (id !== undefined)
                    m.blocksToAvoid.add(id);
            }
            b.pathfinder.setMovements(m);
            b.pathfinder.thinkTimeout = 3000;
            b.pathfinder.tickTimeout = 25;
        }
    };
}
