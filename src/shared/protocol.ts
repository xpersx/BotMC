export type Point = {
    x: number;
    y: number;
    z: number;
};
export type Account = {
    id: string;
    username: string;
    host: string;
    port: number;
    label: string;
    color: string;
    reconnect: boolean;
    retrySeconds: number;
    jump: boolean;
    jumpCount: number;
    jumpSeconds: number;
    loginDelay: number;
    feed: boolean;
    hunger: number;
    dangerHealth: number;
    view: 'tiny' | 'short' | 'normal';
    whitelist: string[];
    prefix: string;
    safe?: Point;
    waypoints: Record<string, Point>;
};
export type Task = {
    kind: 'chunkLoader';
} | {
    kind: 'ore';
    ores: Record<string, number>;
} | {
    kind: 'layer';
    block: string;
    minY: number;
    maxY: number;
    radius: number;
} | {
    kind: 'stone';
    radius: number;
} | {
    kind: 'crop';
    radius: number;
} | {
    kind: 'fish';
    count: number;
} | {
    kind: 'wood';
    wood: string;
    count: number;
} | {
    kind: 'flatten';
    corners: Point[];
    y: number;
    fill: string;
} | {
    kind: 'deposit';
    items: string[];
} | {
    kind: 'goto';
    point: Point;
} | {
    kind: 'follow';
    player: string;
} | {
    kind: 'come';
    player: string;
} | {
    kind: 'sleep';
} | {
    kind: 'freeze';
    seconds: number;
} | {
    kind: 'combat';
    mobs: string[];
} | {
    kind: 'attack';
    player: string;
} | {
    kind: 'pickup';
};
export type Job = {
    task: Task;
    done: number;
    total: number;
    origin?: Point;
    resume?: Point;
    counts?: Record<string, number>;
};
export type ItemView = {
    slot: number;
    name: string;
    count: number;
};
export type Log = {
    at: string;
    level: 'info' | 'warn' | 'error';
    text: string;
};
export type Snapshot = {
    account: Account;
    status: 'offline' | 'connecting' | 'login' | 'online' | 'retry';
    version: string;
    health: number;
    food: number;
    position?: Point;
    dimension: string;
    connectedAt?: number;
    retries: number;
    task?: Job;
    inventory: ItemView[];
    players: string[];
    logs: Log[];
    manual: boolean;
    hasPassword: boolean;
    death?: Point;
};
export type Settings = {
    staggerSeconds: number;
    theme: 'auto' | 'light' | 'dark';
    economy: boolean;
};
export type Command = {
    type: 'save';
    account: Account;
    password?: string;
} | {
    type: 'remove' | 'connect' | 'disconnect' | 'stop';
    id: string;
} | {
    type: 'connectAll' | 'disconnectAll' | 'stopAll' | 'shutdown';
} | {
    type: 'task';
    id: string;
    task: Task;
} | {
    type: 'chat';
    id: string;
    message: string;
} | {
    type: 'manual';
    id: string;
    enabled: boolean;
} | {
    type: 'control';
    id: string;
    key: string;
    down: boolean;
} | {
    type: 'settings';
    settings: Settings;
} | {
    type: 'clearLog';
    id: string;
};
export type State = {
    accounts: Snapshot[];
    settings: Settings;
};
export const defaultSettings: Settings = { staggerSeconds: 3, theme: 'auto', economy: false };
export const defaultAccount = (id: string): Account => ({ id, username: '', host: 'localhost', port: 25565, label: '', color: '#60a5fa', reconnect: true, retrySeconds: 15, jump: false, jumpCount: 2, jumpSeconds: 60, loginDelay: 1, feed: true, hunger: 14, dangerHealth: 6, view: 'tiny', whitelist: [], prefix: '!', waypoints: {} });
