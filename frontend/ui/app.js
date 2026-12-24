import { defaultAccount, defaultSettings } from '../shared/protocol.js';
const native = window.__TAURI__;
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
const tabs = ['Conexión', 'Panel', 'Control', 'Chunks', 'Minería', 'Granjas', 'Pesca', 'Madera', 'Combate', 'Jugadores', 'Utilidades', 'Registro', 'Ajustes'];
const names = { offline: 'Desconectado', connecting: 'Conectando', login: 'Autenticando', online: 'En línea', retry: 'Reconectando' };
let endpoint;
let state = { accounts: [], settings: { ...defaultSettings } };
let selected = '';
let tab = 'Panel';
let editing = '';
let activeToast;
let viewKey = '';
let pending = false;
let ready = false;
let paused = false;
const current = () => state.accounts.find(s => s.account.id === selected);
function toast(message) { $('toast').textContent = message; $('toast').classList.add('visible'); clearTimeout(activeToast); activeToast = setTimeout(() => $('toast').classList.remove('visible'), 4500); }
async function api(path, command) {
    if (native)
        return native.core.invoke("engine_request", { path, command: command ?? null });
    if (!endpoint)
        throw Error('Motor no disponible');
    const res = await fetch(path, { method: command ? 'POST' : 'GET', headers: { Authorization: `Bearer ${endpoint.token}`, ...(command ? { 'Content-Type': 'application/json' } : {}) }, body: command ? JSON.stringify(command) : undefined });
    const data = await res.json();
    if (!res.ok)
        throw Error(data.error ?? 'Error de comunicación');
    return data;
}
async function send(command) {
    try {
        await api('/command', command);
        await refresh();
        return true;
    }
    catch (e) {
        toast(String(e));
        return false;
    }
}
async function bootstrap() {
    for (let i = 0; i < 120; i++) {
        try {
            endpoint = native ? await native.core.invoke('engine_endpoint') : await fetch('/bootstrap').then(r => {
                if (!r.ok)
                    throw Error('Motor no disponible');
                return r.json();
            });
            if (endpoint) {
                ready = true;
                await refresh();
                return;
            }
        }
        catch { }
        await new Promise(r => setTimeout(r, 500));
    }
    toast('No se pudo iniciar el motor. Consulta el registro del anfitrión.');
}
async function refresh() {
    if (!endpoint || pending || paused)
        return;
    pending = true;
    try {
        state = await api('/state?selected=' + encodeURIComponent(selected));
        ready = true;
        if (!state.accounts.some(s => s.account.id === selected))
            selected = state.accounts[0]?.account.id ?? '';
        render();
    }
    catch (e) {
        ready = false;
        $('engine').textContent = 'Motor sin respuesta';
        $('engine').classList.remove('ready');
    }
    finally {
        pending = false;
    }
}
const input = (label, id, value = '', type = 'text', extra = '') => `<label class="field">${esc(label)}<input id="${id}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const select = (label, id, items, value) => `<label class="field">${esc(label)}<select id="${id}">${items.map(v => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
const check = (label, id, value) => `<label class="check"><input id="${id}" type="checkbox" ${value ? 'checked' : ''}>${esc(label)}</label>`;
const val = (id) => $(id) instanceof HTMLInputElement || $(id) instanceof HTMLSelectElement || $(id) instanceof HTMLTextAreaElement ? $(id).value : '';
const num = (id) => Number(val(id));
const checked = (id) => ($(id)).checked;
const list = (id) => val(id).split(',').map(x => x.trim()).filter(Boolean);
const card = (title, desc, body) => `<section class="card"><h3>${title}</h3><p>${desc}</p>${body}</section>`;
const action = (label, id, cls = 'primary') => `<button id="${id}" class="${cls}">${label}</button>`;
const coords = (prefix, p = { x: 0, y: 64, z: 0 }) => input('X', prefix + 'x', p.x, 'number') + input('Y', prefix + 'y', p.y, 'number') + input('Z', prefix + 'z', p.z, 'number');
const point = (prefix) => ({ x: num(prefix + 'x'), y: num(prefix + 'y'), z: num(prefix + 'z') });
function bind(id, fn) {
    const el = $(id);
    if (el)
        el.onclick = () => void fn();
}
function task(t) {
    if (selected)
        void send({ type: 'task', id: selected, task: t }).then(ok => {
            if (ok)
                toast('Tarea asignada');
        });
}
function render() {
    const s = current();
    const theme = state.settings.theme;
    document.body.classList.toggle('light', theme === 'light' || theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
    document.body.classList.toggle('economy', state.settings.economy || document.hidden);
    $('engine').textContent = ready ? 'Motor local' : 'Motor iniciando';
    $('engine').classList.toggle('ready', ready);
    $('count').textContent = `${state.accounts.length}/10`;
    $('add').disabled = state.accounts.length >= 10;
    $('accounts').innerHTML = state.accounts.length ? state.accounts.map(a => `<button class="account ${a.account.id === selected ? 'active' : ''}" data-account="${esc(a.account.id)}"><span class="avatar" style="background:${esc(a.account.color)}">${esc(a.account.username[0]?.toUpperCase())}</span><span class="account-text"><strong>${esc(a.account.label || a.account.username)}</strong><small>${esc(names[a.status])} · ${a.status === 'online' ? Math.round(a.health) + ' ♥' : esc(a.account.host)}</small><small>${esc(a.task?.task.kind ?? 'Sin tarea')}</small></span><i class="status-dot ${a.status}"></i></button>`).join('') : '<div class="empty-side">Todavía no tienes cuentas. Agrega tu primer bot para empezar.</div>';
    document.querySelectorAll('[data-account]').forEach(el => el.onclick = () => { releaseKeys(); selected = el.dataset.account ?? ''; viewKey = ''; render(); void refresh(); });
    if (!s) {
        $('hero').innerHTML = '<div><span class="eyebrow">CENTRO DE CONTROL</span><h1>Tu mundo, bajo control.</h1><p>Gestiona hasta diez cuentas independientes desde un solo lugar.</p></div>';
        $('tabs').innerHTML = '';
        $('content').innerHTML = card('', '', '<div class="empty"><span class="emblem">F</span><h2>Empieza con tu primer bot</h2><p>Agrega una cuenta Java offline, configura el servidor y controla sus tareas desde LiquidBrinx.</p>' + action('Agregar cuenta', 'emptyAdd') + '</div>');
        bind('emptyAdd', () => openAccount());
        viewKey = '';
        return;
    }
    $('hero').innerHTML = `<div><span class="eyebrow">CUENTA SELECCIONADA</span><h1>${esc(s.account.label || s.account.username)}</h1><p>${esc(s.account.username)} · ${esc(s.account.host)}:${s.account.port} · ${esc(names[s.status])} · ${esc(s.version)}</p></div><div class="hero-buttons"><button id="edit">Editar</button><button id="remove">Quitar</button><button id="toggleConnect" class="primary">${s.status === 'offline' ? 'Conectar' : 'Desconectar'}</button><button id="stop" class="danger">Detener</button></div>`;
    bind('edit', () => openAccount(s.account));
    bind('remove', () => {
        if (confirm(`¿Quitar ${s.account.username}?`))
            void send({ type: 'remove', id: selected });
    });
    bind('toggleConnect', () => send({ type: s.status === 'offline' ? 'connect' : 'disconnect', id: selected }));
    bind('stop', () => send({ type: 'stop', id: selected }));
    $('tabs').innerHTML = tabs.map(t => `<button data-tab="${t}" class="${t === tab ? 'active' : ''}">${t}</button>`).join('');
    document.querySelectorAll('[data-tab]').forEach(el => el.onclick = () => { releaseKeys(); tab = el.dataset.tab ?? 'Panel'; viewKey = ''; render(); });
    const key = selected + '|' + tab;
    if (key !== viewKey) {
        viewKey = key;
        renderTab(s);
    }
    updateLive(s);
}
function renderTab(s) {
    const a = s.account;
    let html = '';
    switch (tab) {
        case 'Conexión':
            html = card('Servidor y autenticación', 'Versión automática · Java offline · contraseña solo en memoria.', `<div class="form-grid">${input('Nombre', 'conUser', a.username, 'text', 'disabled')}${input('IP / dominio', 'conHost', a.host, 'text', 'disabled')}${input('Puerto', 'conPort', a.port, 'number', 'disabled')}${input('Versión', 'conVersion', s.version, 'text', 'disabled')}</div><div class="actions">${action('Editar conexión', 'editConn')}</div>`) + card('Automatización', 'Ajusta reconexión, saltos y tiempo de autenticación.', `<div class="checks">${check('Reconectar', 'autoReconnect', a.reconnect)}${check('Auto-saltos', 'autoJump', a.jump)}</div><div class="form-grid">${input('Reintento (s)', 'retry', a.retrySeconds, 'number')}${input('Saltos', 'jumpCount', a.jumpCount, 'number')}${input('Intervalo (s)', 'jumpTime', a.jumpSeconds, 'number')}${input('Login (s)', 'loginDelay', a.loginDelay, 'number')}</div><div class="actions">${action('Guardar', 'saveConn')}</div>`);
            break;
        case 'Panel':
            html = `<div class="metrics" id="metrics"></div>` + card('Actividad', 'Tarea actual y progreso.', `<div id="job" class="muted"></div>`) + `<div class="grid">${card('Inventario', 'Ranuras del bot, armadura y mano.', `<div id="inventory" class="inventory"></div>`)}${card('Chat del servidor', 'Mensajes recientes de esta cuenta.', `<div id="chatLog" class="log"></div><div class="actions"><input id="chatText" placeholder="Mensaje al servidor" maxlength="256">${action('Enviar', 'sendChat')}</div>`)}</div>` + card('Alimentación', 'Auto-feed disponible durante reposo o freeze.', `<div class="checks">${check('Auto-feed', 'feed', a.feed)}</div><div class="form-grid">${input('Umbral de hambre', 'hunger', a.hunger, 'number', 'min="1" max="20"')}</div><div class="actions">${action('Guardar', 'saveFeed')}</div>`);
            break;
        case 'Control':
            html = card('Control manual', 'Pausa tareas automáticas. WASD, espacio, shift, flechas y botones.', `<div class="checks">${check('Activar control manual', 'manual', s.manual)}</div><div class="keypad"><span></span><button data-key="forward">W</button><span></span><button data-key="left">A</button><button data-key="back">S</button><button data-key="right">D</button><button data-key="jump">⤒</button><button data-key="sneak">⇧</button><button data-key="hit">Golpe</button></div><div class="actions"><button data-key="lookLeft">←</button><button data-key="lookUp">↑</button><button data-key="lookDown">↓</button><button data-key="lookRight">→</button><button data-key="use">Usar</button></div>`);
            break;
        case 'Chunks':
            html = card('Mantener chunks cargados', 'El bot permanece conectado e inmóvil. La carga y simulación de chunks dependen del servidor.', `<div class="actions">${action('Activar Chunk Loader', 'startChunk')}${action('Detener Chunk Loader', 'stopChunk', 'danger')}</div>`);
            break;
        case 'Minería': {
            const ores = ['coal_ore', 'copper_ore', 'iron_ore', 'gold_ore', 'redstone_ore', 'lapis_ore', 'diamond_ore', 'emerald_ore', 'deepslate_coal_ore', 'deepslate_copper_ore', 'deepslate_iron_ore', 'deepslate_gold_ore', 'deepslate_redstone_ore', 'deepslate_lapis_ore', 'deepslate_diamond_ore', 'deepslate_emerald_ore', 'nether_quartz_ore', 'nether_gold_ore', 'ancient_debris'];
            html = card('Minerales', 'Cantidad de bloques de mineral a romper. Solo bloques cargados y accesibles.', `<div class="ore-grid">${ores.map(o => `<label class="ore">${esc(o.replaceAll('_', ' '))}<input type="number" data-ore="${o}" min="0" max="10000" value="0"></label>`).join('')}</div><div class="actions">${action('Iniciar minería', 'mineOre')}</div>`) + card('Minería por capas', 'Define bloque, alturas y radio.', `<div class="form-grid">${input('Bloque', 'layerBlock', 'cobblestone')}${input('Radio (bloques)', 'layerRadius', 16, 'number')}${input('Y mínima', 'minY', 65, 'number')}${input('Y máxima', 'maxY', 78, 'number')}</div><div class="actions">${action('Minar capas', 'mineLayer')}</div>`);
            break;
        }
        case 'Granjas':
            html = `<div class="grid">${card('Piedra', 'Busca cobblestone accesible; no detecta automáticamente un generador.', `<div class="form-grid">${input('Radio', 'stoneRadius', 5, 'number')}</div><div class="actions">${action('Iniciar', 'stone')}</div>`)}${card('Cultivos', 'Cosecha cultivos maduros y replanta si hay semillas.', `<div class="form-grid">${input('Radio', 'cropRadius', 15, 'number')}</div><div class="actions">${action('Iniciar', 'crop')}</div>`)}</div>`;
            break;
        case 'Pesca':
            html = card('Pesca automática', 'Busca agua cercana. Requiere caña y un punto accesible.', `<div class="form-grid">${input('Capturas', 'fishCount', 10, 'number')}</div><div class="actions">${action('Pescar', 'fish')}</div>`);
            break;
        case 'Madera':
            html = card('Recolección de madera', 'Busca troncos cargados. Replantado automático pendiente.', `<div class="form-grid">${select('Tipo', 'woodType', ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'crimson', 'warped'], 'oak')}${input('Cantidad', 'woodCount', 32, 'number')}</div><div class="actions">${action('Talar', 'wood')}</div>`);
            break;
        case 'Combate':
            html = card('Combate de mobs', 'Solo entidades no jugadoras. Los críticos y defensa reactiva aún no están validados.', `<div class="checks">${['zombie', 'skeleton', 'spider', 'creeper', 'enderman', 'witch', 'slime', 'husk', 'drowned', 'piglin', 'blaze'].map(v => `<label class="check"><input type="checkbox" data-mob="${v}">${v}</label>`).join('')}</div><div class="actions">${action('Atacar mobs', 'combat')}${action('Detener', 'stopCombat', 'danger')}</div>`) + card('Modo peligro', 'Pausa tareas por vida baja y vuelve a un punto seguro si se configuró.', `<div class="form-grid">${input('Vida mínima', 'dangerHealth', a.dangerHealth, 'number')}${coords('safe', a.safe ?? s.position)}</div><div class="actions">${action('Guardar punto seguro', 'saveSafe')}</div>`);
            break;
        case 'Jugadores':
            html = card('Jugadores visibles', 'Los ataques a jugadores solo se inician manualmente.', `<div id="players"></div>`) + card('Comandos autorizados', 'Prefijo y lista blanca. !come, !comen y !drop.', `<div class="form-grid">${input('Prefijo', 'prefix', a.prefix)}${input('Nombres separados por coma', 'whitelist', a.whitelist.join(','))}</div><div class="actions">${action('Guardar', 'saveWhitelist')}</div>`);
            break;
        case 'Utilidades':
            html = `<div class="grid">${card('Freeze y descanso', 'Freeze detiene movimiento voluntario; no suspende gravedad del servidor.', `<div class="form-grid">${input('Intervalo de clic (s)', 'freezeSeconds', 60, 'number')}</div><div class="actions">${action('Freeze', 'freeze')}${action('Dormir ahora', 'sleep')}${action('Recoger objetos', 'pickup', '')}</div>`)}${card('Depositar', 'Indica objetos por nombre, separados por coma.', `<div class="form-grid">${input('Objetos', 'depositItems', 'cobblestone,dirt')}</div><div class="actions">${action('Depositar', 'deposit')}</div>`)}</div>` + card('Aplanar', 'Cuatro esquinas X,Z. Prototipo limitado a 12 bloques sobre altura objetivo.', `<div class="form-grid">${[1, 2, 3, 4].map(i => input(`Esquina ${i} X,Z`, 'corner' + i, '0,0')).join('')}${input('Y objetivo', 'flatY', 64, 'number')}${input('Relleno', 'fill', 'dirt')}</div><div class="actions">${action('Aplanar', 'flatten')}</div>`) + card('Waypoints', 'Guarda coordenadas por nombre y navega a ellas.', `<div class="form-grid">${input('Nombre', 'wayName', 'Base')}${coords('way', s.position)}</div><div class="actions">${action('Guardar waypoint', 'saveWay')}${action('Ir a coordenadas', 'goto', '')}</div><div id="waypoints">${Object.entries(a.waypoints).map(([n, p]) => `<div class="player"><span>${esc(n)} · ${p.x}, ${p.y}, ${p.z}</span><button data-way="${esc(n)}">Ir</button></div>`).join('')}</div>`);
            break;
        case 'Registro':
            html = card('Registro de actividad', 'Últimas 500 líneas. Exporta la vista de la cuenta o global.', `<div class="actions">${select('Filtro', 'logFilter', ['todos', 'info', 'warn', 'error'], 'todos')}${action('Limpiar', 'clearLog', '')}${action('Exportar cuenta', 'exportLog')}${action('Exportar global', 'exportAll', '')}</div><div id="fullLog" class="log"></div>`);
            break;
        case 'Ajustes':
            html = card('Apariencia y rendimiento', 'Preferencias globales del centro de control.', `<div class="form-grid">${select('Tema', 'theme', ['auto', 'light', 'dark'], state.settings.theme)}${input('Conexión escalonada (s)', 'stagger', state.settings.staggerSeconds, 'number')}${select('Distancia de visión', 'view', ['tiny', 'short', 'normal'], a.view)}</div><div class="checks">${check('Modo ahorro', 'economy', state.settings.economy)}</div><div class="actions">${action('Guardar', 'saveSettings')}</div>`) + card('Configuración', 'Exporta la configuración sin contraseñas. Importación completa no implementada.', `<div class="actions">${action('Exportar JSON', 'exportConfig')}</div>`);
            break;
    }
    $('content').innerHTML = html;
    wire(s);
}
function saveAccount(a) {
    void send({ type: 'save', account: a }).then(ok => {
        if (ok) {
            viewKey = '';
            render();
        }
    });
}
function wire(s) {
    const a = s.account;
    bind('editConn', () => openAccount(a));
    bind('saveConn', () => saveAccount({ ...a, reconnect: checked('autoReconnect'), jump: checked('autoJump'), retrySeconds: num('retry'), jumpCount: num('jumpCount'), jumpSeconds: num('jumpTime'), loginDelay: num('loginDelay') }));
    bind('sendChat', () => { const message = val('chatText'); void send({ type: 'chat', id: selected, message }); $('chatText').value = ''; });
    bind('saveFeed', () => saveAccount({ ...a, feed: checked('feed'), hunger: num('hunger') }));
    if ($('manual'))
        $('manual').onchange = () => void send({ type: 'manual', id: selected, enabled: checked('manual') });
    document.querySelectorAll('[data-key]').forEach(el => { el.onpointerdown = e => { e.preventDefault(); el.setPointerCapture(e.pointerId); key(el.dataset.key ?? '', true); el.classList.add('pressed'); }; el.onpointerup = el.onpointercancel = () => { key(el.dataset.key ?? '', false); el.classList.remove('pressed'); }; });
    bind('startChunk', () => task({ kind: 'chunkLoader' }));
    bind('stopChunk', () => send({ type: 'stop', id: selected }));
    bind('mineOre', () => task({ kind: 'ore', ores: Object.fromEntries([...document.querySelectorAll('[data-ore]')].filter(i => Number(i.value) > 0).map(i => [i.dataset.ore, Number(i.value)])) }));
    bind('mineLayer', () => task({ kind: 'layer', block: val('layerBlock'), minY: num('minY'), maxY: num('maxY'), radius: num('layerRadius') }));
    bind('stone', () => task({ kind: 'stone', radius: num('stoneRadius') }));
    bind('crop', () => task({ kind: 'crop', radius: num('cropRadius') }));
    bind('fish', () => task({ kind: 'fish', count: num('fishCount') }));
    bind('wood', () => task({ kind: 'wood', wood: val('woodType'), count: num('woodCount') }));
    bind('combat', () => task({ kind: 'combat', mobs: [...document.querySelectorAll('[data-mob]:checked')].map(i => i.dataset.mob) }));
    bind('stopCombat', () => send({ type: 'stop', id: selected }));
    bind('saveSafe', () => saveAccount({ ...a, dangerHealth: num('dangerHealth'), safe: point('safe') }));
    bind('saveWhitelist', () => saveAccount({ ...a, prefix: val('prefix'), whitelist: list('whitelist') }));
    bind('freeze', () => task({ kind: 'freeze', seconds: num('freezeSeconds') }));
    bind('sleep', () => task({ kind: 'sleep' }));
    bind('pickup', () => task({ kind: 'pickup' }));
    bind('deposit', () => task({ kind: 'deposit', items: list('depositItems') }));
    bind('flatten', () => task({ kind: 'flatten', corners: [1, 2, 3, 4].map(i => { const [x, z] = val('corner' + i).split(',').map(Number); return { x: x ?? NaN, y: num('flatY'), z: z ?? NaN }; }), y: num('flatY'), fill: val('fill') }));
    bind('saveWay', () => {
        const name = val('wayName').trim();
        if (!name) {
            toast('Escribe un nombre');
            return;
        }
        saveAccount({ ...a, waypoints: { ...a.waypoints, [name]: point('way') } });
        viewKey = '';
    });
    bind('goto', () => task({ kind: 'goto', point: point('way') }));
    document.querySelectorAll('[data-way]').forEach(el => el.onclick = () => {
        const p = a.waypoints[el.dataset.way ?? ''];
        if (p)
            task({ kind: 'goto', point: p });
    });
    bind('clearLog', () => send({ type: 'clearLog', id: selected }));
    bind('exportLog', () => download(a.username + '.txt', logText(current() ?? s)));
    bind('exportAll', async () => {
        try {
            const full = await api('/state');
            download('LiquidBrinx-global.txt', full.accounts.map(x => `=== ${x.account.username} ===\n${logText(x)}`).join('\n\n'));
        }
        catch (e) {
            toast(String(e));
        }
    });
    bind('exportConfig', () => download('LiquidBrinx.json', JSON.stringify({ accounts: state.accounts.map(x => x.account), settings: state.settings }, null, 2)));
    bind('saveSettings', async () => { await send({ type: 'settings', settings: { theme: val('theme'), economy: checked('economy'), staggerSeconds: num('stagger') } }); saveAccount({ ...a, view: val('view') }); });
    if ($('logFilter'))
        $('logFilter').onchange = () => updateLive(current() ?? s);
}
const logText = (s) => s.logs.map(l => `${l.at} ${l.level} ${l.text}`).join('\n');
function download(name, text) { const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
function updateLive(s) {
    if ($('metrics')) {
        const p = s.position;
        const metric = (label, value, sub, percentage) => `<div class="metric"><small>${label}</small><strong>${esc(value)}</strong><em>${esc(sub)}</em>${percentage !== undefined ? `<div class="meter"><i style="width:${Math.min(100, Math.max(0, percentage))}%"></i></div>` : ''}</div>`;
        $('metrics').innerHTML = metric('Vida', s.health.toFixed(0) + ' / 20', 'Puntos de salud', s.health * 5) + metric('Hambre', s.food.toFixed(0) + ' / 20', 'Alimentación', s.food * 5) + metric('Posición', p ? `${Math.floor(p.x)}, ${Math.floor(p.y)}, ${Math.floor(p.z)}` : '—', s.dimension) + metric('Reconexiones', String(s.retries), s.connectedAt ? Math.floor((Date.now() - s.connectedAt) / 60000) + ' min conectado' : 'Sin conexión');
    }
    if ($('job'))
        $('job').textContent = s.task ? `${s.task.task.kind} · ${s.task.done}${s.task.total ? ' / ' + s.task.total : ''}` : 'Sin tarea activa';
    if ($('inventory'))
        $('inventory').innerHTML = Array.from({ length: 46 }, (_, i) => { const item = s.inventory.find(x => x.slot === i); return `<div class="slot ${item ? 'filled' : ''}" title="${esc(item?.name ?? 'Ranura ' + i)}">${item ? esc(item.name.replaceAll('_', ' ')) + '<b>' + item.count + '</b>' : ''}</div>`; }).join('');
    for (const id of ['chatLog', 'fullLog']) {
        const el = $(id);
        if (!el)
            continue;
        const filter = id === 'fullLog' ? val('logFilter') : 'todos';
        const lines = s.logs.filter(l => filter === 'todos' || l.level === filter);
        const html = lines.map(l => `<div class="${l.level}">${esc(l.at.slice(11, 19))} ${esc(l.text)}</div>`).join('') || '<span class="muted">Sin mensajes.</span>';
        if (el.innerHTML !== html) {
            const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
            el.innerHTML = html;
            if (bottom)
                el.scrollTop = el.scrollHeight;
        }
    }
    if ($('players')) {
        const el = $('players');
        const html = s.players.map(p => `<div class="player"><strong>${esc(p)}</strong><div class="actions"><button data-player="${esc(p)}" data-kind="come">Ir</button><button data-player="${esc(p)}" data-kind="follow">Seguir</button><button data-player="${esc(p)}" data-kind="attack" class="danger">Atacar</button></div></div>`).join('') || '<p>No hay jugadores visibles.</p>';
        if (el.innerHTML !== html) {
            el.innerHTML = html;
            el.querySelectorAll('[data-player]').forEach(b => b.onclick = () => {
                const kind = b.dataset.kind;
                if (kind === 'attack' && !confirm('¿Atacar a ' + b.dataset.player + '?'))
                    return;
                task({ kind, player: b.dataset.player ?? '' });
            });
        }
    }
}
function openAccount(a) { editing = a?.id ?? ''; const x = a ?? defaultAccount(crypto.randomUUID()); $('accountTitle').textContent = a ? 'Editar cuenta' : 'Nueva cuenta'; $('accountFields').innerHTML = input('Nombre Minecraft', 'user', x.username, 'text', 'required maxlength="16"') + input('IP / dominio', 'host', x.host, 'text', 'required') + input('Puerto', 'port', x.port, 'number', 'required min="1" max="65535"') + input('Etiqueta', 'label', x.label) + input('Color', 'color', x.color, 'color') + input('Contraseña (opcional)', 'password', '', 'password', 'autocomplete="new-password" placeholder="Solo esta sesión"') + check('Ver contraseña', 'showPassword', false) + check('Borrar contraseña actual', 'forgetPassword', false); $('showPassword').onchange = () => { $('password').type = checked('showPassword') ? 'text' : 'password'; }; $('accountDialog').showModal(); }
$('accountForm').onsubmit = async (e) => {
    e.preventDefault();
    const existing = state.accounts.find(x => x.account.id === editing)?.account;
    const account = { ...(existing ?? defaultAccount(crypto.randomUUID())), username: val('user').trim(), host: val('host').trim(), port: num('port'), label: val('label'), color: val('color') };
    const password = checked('forgetPassword') ? '' : val('password') || undefined;
    if (await send({ type: 'save', account, password })) {
        selected = account.id;
        viewKey = '';
        $('accountDialog').close();
        render();
    }
};
const keys = { w: 'forward', a: 'left', s: 'back', d: 'right', ' ': 'jump', Shift: 'sneak', ArrowLeft: 'lookLeft', ArrowRight: 'lookRight', ArrowUp: 'lookUp', ArrowDown: 'lookDown' };
const held = new Map();
function key(k, down) {
    const id = down ? selected : held.get(k) ?? selected;
    if (down) {
        if (held.has(k) && !k.startsWith('look'))
            return;
        held.set(k, id);
    }
    else
        held.delete(k);
    void send({ type: 'control', id, key: k, down });
}
function releaseKeys() {
    for (const k of [...held.keys()])
        key(k, false);
}
window.addEventListener('keydown', e => {
    if (tab !== 'Control' || !current()?.manual || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName))
        return;
    const k = keys[e.key] ?? keys[e.key.toLowerCase()];
    if (k) {
        e.preventDefault();
        key(k, true);
    }
});
window.addEventListener('keyup', e => {
    const k = keys[e.key] ?? keys[e.key.toLowerCase()];
    if (k && held.has(k)) {
        e.preventDefault();
        key(k, false);
    }
});
window.addEventListener('blur', releaseKeys);
document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    document.body.classList.toggle('economy', paused || state.settings.economy);
    if (paused)
        releaseKeys();
    else
        void refresh();
});
const closeDialog = () => {
    const d = $('closeDialog');
    if (!d.open)
        d.showModal();
};
bind('add', () => openAccount());
bind('connectAll', () => send({ type: 'connectAll' }));
bind('disconnectAll', () => send({ type: 'disconnectAll' }));
bind('stopAll', () => send({ type: 'stopAll' }));
bind('close', closeDialog);
bind('minimize', () => native ? native.core.invoke('minimize_window') : toast('Disponible en la aplicación de escritorio'));
bind('background', () => {
    if (native)
        void native.core.invoke('hide_window');
    else
        toast('Disponible en la aplicación de escritorio');
    $('closeDialog').close();
});
bind('quit', async () => {
    if (native) {
        try {
            await native.core.invoke('quit_app');
        }
        catch (e) {
            toast(String(e));
        }
        return;
    }
    if (await send({ type: 'shutdown' })) {
        toast('Cuentas desconectadas');
        $('closeDialog').close();
    }
});
document.querySelectorAll('[data-close]').forEach(el => el.onclick = () => $(el.dataset.close ?? '').close());
if (native)
    void native.event.listen('request-close', closeDialog);
render();
void bootstrap();
setInterval(() => {
    if (!paused)
        void refresh();
}, 1000);
