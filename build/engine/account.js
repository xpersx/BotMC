import { chatRule, retryDelay, totalFor, validateTask } from './rules.js';
import { bounded, Context, delay } from './tasks/context.js';
import { execute } from './tasks/index.js';
export class AccountSession {
    adapter;
    changed;
    writeLog;
    bot;
    password = '';
    active = false;
    generation = 0;
    retry;
    tick;
    loginTimer;
    jumpTimer;
    work;
    running;
    busy = false;
    lastJump = 0;
    lastSave = 0;
    lastWarning = '';
    lastWarningAt = 0;
    loginSent = false;
    loginConfirmed = false;
    connectionTimer;
    disposed = false;
    state;
    constructor(account, adapter, changed, writeLog, job) {
        this.adapter = adapter;
        this.changed = changed;
        this.writeLog = writeLog;
        this.state = { account, status: 'offline', version: '—', health: 0, food: 0, dimension: '—', retries: 0, inventory: [], players: [], logs: [], manual: false, hasPassword: false, task: job };
    }
    log(level, text) {
        if (this.disposed)
            return;
        const secret = this.password;
        const clean = (secret ? text.split(secret).join('[oculto]') : text).replace(/\/(?:login|register)\s+\S+(?:\s+\S+)?/gi, '[credencial omitida]');
        const entry = { at: new Date().toISOString(), level, text: clean.slice(0, 1500) };
        this.state.logs.push(entry);
        if (this.state.logs.length > 500)
            this.state.logs.shift();
        this.writeLog(this.state.account.id, entry);
    }
    warn(text) {
        if (this.lastWarning !== text || Date.now() - this.lastWarningAt > 30000) {
            this.lastWarning = text;
            this.lastWarningAt = Date.now();
            this.log('warn', text);
        }
    }
    setAccount(a, password) {
        this.state.account = a;
        if (password !== undefined) {
            this.password = password;
            this.state.hasPassword = Boolean(password);
        }
        this.changed();
    }
    connect(reset = true) {
        if (this.disposed || this.bot || this.state.status === 'connecting')
            return;
        this.active = true;
        if (this.retry)
            clearTimeout(this.retry);
        this.retry = undefined;
        if (reset)
            this.state.retries = 0;
        this.state.status = 'connecting';
        this.state.manual = false;
        this.loginSent = false;
        this.loginConfirmed = false;
        this.busy = false;
        const gen = ++this.generation;
        let bot;
        try {
            bot = this.adapter.create(this.state.account);
        }
        catch (e) {
            this.lost(gen, String(e));
            return;
        }
        this.bot = bot;
        this.connectionTimer = setTimeout(() => {
            if (this.generation === gen && this.state.status === 'connecting')
                this.lost(gen, 'Tiempo de conexión agotado');
        }, 45000);
        const current = () => this.generation === gen && this.bot === bot;
        const error = (e) => {
            if (current())
                this.log('error', String(e));
        };
        bot.on('error', error);
        bot.on('kicked', (reason) => {
            if (current()) {
                this.log('warn', `Kick: ${String(reason)}`);
                this.lost(gen, 'Expulsado');
            }
        });
        bot.on('end', (reason) => {
            if (current())
                this.lost(gen, String(reason));
        });
        bot.on('death', () => {
            if (!current())
                return;
            const p = bot.entity?.position;
            if (p)
                this.state.death = { x: p.x, y: p.y, z: p.z };
            this.pauseWork();
            this.log('warn', 'Muerte detectada');
            try {
                bot.respawn();
            }
            catch (e) {
                error(e);
            }
        });
        bot.on('spawn', () => {
            if (!current())
                return;
            try {
                this.adapter.configure(bot);
                this.state.version = bot.version;
                this.state.connectedAt ??= Date.now();
                if (this.connectionTimer)
                    clearTimeout(this.connectionTimer);
                this.connectionTimer = undefined;
                if (this.password && !this.loginConfirmed) {
                    this.state.status = 'login';
                    this.warn('Esperando solicitud de /login o /register');
                }
                else
                    this.ready(gen);
                if (!this.tick)
                    this.tick = setInterval(() => {
                        if (current())
                            void this.pulse(gen).catch(error);
                    }, 500);
            }
            catch (e) {
                error(e);
                this.lost(gen, 'Error preparando bot');
            }
        });
        bot.on('messagestr', (message) => {
            if (!current())
                return;
            this.log('info', message);
            if (!this.password || this.state.status !== 'login')
                return;
            const match = /\/register\b/i.test(message) ? 'register' : /\/login\b/i.test(message) ? 'login' : undefined;
            if (match && !this.loginSent && !this.loginTimer) {
                this.loginTimer = setTimeout(() => {
                    this.loginTimer = undefined;
                    if (!current())
                        return;
                    try {
                        bot.chat(`/${match} ${this.password}${match === 'register' ? ' ' + this.password : ''}`);
                        this.loginSent = true;
                        this.warn('Credencial enviada; esperando confirmación del plugin');
                    }
                    catch (e) {
                        error(e);
                    }
                }, this.state.account.loginDelay * 1000);
            }
            else if (this.loginSent && /logged in|login successful|successfully logged|autenticado|sesi[oó]n iniciada|registered successfully|registro exitoso/i.test(message)) {
                this.loginConfirmed = true;
                this.ready(gen);
            }
        });
        bot.on('chat', (username, message) => {
            if (current())
                void this.chatCommand(username, message).catch(error);
        });
        this.log('info', 'Conectando…');
    }
    ready(gen) {
        if (gen !== this.generation || !this.bot)
            return;
        this.state.status = 'online';
        this.log('info', 'Bot listo');
        void this.startWork();
    }
    clearTimers() {
        if (this.connectionTimer)
            clearTimeout(this.connectionTimer);
        this.connectionTimer = undefined;
        if (this.tick)
            clearInterval(this.tick);
        if (this.loginTimer)
            clearTimeout(this.loginTimer);
        if (this.jumpTimer)
            clearTimeout(this.jumpTimer);
        this.tick = undefined;
        this.loginTimer = undefined;
        this.jumpTimer = undefined;
    }
    detach() {
        this.clearTimers();
        this.pauseWork();
        const b = this.bot;
        this.bot = undefined;
        if (b) {
            try {
                b.quit('LiquidBrinx');
            }
            catch (e) {
                this.log('warn', String(e));
            }
        }
        this.state.manual = false;
        this.state.inventory = [];
        this.state.players = [];
        this.state.connectedAt = undefined;
    }
    lost(gen, reason) {
        if (gen !== this.generation)
            return;
        ++this.generation;
        this.detach();
        this.log('warn', `Desconectado: ${reason}`);
        if (this.active && this.state.account.reconnect) {
            this.state.status = 'retry';
            this.state.retries++;
            const ms = retryDelay(this.state.account.retrySeconds, this.state.retries);
            this.retry = setTimeout(() => { this.retry = undefined; this.connect(false); }, ms);
            this.log('info', `Reconexión en ${Math.round(ms / 1000)} s`);
        }
        else
            this.state.status = 'offline';
        this.changed();
    }
    disconnect() {
        this.active = false;
        ++this.generation;
        if (this.retry)
            clearTimeout(this.retry);
        this.retry = undefined;
        this.detach();
        this.state.status = 'offline';
        this.changed();
    }
    dispose() { this.disconnect(); this.disposed = true; this.password = ''; }
    stop() { this.pauseWork(); this.state.task = undefined; this.state.manual = false; this.changed(); }
    pauseWork() {
        this.work?.abort();
        this.work = undefined;
        const b = this.bot;
        if (b) {
            try {
                b.pathfinder?.setGoal(null);
                b.pvp?.stop();
                b.clearControlStates();
                b.stopDigging();
                b.deactivateItem();
            }
            catch (e) {
                this.warn(String(e));
            }
        }
    }
    setTask(task) { validateTask(task); this.pauseWork(); this.state.manual = false; this.state.task = { task, done: 0, total: totalFor(task) }; this.changed(); void this.startWork(); }
    async startWork() {
        const b = this.bot, job = this.state.task;
        if (!b || !job || this.state.status !== 'online' || this.state.manual || this.work)
            return;
        const previous = this.running;
        if (previous)
            await previous.catch(() => { });
        if (this.bot !== b || this.state.task !== job || this.state.manual || this.work || this.state.status !== 'online')
            return;
        const ctrl = new AbortController();
        this.work = ctrl;
        const context = new Context(b, this.adapter, this.state.account, job, ctrl.signal, this.changed);
        const timeout = setTimeout(() => { if (this.state.task === job) {
            this.state.task = undefined;
            this.log('warn', 'Tiempo máximo de tarea agotado');
            this.changed();
        } ctrl.abort(); }, 2 * 60 * 60 * 1000);
        const run = (async () => {
            try {
                if (job.resume)
                    await context.go(job.resume, 2);
                await execute(context, t => this.warn(t));
                if (!ctrl.signal.aborted && this.state.task === job) {
                    this.state.task = undefined;
                    this.log('info', 'Tarea terminada');
                    this.changed();
                }
            }
            catch (e) {
                if (!ctrl.signal.aborted) {
                    this.log('error', `Tarea detenida: ${String(e)}`);
                    if (this.state.task === job)
                        this.state.task = undefined;
                    this.changed();
                }
            }
            finally {
                clearTimeout(timeout);
                if (this.work === ctrl) {
                    this.work = undefined;
                    this.pauseWork();
                }
            }
        })();
        this.running = run;
        await run;
        if (this.running === run)
            this.running = undefined;
    }
    manual(enabled) {
        this.pauseWork();
        this.state.manual = enabled;
        if (!enabled)
            void this.startWork();
    }
    control(key, down) {
        const b = this.bot;
        if (!b || !this.state.manual || this.state.status !== 'online')
            return;
        if (['forward', 'back', 'left', 'right', 'jump', 'sneak', 'sprint'].includes(key))
            b.setControlState(key, down);
        else if (down && key === 'hit') {
            const e = Object.values(b.entities).filter(e => e.type !== 'player' && e.position.distanceTo(b.entity.position) < 3).sort((a, c) => a.position.distanceTo(b.entity.position) - c.position.distanceTo(b.entity.position))[0];
            if (e)
                b.attack(e);
            else
                b.swingArm();
        }
        else if (key === 'use') {
            if (down)
                b.activateItem();
            else
                b.deactivateItem();
        }
        else if (down && ['lookLeft', 'lookRight', 'lookUp', 'lookDown'].includes(key)) {
            void b.look(b.entity.yaw + (key === 'lookLeft' ? 0.15 : key === 'lookRight' ? -0.15 : 0), Math.max(-1.55, Math.min(1.55, b.entity.pitch + (key === 'lookUp' ? 0.12 : key === 'lookDown' ? -0.12 : 0))), true).catch(e => this.warn(String(e)));
        }
    }
    chat(message) {
        if (this.bot && this.state.status === 'online' && message.trim())
            this.bot.chat(message.slice(0, 256));
    }
    async chatCommand(username, message) {
        const rule = chatRule(this.state.account, username, message);
        if (!rule || !this.bot || this.state.status !== 'online')
            return;
        if (rule === 'come')
            this.setTask({ kind: 'come', player: username });
        if (rule === 'comen') {
            const t = this.state.task?.task;
            if (t?.kind === 'follow' && t.player === username)
                this.stop();
            else
                this.setTask({ kind: 'follow', player: username });
        }
        if (rule === 'drop') {
            this.stop();
            const b = this.bot;
            for (const item of b.inventory.items()) {
                if (this.bot !== b)
                    return;
                await b.tossStack(item);
            }
        }
    }
    async pulse(gen) {
        const b = this.bot;
        if (!b || !b.entity || gen !== this.generation)
            return;
        const s = this.state, a = s.account;
        const p = b.entity.position;
        s.position = { x: p.x, y: p.y, z: p.z };
        s.health = b.health;
        s.food = b.food;
        s.dimension = b.game?.dimension ?? '—';
        s.inventory = b.inventory.slots.flatMap((i, slot) => i ? [{ slot, name: i.name, count: i.count }] : []);
        s.players = Object.keys(b.players).filter(n => n !== a.username);
        if (s.status === 'online' && s.task && Date.now() - this.lastSave > 10000) {
            s.task.resume = { ...s.position };
            this.lastSave = Date.now();
            this.changed();
        }
        if (s.status !== 'online' || this.busy)
            return;
        this.busy = true;
        try {
            if (s.health <= a.dangerHealth && s.health > 0) {
                this.warn('Vida baja: tareas pausadas');
                this.pauseWork();
                if (a.safe) {
                    const ctrl = new AbortController();
                    await bounded(b.pathfinder.goto(this.adapter.near(a.safe)), ctrl.signal, 20000, () => b.pathfinder.setGoal(null)).catch(e => this.warn(String(e)));
                }
                return;
            }
            if (a.feed && s.food < a.hunger && !s.manual && (!this.work || s.task?.task.kind === 'freeze')) {
                const food = b.inventory.items().filter(i => !['rotten_flesh', 'pufferfish', 'poisonous_potato', 'spider_eye', 'chorus_fruit', 'suspicious_stew', 'raw_chicken', 'chicken'].includes(i.name) && b.registry.foodsByName?.[i.name]).sort((x, y) => (b.registry.foodsByName?.[y.name]?.foodPoints ?? 0) - (b.registry.foodsByName?.[x.name]?.foodPoints ?? 0))[0];
                if (food) {
                    await b.equip(food, 'hand');
                    await b.consume();
                }
            }
            if (a.jump && !s.manual && !this.work && Date.now() - this.lastJump > a.jumpSeconds * 1000) {
                this.lastJump = Date.now();
                for (let i = 0; i < a.jumpCount; i++) {
                    if (this.bot !== b || this.work || s.manual)
                        break;
                    b.setControlState('jump', true);
                    await delay(300);
                    if (this.bot !== b)
                        break;
                    b.setControlState('jump', false);
                    await delay(350);
                }
            }
            if (s.task && !this.work && !s.manual)
                void this.startWork();
        }
        finally {
            if (gen === this.generation)
                this.busy = false;
        }
    }
}
