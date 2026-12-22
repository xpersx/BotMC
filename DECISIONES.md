# Decisiones
- Objetivo Tauri 2 + WebView2, Node separado y oculto, API HTTP local con token aleatorio. Se prefiere a Edge app para permitir bandeja e instancia única. En este entorno Linux sin Rust/MSVC ni acceso al registro npm no es posible validar el prototipo Windows. Fase 0 no aprobada.
- Distribución prevista: instalador Tauri con BOT.exe y recursos (Node y dependencias), no un ejecutable único portable; preserva archivos de minecraft-data. El instalador no se ha generado.
- Contraseña solo en memoria de la sesión, no se almacena en disco. Se prioriza no exponer secretos antes que restauración completa.
- Movimiento conservador sin romper bloques automáticamente al buscar rutas. El mundo/servidor tiene autoridad sobre la física; freeze en aire no se puede garantizar desde un cliente normal.
- El protocolo HTTP autenticado se usa por simplicidad y validación de loopback; no WebSocket. El token se transmite al anfitrión por stdout capturado, no se muestra una consola prevista en release.
- Las tareas incompletas se marcan explícitamente. Se optó por entregar un prototipo de código con pruebas de reglas y de API en lugar de detener todo por la fase 0; no se da por superado su criterio de salida.
- Sin lockfile: las dependencias no se resolvieron por bloqueo DNS. No se hicieron cambios del sistema para instalar herramientas ni para sortear política de Chromium.
- Diseño visual: degradado azul/púrpura, modo oscuro/auto/claro y logo F pixelado original. No hay capturas verificadas de la interfaz.
