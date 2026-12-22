import { spawnSync } from 'node:child_process';
import { cp, mkdir, rm, writeFile, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
if (process.platform !== 'win32')
    throw Error('Este empaquetado Tauri requiere Windows x64, Rust MSVC y WebView2. No se generará un EXE ficticio.');
await import('./prepare.mjs');
const runtime = resolve('src-tauri/runtime'), cache = resolve('.cache');
await rm(runtime, { recursive: true, force: true });
await mkdir(runtime, { recursive: true });
await mkdir(cache, { recursive: true });
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
await writeFile(resolve(runtime, 'package.json'), JSON.stringify({ name: 'liquidbrinx-engine', private: true, type: 'module', dependencies: pkg.dependencies }, null, 2));
function run(command, args) { const r = spawnSync(command, args, { stdio: 'inherit', shell: command.endsWith('.cmd') }); if (r.status !== 0)
    throw Error(command + ' terminó con ' + r.status); }
run('npm.cmd', ['install', '--omit=dev', '--prefix', runtime]);
await cp('build/engine', resolve(runtime, 'build/engine'), { recursive: true });
await cp('build/shared', resolve(runtime, 'build/shared'), { recursive: true });
const version = process.version;
const base = `https://nodejs.org/dist/${version}/`;
const name = `node-${version}-win-x64.zip`;
const get = async (url) => { const r = await fetch(url); if (!r.ok)
    throw Error('Descarga fallida ' + r.status); return Buffer.from(await r.arrayBuffer()); };
const zip = await get(base + name);
const hashes = (await get(base + 'SHASUMS256.txt')).toString();
const expected = hashes.split('\n').find(s => s.trim().endsWith(' ' + name))?.trim().split(/\s+/)[0];
if (createHash('sha256').update(zip).digest('hex') !== expected)
    throw Error('Checksum de Node inválido');
const archive = resolve(cache, name);
await writeFile(archive, zip);
run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Expand-Archive -LiteralPath '${archive.replaceAll("'", "''")}' -DestinationPath '${cache.replaceAll("'", "''")}' -Force`]);
await cp(resolve(cache, `node-${version}-win-x64/node.exe`), resolve(runtime, 'node.exe'));
await cp(resolve(cache, `node-${version}-win-x64/LICENSE`), resolve(runtime, 'NODE-LICENSE.txt'));
run('npm.cmd', ['run', 'tauri', '--', 'build', '--target', 'x86_64-pc-windows-msvc']);
const target = resolve('src-tauri/target/x86_64-pc-windows-msvc/release');
await mkdir('dist', { recursive: true });
await cp(resolve(target, 'BOT.exe'), resolve('dist/BOT.exe'));
await cp(runtime, 'dist/runtime', { recursive: true });
const bundle = resolve(target, 'bundle/nsis');
for (const f of await readdir(bundle))
    if (f.endsWith('.exe'))
        await cp(resolve(bundle, f), resolve('dist', f));
console.log('Distribución en ' + resolve('dist'));
