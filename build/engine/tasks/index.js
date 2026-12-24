import { Waiting } from './context.js';
import { mining } from './mining.js';
import { farm } from './farms.js';
import { fishing } from './fishing.js';
import { wood } from './wood.js';
import { flatten } from './flatten.js';
import { deposit } from './deposit.js';
import { utility } from './utility.js';
export async function execute(c, warn) {
    while (!c.signal.aborted) {
        try {
            switch (c.job.task.kind) {
                case 'ore':
                case 'layer':
                    await mining(c);
                    break;
                case 'stone':
                case 'crop':
                    await farm(c);
                    break;
                case 'fish':
                    await fishing(c);
                    break;
                case 'wood':
                    await wood(c);
                    break;
                case 'flatten':
                    await flatten(c);
                    break;
                case 'deposit':
                    await deposit(c, c.job.task.items);
                    break;
                default: await utility(c);
            }
            return;
        }
        catch (e) {
            if (!(e instanceof Waiting) || c.signal.aborted)
                throw e;
            warn(e.message);
            await c.wait(5000);
        }
    }
}
