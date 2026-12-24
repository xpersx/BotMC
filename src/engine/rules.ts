import type { Account, Point, Task } from '../shared/protocol.js';
export const MAX_ACCOUNTS = 10;
export const retryDelay = (base: number, attempt: number) => Math.min(300000, Math.max(1, base) * 1000 * 2 ** Math.min(5, Math.max(0, attempt - 1)));
export const staggerDelay = (seconds: number, index: number) => Math.max(0, seconds) * Math.max(0, index) * 1000;
export function validateAccount(a: Account, others: Account[]) {
    if (!/^[A-Za-z0-9_]{1,16}$/.test(a.username))
        throw Error('Nombre Minecraft inválido (1–16 caracteres).');
    if (!a.host.trim() || /[\s/\\]/.test(a.host))
        throw Error('IP o dominio inválido.');
    if (!Number.isInteger(a.port) || a.port < 1 || a.port > 65535)
        throw Error('Puerto inválido.');
    if (others.some(o => o.id !== a.id && o.username.toLowerCase() === a.username.toLowerCase()))
        throw Error('El nombre debe ser único.');
    if (!others.some(o => o.id === a.id) && others.length >= MAX_ACCOUNTS)
        throw Error('Máximo 10 cuentas.');
    for (const [value, min, max] of [[a.retrySeconds, 1, 300], [a.jumpCount, 1, 20], [a.jumpSeconds, 5, 3600], [a.loginDelay, 0, 60], [a.hunger, 1, 20], [a.dangerHealth, 1, 19]] as const)
        if (!Number.isFinite(value) || value < min || value > max)
            throw Error('Ajuste numérico fuera de rango.');
    if (!['tiny', 'short', 'normal'].includes(a.view) || !/^#[0-9a-f]{6}$/i.test(a.color) || !Array.isArray(a.whitelist) || !a.prefix || a.prefix.length > 5)
        throw Error('Ajustes inválidos.');
}
export function chatRule(a: Account, username: string, message: string): 'come' | 'comen' | 'drop' | undefined {
    if (!a.whitelist.some(v => v.toLowerCase() === username.toLowerCase()))
        return;
    const command = message.trim();
    for (const action of ['come', 'comen', 'drop'] as const)
        if (command === a.prefix + action)
            return action;
}
export function bounds(corners: Point[]) {
    if (corners.length !== 4 || corners.some(p => ![p.x, p.y, p.z].every(Number.isInteger)))
        throw Error('Se requieren cuatro esquinas enteras.');
    const minX = Math.min(...corners.map(p => p.x)), maxX = Math.max(...corners.map(p => p.x));
    const minZ = Math.min(...corners.map(p => p.z)), maxZ = Math.max(...corners.map(p => p.z));
    if (new Set(corners.map(p => `${p.x},${p.z}`)).size !== 4 || corners.some(p => ![minX, maxX].includes(p.x) || ![minZ, maxZ].includes(p.z)))
        throw Error('Las esquinas deben formar un rectángulo.');
    const area = (maxX - minX + 1) * (maxZ - minZ + 1);
    if (area > 4096)
        throw Error('Área máxima: 4096 columnas.');
    return { minX, maxX, minZ, maxZ, area };
}
export function inLayer(p: Point, origin: Point, minY: number, maxY: number, radius: number) { return p.y >= minY && p.y <= maxY && Math.abs(p.x - origin.x) <= radius && Math.abs(p.z - origin.z) <= radius; }
export function totalFor(task: Task): number {
    if (task.kind === 'ore')
        return Object.values(task.ores).reduce((a, b) => a + b, 0);
    if (task.kind === 'fish' || task.kind === 'wood')
        return task.count;
    if (task.kind === 'flatten')
        return bounds(task.corners).area;
    return 0;
}
export function validateTask(t: Task) {
    const positive = (n: number, max: number) => Number.isInteger(n) && n > 0 && n <= max;
    switch (t.kind) {
        case 'ore':
            if (!Object.keys(t.ores).length || Object.entries(t.ores).some(([k, v]) => !/(?:_ore|ancient_debris)$/.test(k) || !positive(v, 10000)))
                throw Error('Minerales o cantidades inválidas.');
            break;
        case 'layer':
            if (!t.block || !Number.isInteger(t.minY) || !Number.isInteger(t.maxY) || t.minY > t.maxY || t.minY < -64 || t.maxY > 320 || !positive(t.radius, 48))
                throw Error('Capas inválidas.');
            break;
        case 'stone':
        case 'crop':
            if (!positive(t.radius, 48))
                throw Error('Radio inválido.');
            break;
        case 'fish':
        case 'wood':
            if (!positive(t.count, 10000))
                throw Error('Cantidad inválida.');
            break;
        case 'flatten':
            bounds(t.corners);
            if (!Number.isInteger(t.y) || t.y < -63 || t.y > 319 || !t.fill)
                throw Error('Altura o relleno inválido.');
            break;
        case 'freeze':
            if (!positive(t.seconds, 3600))
                throw Error('Intervalo inválido.');
            break;
        case 'goto':
            if (![t.point.x, t.point.y, t.point.z].every(Number.isFinite))
                throw Error('Coordenadas inválidas.');
            break;
        case 'deposit':
            if (!t.items.length)
                throw Error('Selecciona los objetos.');
            break;
        case 'follow':
        case 'come':
        case 'attack':
            if (!/^[A-Za-z0-9_]{1,16}$/.test(t.player))
                throw Error('Jugador inválido.');
            break;
        case 'combat':
            if (!t.mobs.length)
                throw Error('Selecciona mobs.');
            break;
        case 'sleep':
        case 'pickup':
        case 'chunkLoader': break;
        default: throw Error('Tarea desconocida.');
    }
}
