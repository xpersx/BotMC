import { spawnSync } from 'node:child_process';
import { cp, mkdir, rm } from 'node:fs/promises';
const result = spawnSync('tsc', ['-p', 'tsconfig.json'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (result.status !== 0)
    throw Error('Compilación TypeScript fallida');
await rm('frontend', { recursive: true, force: true });
await mkdir('frontend/ui', { recursive: true });
await cp('build/ui', 'frontend/ui', { recursive: true });
await cp('build/shared', 'frontend/shared', { recursive: true });
for (const f of ['index.html', 'style.css', 'icon.png'])
    await cp('src/ui/' + f, 'frontend/' + f);
