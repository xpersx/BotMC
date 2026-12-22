# LiquidBrinx — informe de entrega parcial
Fecha: 21 de diciembre de 2026. Entorno real: Linux x86-64, Node 22.16.0, TypeScript global y Java 21. No hay Rust/MSVC, WebView2 ni dependencias Mineflayer instaladas. `npm view mineflayer` falló con `EAI_AGAIN` (resolución DNS). No se descargaron paquetes ni un servidor. No hay BOT.exe, instalador ni validación en Windows. La compilación que sí se ejecutó es exclusivamente TypeScript, con declaraciones locales de la interfaz de Mineflayer y @types/node preinstalado; no comprueba que las APIs de los plugins coincidan en tiempo de ejecución.

## Matriz de funciones
✅ = comprobado en el alcance indicado, ⚠️ = implementación parcial o sin probar en Minecraft/Windows, ❌ = falta. Ninguna tarea de Minecraft obtuvo un ✅ de integración real.

| Función | Estado | Alcance / limitación |
|---|---|---|
| TypeScript estricto, protocolo compartido | ✅ | tsc sin errores; frontera de plugins declarada localmente |
| Node + Mineflayer y plugins | ⚠️ | Declarados y adaptador escrito; no instalados ni ejecutados |
| API HTTP local/token/CORS | ✅ | Prueba HTTP real en loopback con adaptador simulado |
| Tauri 2, ventana propia, marco y transparencia | ⚠️ | Configuración/Rust escritos; no compilados |
| Mica/Acrylic y fondo alternativo | ⚠️ | Config y CSS; no renderizado WebView2 |
| Botones circulares, minimizar, arrastrar | ⚠️ | UI/anfitrión escritos; no prueba nativa |
| Bandeja, menú, abrir instancia única | ⚠️ | Anfitrión escrito; no compilado |
| Cierre/segundo plano y guardado | ⚠️ | Diálogo y acciones; no prueba nativa |
| Sin consola ni permisos admin | ⚠️ | Flags y NSIS currentUser; no comprobado |
| Logo F y créditos | ✅ | PNG e ICO generados y archivos presentes |
| Agregar, editar, quitar hasta 10 cuentas | ✅ | Reglas de motor, límite, nombre único; UI no validada |
| Cuenta independiente y conexión múltiple | ✅ | 10 sesiones simuladas; sin Minecraft real |
| Conectar, desconectar, detener global | ⚠️ | Motor probado parcialmente con simulación |
| Conexión escalonada configurable | ✅ | Cálculo y conexión simulada |
| Visión baja y resumen no seleccionado | ⚠️ | Config y respuesta resumida; no rendimiento real |
| Java offline, versión automática | ⚠️ | Adaptador implementado sin conexión real |
| Contraseña opcional/ver/ocultar | ⚠️ | UI y memoria de sesión; no persistencia cifrada |
| Auto-register / auto-login | ⚠️ | Login simulado; patrones de plugin limitados; register real sin probar |
| Auto-respawn y posición de muerte | ⚠️ | Eventos escritos; no prueba real |
| Auto-reconexión y contador/backoff | ✅ | Kick, retry, cancelación probados con simulación |
| Auto-saltos ajustables | ⚠️ | Implementados en reposo; no prueba real |
| Panel coordenadas/dimensión/vida/hambre/tiempo/reintentos | ⚠️ | Datos y UI; no prueba real |
| Inventario visual/armadura/mano | ⚠️ | Cuadrícula de ranuras por nombre; iconos de ítems y etiquetas especiales pendientes |
| Comida disponible/auto-feed | ⚠️ | Selección de comida durante reposo/freeze; no durante todas las tareas |
| Chat de juego | ⚠️ | Envío y mensajes en UI; no prueba real |
| WASD, salto, shift, cámara, golpe/uso | ⚠️ | Control de teclado y botones; no validación de juego |
| Pausar tareas en control manual | ⚠️ | Cancelación implementada; no prueba de juego |
| Lista blanca, prefijo, !come, !comen, !drop | ✅/⚠️ | Reglas y drop simulados probados; movimiento real pendiente |
| Pathfinder puertas, portones, trampillas, escaleras, agua | ⚠️ | Movements conservador; no cobertura específica ni prueba en mundo |
| Evitar peligros | ⚠️ | Lista de bloques y precauciones de excavación; no garantiza vacío/agua/lava |
| Atasco y timeout | ⚠️ | Reintentos/timeout de ruta y prueba de cancelación; sin detector por desplazamiento o rotura de obstáculo |
| Modo peligro y punto seguro | ⚠️ | Vida baja; falta detección completa de lava, asfixia, caída y mobs, así como tótem |
| Memoria de lugar/progreso y retoma | ⚠️ | Persistencia del job/posición, sin reconexión real y sin garantía de no repetir acciones tras caída brusca |
| Minería por todos los ores | ⚠️ | Busca y rompe ores cargados; no excava túnel automáticamente ni garantiza descenso/recogida |
| Volver por el mismo camino | ⚠️ | Puntos visitados en memoria, no trayectoria exacta ni persistida |
| Minería por capas, radio/chunks | ⚠️ | Regla de área probada; radio de 1–48; exploración completa no implementada |
| Pico, mejor herramienta, durabilidad/antorchas | ⚠️ | Espera pico y solicita mejor herramienta; sin alerta desgaste/antorchas |
| Granja de piedra y generadores | ⚠️ | Búsqueda de cobblestone, depósito; no identifica generador; protección de fluidos puede impedir romperlo |
| Cultivos maduros y replantar | ⚠️ | Código para trigo, zanahoria, papa, remolacha, nether wart; sin prueba real |
| Cofres/barriles, lleno, continuar | ⚠️ | Depósito/espera/reintento; sin prueba real; no elige alternativas llenas |
| Pesca, agua y caña | ⚠️ | Busca agua y espera caña; no validación de punto o lanzamiento |
| Madera/tipo/cantidad | ⚠️ | Busca troncos y cuenta bloques; no tala árbol completo ni replanta |
| Dormir ahora | ⚠️ | Busca cama y duerme; no prueba real |
| Dormir automáticamente | ❌ | Pendiente |
| Combate mobs y mejor arma | ⚠️ | Plugin pvp y selección espada; no prueba de cooldown/ataque |
| Críticos, defensa reactiva | ❌ | Pendientes |
| Auto-armadura | ⚠️ | Plugin cargado en adaptador; no prueba real |
| Auto-tótem | ❌ | Pendiente |
| Huida por vida baja | ⚠️ | Punto seguro opcional; no prueba real |
| Jugadores: seguir, ir, atacar manualmente, dejar de seguir | ⚠️ | UI y tareas; detener cancela seguimiento; sin prueba real |
| Freeze/clic periódico/auto-feed | ⚠️ | Inmovilidad voluntaria; la gravedad real no se suspende ni se promete |
| Aplanar 4 esquinas, altura, relleno/progreso | ⚠️ | Geometría probada; operación prototipo limitada a 12 bloques sobre altura; sin prueba real |
| Depositar y conservar herramientas/comida | ⚠️ | Selección explícita por nombre, filtro de depósito automático; sin prueba real |
| Waypoints y recoger ítems | ⚠️ | Persistencia y navegación escritas; sin prueba real |
| Mensajes automáticos/notificaciones escritorio | ❌ | Pendientes |
| Registro por cuenta, hora, colores, filtro, limpiar y exportar | ⚠️ | Código y límite 500; UI no probada; archivo rotativo implementado |
| Registro global | ⚠️ | Exportación global, no vista global dedicada |
| Tema claro/oscuro/auto, modo ahorro/reducir movimiento | ⚠️ | CSS y pausa render oculto; no inspección visual |
| Iniciar con Windows | ❌ | Pendiente |
| Exportar/importar configuración | ⚠️ | Exportación escrita; importación pendiente |
| AppData y restauración | ✅/⚠️ | Persistencia atómica probada en carpeta temporal Linux; AppData Windows sin probar |
| Contraseñas cifradas persistentes | ❌ | No guardadas en disco; falta DPAPI/almacén seguro |
| Manejo errores y limpieza timers/listeners | ⚠️ | Aislamiento y cancelación simulados; sin análisis de fugas ni garantía de recuperación global |
| ESLint/Prettier | ⚠️ | Configuración escrita; no instalados; no pasan verificación aún |
| UI doce pestañas/animaciones/accesibilidad | ⚠️ | Implementación HTML/CSS/TS; Chromium bloqueado por administrador antes de navegar |
| CPU/RAM y 30 min con 10 bots | ❌ | No medidos con bots reales |
| Pruebas de caos y red | ❌ | Kick simulado únicamente; sin red real |
| BOT.exe e instalador, Windows limpio | ❌ | No generados ni probados |

## Pruebas ejecutadas
- `npm test`: 14/14 aprobadas, 0 fallos. Incluye TypeScript estricto, validación y límite, lista blanca, geometría, backoff, persistencia, 10 sesiones simuladas, kick/reintento, login simulado, drop autorizado, goto simulado, timeout/abort y API HTTP loopback (token y CORS). Log: `test-results-unit.txt`.
- `npm run lint`: bloqueada, `eslint: not found`. No se verificó Prettier. Se aplicó el impresor de TypeScript instalado para mejorar legibilidad, que no equivale a Prettier.
- `npm run build`: abortó explícitamente porque el entorno no es Windows. No se generó ningún archivo EXE. Log: `test-results-build.txt`.
- `npm run test:live`: no arrancó, `Cannot find module 'mineflayer'`. Log: `test-results-live.txt`.
- Playwright Chromium: `net::ERR_BLOCKED_BY_ADMINISTRATOR` al abrir loopback; no se superó la navegación inicial, no se crearon capturas. Log: `test-results-ui.txt`. Se incluye script reproducible con motor simulado; no se sorteó la política del navegador.
- No se descargó Paper/vanilla, aunque Java está instalado. Se incluye configuración local y guía. Sin pruebas en un mundo real ni de 30 minutos ni red.

## CPU/RAM reales
| Escenario | CPU | RAM |
|---|---|---|
| 1 bot reposo | No medido | No medido |
| 1 bot trabajando | No medido | No medido |
| 10 bots reposo | No medido | No medido |
| 10 bots trabajando | No medido | No medido |

No se extrapola a partir de simulación. `tests/live.mjs` prepara medición de proceso del motor con 1–10 conexiones reales, cuando se disponga de servidor; aún no mide anfitrión/WebView2 ni trabajo automatizado representativo.

## Riesgos y próximos pasos
1. Validar fase 0 en Windows real con toolchain instalado, compilar Rust y resolver errores de configuración/recursos. Luego probar instalación limpia, bandeja, consola, instancia única y cierre. No considerar válido `BOT.exe` hasta eso.
2. Instalar versiones compatibles, generar lockfile, sustituir interfaces locales por tipos reales de los plugins y resolver lint/formato. Probar Mineflayer contra un servidor desechable.
3. Validar cancelación de todas las operaciones (equipar, abrir inventario, consumir, dormir, etc.) y listeners del adaptador; no se ha demostrado ausencia de fugas ni recuperación del motor tras excepción fatal.
4. Completar autentificación configurable, DPAPI o Credential Manager, rutas y tareas faltantes; jamás probar minería/aplanado en un mundo valioso sin copia de seguridad.
5. Pruebas reales por tarea, 10 bots/30 minutos, red y benchmark con CPU/RAM del motor y anfitrión. Pulido visual con capturas reales. No usar todavía como producto final.
