import { mkdir, readFile, rename, writeFile, appendFile, stat, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import type { Account, Job, Log, Settings } from '../shared/protocol.js';
import { defaultSettings } from '../shared/protocol.js';
export type Saved = {
    accounts: Account[];
    settings: Settings;
    jobs: Record<string, Job>;
};
export const dataDir = process.env.LIQUIDBRINX_HOME ?? join(process.env.APPDATA ?? join(homedir(), '.config'), 'LiquidBrinx');
export class Storage {
    private queue: Promise<void> = Promise.resolve();
    constructor(readonly dir = dataDir) { }
    async load(): Promise<Saved> {
        try {
            const data = JSON.parse(await readFile(join(this.dir, 'state.json'), 'utf8')) as Saved;
            return { accounts: data.accounts ?? [], settings: { ...defaultSettings, ...data.settings }, jobs: data.jobs ?? {} };
        }
        catch (e) {
            if ((e as NodeJS.ErrnoException).code !== 'ENOENT')
                throw e;
            return { accounts: [], settings: { ...defaultSettings }, jobs: {} };
        }
    }
    save(state: Saved): Promise<void> {
        const text = JSON.stringify(state, null, 2); // Captura antes de encolar para evitar cambios de referencia.
        const work = this.queue.catch(() => { }).then(async () => { await mkdir(this.dir, { recursive: true, mode: 0o700 }); const temp = join(this.dir, 'state.tmp'); await writeFile(temp, text, { mode: 0o600 }); await rename(temp, join(this.dir, 'state.json')); });
        this.queue = work;
        return work;
    }
    log(id: string, entry: Log): Promise<void> {
        const work = this.queue.catch(() => { }).then(async () => { await mkdir(this.dir, { recursive: true, mode: 0o700 }); const path = join(this.dir, `${id.replace(/[^a-zA-Z0-9_-]/g, '_')}.log`); const size = await stat(path).then(s => s.size).catch(() => 0); if (size > 2000000) {
            await rm(path + '.1', { force: true });
            await rename(path, path + '.1');
        } await appendFile(path, `${entry.at} ${entry.level} ${entry.text.replace(/[\r\n]/g, ' ')}\n`, { mode: 0o600 }); });
        this.queue = work;
        return work;
    }
}
