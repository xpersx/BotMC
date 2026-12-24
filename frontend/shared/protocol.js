export const defaultSettings = { staggerSeconds: 3, theme: 'auto', economy: false };
export const defaultAccount = (id) => ({ id, username: '', host: 'localhost', port: 25565, label: '', color: '#60a5fa', reconnect: true, retrySeconds: 15, jump: false, jumpCount: 2, jumpSeconds: 60, loginDelay: 1, feed: true, hunger: 14, dangerHealth: 6, view: 'tiny', whitelist: [], prefix: '!', waypoints: {} });
