import { createRequire } from 'node:module';
import type { Account, Point } from '../shared/protocol.js';
import type { EventEmitter } from 'node:events';
export interface Vector extends Point {
    distanceTo(p: Point): number;
    offset(x: number, y: number, z: number): Vector;
    floored(): Vector;
    clone(): Vector;
}
export interface Item {
    name: string;
    count: number;
    slot: number;
    type: number;
    durabilityUsed?: number;
    maxDurability?: number;
}
export interface Block {
    name: string;
    type: number;
    position: Vector;
    boundingBox: string;
    getProperties(): Record<string, unknown>;
}
export interface Entity {
    name?: string;
    username?: string;
    type?: string;
    position: Vector;
    yaw: number;
    pitch: number;
    isValid?: boolean;
}
export interface Container {
    deposit(type: number, metadata: number | null, count: number): Promise<void>;
    close(): void;
    containerItems(): Item[];
}
export interface Bot extends EventEmitter {
    username: string;
    version: string;
    health: number;
    food: number;
    entity: Entity;
    game: {
        dimension: string;
    };
    time: {
        isDay: boolean;
    };
    inventory: {
        slots: (Item | null)[];
        items(): Item[];
        emptySlotCount(): number;
    };
    players: Record<string, {
        entity?: Entity;
    }>;
    entities: Record<string, Entity>;
    registry: {
        blocksByName: Record<string, {
            id: number;
        }>;
        itemsByName: Record<string, {
            id: number;
        }>;
        foodsByName?: Record<string, {
            foodPoints: number;
            saturation: number;
        }>;
    };
    pathfinder: {
        setMovements(m: unknown): void;
        setGoal(g: unknown, dynamic?: boolean): void;
        goto(g: unknown): Promise<void>;
        stop(): void;
        thinkTimeout: number;
        tickTimeout: number;
    };
    tool: {
        equipForBlock(block: Block, options?: object): Promise<void>;
    };
    pvp: {
        attack(e: Entity): void;
        stop(): void;
    };
    armorManager?: {
        equipAll(): Promise<void>;
    };
    loadPlugin(p: unknown): void;
    quit(reason?: string): void;
    chat(message: string): void;
    respawn(): void;
    setControlState(key: string, value: boolean): void;
    clearControlStates(): void;
    look(yaw: number, pitch: number, force?: boolean): Promise<void>;
    swingArm(hand?: string): void;
    activateItem(offhand?: boolean): void;
    deactivateItem(): void;
    stopDigging(): void;
    equip(item: Item, dest: string): Promise<void>;
    consume(): Promise<void>;
    tossStack(item: Item): Promise<void>;
    blockAt(p: Point): Block | null;
    findBlocks(options: {
        matching: number | number[] | ((b: Block) => boolean);
        maxDistance: number;
        count: number;
        point?: Point;
    }): Vector[];
    dig(b: Block, force?: boolean): Promise<void>;
    placeBlock(b: Block, face: Vector): Promise<void>;
    openContainer(b: Block): Promise<Container>;
    fish(): Promise<void>;
    sleep(b: Block): Promise<void>;
    wake(): Promise<void>;
    attack(e: Entity): void;
    activateBlock(b: Block): Promise<void>;
    canDigBlock(b: Block): boolean;
}
export interface Adapter {
    create(a: Account): Bot;
    near(p: Point, range?: number): unknown;
    follow(e: Entity): unknown;
    vec(p: Point): Vector;
    configure(b: Bot): void;
}
const req = createRequire(import.meta.url);
export function minecraftAdapter(): Adapter {
    const mine = req('mineflayer') as {
        createBot(o: object): Bot;
    };
    const pf = req('mineflayer-pathfinder') as {
        pathfinder: unknown;
        Movements: new (b: Bot) => {
            canDig: boolean;
            canOpenDoors: boolean;
            dontCreateFlow: boolean;
            dontMineUnderFallingBlock: boolean;
            allow1by1towers: boolean;
            allowParkour: boolean;
            blocksToAvoid: Set<number>;
        };
        goals: {
            GoalNear: new (x: number, y: number, z: number, r: number) => unknown;
            GoalFollow: new (e: Entity, r: number) => unknown;
        };
    };
    const { Vec3 } = req('vec3') as {
        Vec3: new (x: number, y: number, z: number) => Vector;
    };
    return {
        create(a) {
            const bot = mine.createBot({ host: a.host, port: a.port, username: a.username, auth: 'offline', version: false, viewDistance: a.view, hideErrors: false });
            bot.loadPlugin(pf.pathfinder);
            bot.loadPlugin(req('mineflayer-tool').plugin);
            // Collection tasks use the existing pathfinder and tool plugins.
            bot.loadPlugin(req('mineflayer-pvp').plugin);
            const armor = req('mineflayer-armor-manager');
            const armorPlugin = typeof armor === 'function' ? armor : armor.plugin ?? armor.default;
            if (typeof armorPlugin === 'function') bot.loadPlugin(armorPlugin);
            return bot;
        },
        near: (p, r = 2) => new pf.goals.GoalNear(p.x, p.y, p.z, r), follow: e => new pf.goals.GoalFollow(e, 2), vec: p => new Vec3(p.x, p.y, p.z),
        configure(b) { const m = new pf.Movements(b); m.canDig = false; m.canOpenDoors = true; m.dontCreateFlow = true; m.dontMineUnderFallingBlock = true; m.allow1by1towers = false; m.allowParkour = false; for (const name of ['lava', 'fire', 'soul_fire', 'cobweb', 'cactus', 'sweet_berry_bush', 'powder_snow']) {
            const id = b.registry.blocksByName[name]?.id;
            if (id !== undefined)
                m.blocksToAvoid.add(id);
        } b.pathfinder.setMovements(m); b.pathfinder.thinkTimeout = 3000; b.pathfinder.tickTimeout = 25; }
    };
}
