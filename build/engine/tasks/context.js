export class Waiting extends Error {
}
export const abortError = () => new Error('Tarea cancelada');
export function delay(ms, signal) {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(abortError());
            return;
        }
        const timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve(); }, ms);
        const abort = () => { clearTimeout(timer); reject(abortError()); };
        signal?.addEventListener('abort', abort, { once: true });
    });
}
export async function bounded(promise, signal, ms, onCancel) {
    let timer;
    let abort = () => { };
    try {
        return await Promise.race([promise, new Promise((_, reject) => {
                const stop = (e) => {
                    try {
                        onCancel();
                    }
                    finally {
                        reject(e);
                    }
                };
                abort = () => stop(abortError());
                if (signal.aborted) {
                    abort();
                    return;
                }
                signal.addEventListener('abort', abort, { once: true });
                timer = setTimeout(() => stop(Error('Tiempo de espera agotado')), ms);
            })]);
    }
    finally {
        if (timer)
            clearTimeout(timer);
        signal.removeEventListener('abort', abort);
    }
}
export class Context {
    bot;
    adapter;
    account;
    job;
    signal;
    update;
    constructor(bot, adapter, account, job, signal, update) {
        this.bot = bot;
        this.adapter = adapter;
        this.account = account;
        this.job = job;
        this.signal = signal;
        this.update = update;
    }
    check() {
        if (this.signal.aborted)
            throw abortError();
    }
    async wait(ms = 1000) { await delay(ms, this.signal); }
    async go(p, range = 2) {
        this.check();
        let error;
        for (let i = 0; i < 3; i++) {
            try {
                await bounded(this.bot.pathfinder.goto(this.adapter.near(p, range)), this.signal, 30000, () => this.bot.pathfinder.setGoal(null));
                return;
            }
            catch (e) {
                this.check();
                error = e;
                await this.wait(400);
            }
        }
        throw error;
    }
    item(test) { return this.bot.inventory.items().find(test); }
    blocks(test, radius = 24, count = 64, point) { this.check(); return this.bot.findBlocks({ matching: test, maxDistance: radius, count, point }).map(p => this.bot.blockAt(p)).filter((b) => b !== null); }
    async dig(block, requirePick = false) {
        this.check();
        if (requirePick && !this.item(i => i.name.endsWith('_pickaxe')))
            throw new Waiting('Falta pico');
        await this.go(block.position, 3);
        this.check();
        const current = this.bot.blockAt(block.position);
        if (!current || current.name !== block.name)
            return false;
        await this.bot.tool.equipForBlock(current);
        this.check();
        if (!this.bot.canDigBlock(current))
            throw new Waiting('Bloque fuera de alcance');
        const dangerous = [current.position.offset(1, 0, 0), current.position.offset(-1, 0, 0), current.position.offset(0, 0, 1), current.position.offset(0, 0, -1), current.position.offset(0, 1, 0), current.position.offset(0, -1, 0)];
        if (dangerous.some(p => ['lava', 'water', 'gravel', 'sand'].includes(this.bot.blockAt(p)?.name ?? '')))
            throw new Waiting('Excavación detenida por bloque peligroso');
        await bounded(this.bot.dig(current), this.signal, 30000, () => this.bot.stopDigging());
        return true;
    }
    progress(n = 1) { this.job.done += n; this.update(); }
}
