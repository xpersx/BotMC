import { EventEmitter } from 'node:events';
export class Vector {
    constructor(x = 0, y = 64, z = 0) { Object.assign(this, { x, y, z }); }
    clone() { return new Vector(this.x, this.y, this.z); }
    distanceTo(p) { return Math.hypot(this.x - p.x, this.y - p.y, this.z - p.z); }
    offset(x, y, z) { return new Vector(this.x + x, this.y + y, this.z + z); }
    floored() { return new Vector(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z)); }
}
export class MockBot extends EventEmitter {
    constructor(a) { super(); this.username = a.username; this.version = 'MOCK (sin Minecraft)'; this.health = 20; this.food = 20; this.entity = { position: new Vector(12, 64, 8), yaw: 0, pitch: 0 }; this.game = { dimension: 'overworld' }; this.time = { isDay: true }; this.messages = []; this.inventory = { slots: Array(46).fill(null), items: () => this.inventory.slots.filter(Boolean), emptySlotCount: () => this.inventory.slots.filter(i => !i).length }; this.players = { Owner: { entity: { username: 'Owner', type: 'player', position: new Vector(15, 64, 8) } } }; this.entities = {}; this.registry = { blocksByName: {}, itemsByName: {}, foodsByName: {} }; this.pathfinder = { setGoal: g => { this.goal = g; }, goto: async (g) => { this.entity.position = new Vector(g.x, g.y, g.z); }, stop: () => { }, setMovements: () => { } }; this.pvp = { attack: () => { }, stop: () => { } }; this.tool = { equipForBlock: async () => { } }; this.controls = {}; }
    quit() { this.emit('end', 'mock quit'); }
    chat(m) { this.messages.push(m); }
    respawn() { this.emit('spawn'); }
    setControlState(k, v) { this.controls[k] = v; }
    clearControlStates() { this.controls = {}; }
    stopDigging() { }
    deactivateItem() { }
    activateItem() { }
    swingArm() { }
    async look() { }
    async equip() { }
    async consume() { this.food = 20; }
    async tossStack(i) { this.inventory.slots[i.slot] = null; }
    findBlocks() { return []; }
    blockAt() { return null; }
    async dig() { }
    async placeBlock() { }
    canDigBlock() { return true; }
}
export const mockAdapter = () => { const bots = []; return { bots, create(a) { const b = new MockBot(a); bots.push(b); queueMicrotask(() => b.emit('spawn')); return b; }, near: p => p, follow: e => e.position, vec: p => new Vector(p.x, p.y, p.z), configure: () => { } }; };
