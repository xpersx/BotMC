import { defaultSettings } from '../shared/protocol.js';
import { AccountSession } from './account.js';
import { staggerDelay, validateAccount } from './rules.js';
export class Manager {
    adapter;
    storage;
    sessions = new Map();
    settings = { ...defaultSettings };
    scheduled = new Set();
    lastSave = Promise.resolve();
    constructor(adapter, storage) {
        this.adapter = adapter;
        this.storage = storage;
    }
    async init() {
        const data = await this.storage.load();
        this.settings = data.settings;
        for (const a of data.accounts) {
            validateAccount(a, [...this.sessions.values()].map(s => s.state.account));
            this.sessions.set(a.id, this.session(a, data.jobs[a.id]));
        }
    }
    session(a, job) { return new AccountSession(a, this.adapter, () => this.persist(), (id, l) => { void this.storage.log(id, l).catch(e => console.error('Error de registro', e)); }, job); }
    state(id) { return { settings: this.settings, accounts: [...this.sessions.values()].map(s => id && s.state.account.id !== id ? { ...s.state, logs: [], inventory: [], players: [] } : s.state) }; }
    persist() { const sessions = [...this.sessions.values()]; this.lastSave = this.storage.save({ accounts: sessions.map(s => s.state.account), settings: this.settings, jobs: Object.fromEntries(sessions.filter(s => s.state.task).map(s => [s.state.account.id, s.state.task])) }).catch(e => console.error('Error de persistencia', e)); }
    cancelScheduled() {
        for (const t of this.scheduled)
            clearTimeout(t);
        this.scheduled.clear();
    }
    async dispatch(c) {
        switch (c.type) {
            case 'save': {
                if (!/^[a-zA-Z0-9_-]{1,64}$/.test(c.account.id))
                    throw Error('ID inválido');
                validateAccount(c.account, [...this.sessions.values()].map(s => s.state.account));
                let s = this.sessions.get(c.account.id);
                if (!s) {
                    s = this.session(c.account);
                    this.sessions.set(c.account.id, s);
                }
                else if (s.state.status !== 'offline' && (s.state.account.host !== c.account.host || s.state.account.username !== c.account.username || s.state.account.port !== c.account.port))
                    throw Error('Desconecta antes de modificar la conexión.');
                s.setAccount(c.account, c.password);
                this.persist();
                break;
            }
            case 'settings':
                if (!['auto', 'light', 'dark'].includes(c.settings.theme) || !Number.isFinite(c.settings.staggerSeconds) || c.settings.staggerSeconds < 0 || c.settings.staggerSeconds > 60)
                    throw Error('Ajustes inválidos');
                this.settings = c.settings;
                this.persist();
                break;
            case 'connectAll':
                this.cancelScheduled();
                [...this.sessions.values()].forEach((s, i) => { const t = setTimeout(() => { this.scheduled.delete(t); s.connect(); }, staggerDelay(this.settings.staggerSeconds, i)); this.scheduled.add(t); });
                break;
            case 'stopAll':
                this.cancelScheduled();
                for (const s of this.sessions.values())
                    s.stop();
                break;
            case 'disconnectAll':
                this.cancelScheduled();
                for (const s of this.sessions.values())
                    s.disconnect();
                break;
            case 'shutdown':
                await this.shutdown();
                break;
            default: {
                const s = this.sessions.get(c.id);
                if (!s)
                    throw Error('Cuenta no encontrada');
                switch (c.type) {
                    case 'remove':
                        s.dispose();
                        this.sessions.delete(c.id);
                        this.persist();
                        break;
                    case 'connect':
                        s.connect();
                        break;
                    case 'disconnect':
                        s.disconnect();
                        break;
                    case 'stop':
                        s.stop();
                        break;
                    case 'task':
                        s.setTask(c.task);
                        break;
                    case 'chat':
                        s.chat(c.message);
                        break;
                    case 'manual':
                        s.manual(c.enabled);
                        break;
                    case 'control':
                        s.control(c.key, c.down);
                        break;
                    case 'clearLog':
                        s.state.logs = [];
                        break;
                    default: throw Error('Comando desconocido');
                }
            }
        }
        await this.lastSave;
    }
    async shutdown() {
        this.cancelScheduled();
        for (const s of this.sessions.values())
            s.disconnect();
        this.persist();
        await this.lastSave;
    }
}
