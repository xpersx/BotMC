# LiquidBrinx · prototipo de desarrollo v0.1
**No es una versión lista para producción. No incluye BOT.exe.** El motor real y Tauri requieren instalación y pruebas en Windows. El código fue compilado en Linux y las pruebas automatizadas se realizaron con un adaptador simulado; no se probó Minecraft real. Consulta `INFORME.md`.

## Compilar en Windows x64
1. Instala Node.js 22 LTS, Rust estable con target `x86_64-pc-windows-msvc`, Visual Studio Build Tools con C++/Windows SDK y WebView2. Requisitos oficiales: https://v2.tauri.app/start/prerequisites/.
2. Desde la carpeta del proyecto: `npm install` (no hay lockfile porque no fue posible descargar paquetes). Después `npm run format`, `npm run lint`, `npm test`. Corrige cualquier problema de dependencias antes de usar bots reales.
3. `npm run dev` inicia el motor y la UI de desarrollo en http://127.0.0.1:1420. Abre esa dirección manualmente. No es el anfitrión nativo; esta modalidad puede mostrar terminal.
4. `npm run build` intenta compilar el anfitrión Tauri, incluir Node y dependencias, generar el instalador NSIS y copiar el ejecutable y recursos a `dist/`. El resultado esperado es `dist/BOT.exe` acompañado por `dist/runtime/` y un instalador. **No verificado**. No copies el ejecutable sin sus recursos. El instalador está pensado para usuario actual y WebView2 offline, pero debe validarse en Windows limpio.

## Uso previsto
Agrega nombre, IP y puerto de tu servidor Minecraft Java propio con cuentas offline. Configura la contraseña si tu plugin de autenticación la solicita (se conserva en memoria hasta cerrar). Conecta, selecciona una pestaña y asigna tareas. Prueba primero en un mundo desechable; minería, aplanado, combate y depósito modifican el mundo. Mantén el servidor de prueba en loopback y no publiques un servidor con `online-mode=false` en Internet.

## Pruebas
- `npm test`: reglas, persistencia, ciclo de conexión simulado y API HTTP real.
- `npm run test:live`: requiere servidor Minecraft local y dependencias. En PowerShell, `$env:BOT_COUNT='10'; $env:TEST_SECONDS='1800'; npm run test:live` mide CPU de motor y RSS durante 30 minutos si todos conectan. No cubre aún cada tarea.
- `node scripts/prepare.mjs` y `node tests/preview.mjs`: UI con motor explícitamente simulado, únicamente en localhost. Con variable `DEMO=1` crea dos cuentas de muestra.
- `python tests/ui_test.py`: prueba UI con Playwright Python y Chromium (ruta de Chromium específica de Linux; adaptar en otro entorno). El intento fue bloqueado por la política del navegador del entorno.

## Contenido
`src/engine/` motor y tareas, `src/shared/` protocolo, `src/ui/` interfaz, `src-tauri/` anfitrión nativo, `tests/` pruebas, `test-server/` configuración de QA. `AGENTS.md`, `PROGRESO.md`, `DECISIONES.md` documentan la continuación. El archivo `historial.git.bundle` del ZIP contiene los commits; se puede importar con `git clone historial.git.bundle LiquidBrinx-git`.

Créditos: Flyzx1 en YouTube. No afiliado a Mojang ni Microsoft.
