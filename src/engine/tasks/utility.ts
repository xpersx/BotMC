import { Context, Waiting } from './context.js';
export async function utility(c: Context) { const t = c.job.task; switch (t.kind) {
    case 'goto':
        await c.go(t.point, 1);
        return;
    case 'come':
    case 'follow': {
        const e = c.bot.players[t.player]?.entity;
        if (!e)
            throw new Waiting('Jugador fuera de alcance');
        if (t.kind === 'come') {
            await c.go(e.position);
            return;
        }
        c.bot.pathfinder.setGoal(c.adapter.follow(e), true);
        try {
            while (c.bot.players[t.player]?.entity === e) {
                await c.wait(1000);
            }
        }
        finally {
            c.bot.pathfinder.setGoal(null);
        }
        throw new Waiting('Jugador fuera de alcance');
    }
    case 'sleep': {
        const bed = c.blocks(b => b.name.endsWith('_bed'), 24, 12)[0];
        if (!bed)
            throw new Waiting('No hay cama cercana');
        await c.go(bed.position);
        await c.bot.sleep(bed);
        return;
    }
    case 'chunkLoader':
        // Remain connected and stationary so the server can keep nearby chunks loaded.
        // Actual simulation depends on server view/simulation distance and plugin rules.
        c.bot.clearControlStates();
        c.bot.pathfinder.setGoal(null);
        while (!c.signal.aborted) await c.wait(1000);
        return;
    case 'freeze':
        c.bot.clearControlStates();
        c.bot.pathfinder.setGoal(null);
        while (true) {
            await c.wait(t.seconds * 1000);
            c.bot.swingArm();
        }
    case 'pickup': {
        const e = Object.values(c.bot.entities).filter(e => e.name === 'item' && e.position.distanceTo(c.bot.entity.position) < 24).sort((a, b) => a.position.distanceTo(c.bot.entity.position) - b.position.distanceTo(c.bot.entity.position))[0];
        if (!e)
            throw new Waiting('No hay objetos cercanos');
        await c.go(e.position, 0);
        return;
    }
    case 'combat':
    case 'attack': {
        const target = t.kind === 'attack' ? c.bot.players[t.player]?.entity : Object.values(c.bot.entities).filter(e => e.type !== 'player' && !e.username && t.mobs.includes(e.name ?? '')).sort((a, b) => a.position.distanceTo(c.bot.entity.position) - b.position.distanceTo(c.bot.entity.position))[0];
        if (!target)
            throw new Waiting('No hay objetivo visible');
        const weapon = c.bot.inventory.items().filter(i => i.name.endsWith('_sword')).sort((a, b) => rank(b.name) - rank(a.name))[0];
        if (weapon)
            await c.bot.equip(weapon, 'hand');
        c.bot.pvp.attack(target);
        try {
            while (target.isValid !== false && Object.values(c.bot.entities).includes(target))
                await c.wait(500);
        }
        finally {
            c.bot.pvp.stop();
        }
        if (t.kind === 'combat')
            throw new Waiting('Buscando otro mob');
        return;
    }
    default: return;
} }
const rank = (name: string) => ['wooden', 'golden', 'stone', 'iron', 'diamond', 'netherite'].findIndex(v => name.startsWith(v));
