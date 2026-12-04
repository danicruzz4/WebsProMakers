# Recursos visuales avanzados: análisis y plan

Estado: **fase 1 hecha** (4-12-2026): movimiento CSS, vídeo de portada y recorrido 360°. **Fase 2A hecha** (4-12-2026): visor 3D con model-viewer y GLB optimizado en el generador. **Fase 2B hecha** (4-12-2026): escena 3D con Three.js. **Fase 2C hecha** (4-12-2026, commit 307b810): escenas de Spline. **Fase 2D preparada en local, sin publicar** (4-12-2026): Meshy, sin probar contra la API real (ver 2A-2D abajo). Campos en `negocios/LEEME.md`. Resto de la fase 2 (selección automática) y fases 3-4 sin empezar.
Ninguna herramienta de IA está conectada. Lo marcado "comprobado" lo he medido yo; lo marcado "según fuentes" sale de webs de terceros y hay que confirmarlo en la web oficial antes de pagar nada.

---

## 1. Entorno actual

| Cosa | Estado |
|---|---|
| Node / npm | 26.14.0 / 11.21.3 |
| Dependencias | Solo `sharp` (fotos → WebP). Nada de 3D, vídeo ni panorámicas |
| ffmpeg (vídeo) | **No instalado**. Tampoco Homebrew |
| Optimizador GLB (gltf-transform, gltfpack) | No instalado |
| Generador | `npm run demo <slug>` lee `negocios/<slug>/datos.json` y crea la propuesta. Es el sitio natural para meter los recursos nuevos |
| Publicación | Cloudflare Pages, estático. Límite de 25 MiB por archivo |

Conclusión: hoy podemos hacer panorámicas 360° y "vídeo falso" con CSS sin instalar nada. Para vídeo real y 3D hacen falta 2 herramientas de desarrollo gratuitas (fase 1 y 2).

## 2. Las herramientas, una a una

### Peso real de las librerías web (comprobado, gzip)

| Librería | Versión | Licencia | Peso que descarga el visitante |
|---|---|---|---|
| Pannellum (360°) | 2.5.7 | MIT | **~21 KB** (JS + CSS) |
| Three.js + cargador GLB + controles | 0.187.0 | MIT | **~230 KB** |
| model-viewer (Google, visor de productos 3D) | 4.4.0 | Apache-2.0 | **~290 KB** (incluye Three.js y AR) |
| Spline viewer | 2.0.229 | Sin licencia publicada en npm | **~1.000 KB** + la escena |

Spline pesa 4 veces más que Three.js. En móvil con 4G de Langkawi eso son varios segundos. Solo tiene sentido cargándolo al pulsar.

### Tabla resumen

| Herramienta | Para qué | ¿Gratis? | ¿API? | ¿MCP? | Exporta | Automatizable gratis |
|---|---|---|---|---|---|---|
| **Hailuo AI** (MiniMax) | Vídeo desde foto | Créditos de prueba que caducan; **marca de agua y sin uso comercial** (según fuentes) | Sí, de pago por segundo (~0,08 $/s a 768p, según fuentes) | **Sí, oficial**: `minimax-mcp` (Python) y `MiniMax-MCP-JS`. Necesita clave de API de pago | MP4 | **No** |
| **Spline** | Escenas 3D interactivas | Sí, pero **logo de Spline** en lo exportado | No hay API REST pública | **Sí, oficial**: `https://mcp.spline.design/mcp`, con cupo diario según plan (cupo del plan gratis: no publicado) | Visor web (`.splinecode`), iframe, código en planes de pago | Parcial (sin comprobar) |
| **Skybox AI** (Blockade Labs) | Panorámicas 360° generadas con IA | Vista previa; la descarga en gratis es dudosa y **sin licencia comercial** (según fuentes) | Sí, desde el plan de 60 $/mes (web oficial) | No he encontrado | JPG/PNG equirectangular, HDRI/EXR en pago | **No** |
| **Pannellum** | Visor 360° | **Sí, open source** | No hace falta | No hace falta | — | **Sí** |
| **Meshy AI** | Modelos 3D desde texto o foto | 100 créditos/mes; modelos con **licencia CC BY 4.0 (hay que citar a Meshy)**; descargas de los modelos nuevos quizá no incluidas | Sí, **solo planes de pago** (Pro ~20 $/mes, según fuentes) | La documentación menciona un MCP; depende de la API de pago | GLB, FBX, OBJ, USDZ, STL | **No** |
| **Three.js** | Motor 3D propio | **Sí, open source** | No hace falta | No hace falta | — | **Sí** |

Además, gratis y sin cuenta (no estaban en tu lista, pero cubren huecos):
- **model-viewer**: visor de productos 3D listo, con "ver en tu casa" (AR) en móvil. Mejor que programar Three.js para el caso tienda.
- **gltf-transform**: comprime modelos GLB (MIT). Un modelo de 26 MB puede quedar en menos de 1 MB.
- **ffmpeg**: convierte y comprime vídeo a MP4/WebM. Es lo que nos falta para cualquier vídeo, venga de Hailuo o del móvil del dueño.

### Qué se puede conectar a Claude Code de verdad

| Integración | Tipo | Coste | Estado |
|---|---|---|---|
| Pannellum, Three.js, model-viewer | Código en nuestras plantillas | 0 | Lo programo yo. Sin cuentas |
| ffmpeg, gltf-transform, sharp | Herramientas de línea de comandos desde el generador | 0 | Hay que instalarlas (fase 1 y 2) |
| MiniMax MCP (Hailuo) | Servidor MCP local con vuestra clave | Pago por vídeo | Sin probar. Solo si hay presupuesto |
| Spline MCP | Conector remoto con inicio de sesión | Cupo según plan | Sin probar. Sirve para crear/editar escenas, no para quitar el logo |
| Meshy MCP / API | API con clave | Plan de pago | Sin probar |
| Skybox AI | API con clave | 60 $/mes mínimo | Sin probar. No lo recomiendo (ver abajo) |

Ninguna integración de IA es automática y gratis a la vez. Las de IA son manuales (vosotros generáis en la web) o de pago (MCP/API).

## 3. Regla de honestidad (importante)

Nuestra regla es "prohibido inventar". Aplicada a la IA:
- **Hailuo**: solo para dar movimiento a fotos reales del negocio (cámara, vapor, agua, luz). Nunca añadir platos, gente, vistas o instalaciones que no existen.
- **Skybox AI**: **nunca** para representar el local. Una panorámica inventada de un hotel es publicidad engañosa. Solo fondos decorativos genéricos (un cielo, una playa abstracta) y aun así poco útil. Para enseñar el local, foto 360° real + Pannellum.
- **Meshy**: solo modelos de productos reales, a partir de fotos del producto, y con el visto bueno del dueño antes de publicarlo.
- Todo recurso generado con IA queda apuntado en `datos.json` (herramienta, plan, licencia, marca de agua sí/no).

## 4. Sistema de decisión

Antes de cada web, en este orden. La pregunta clave: **¿este recurso ayuda a vender o solo adorna?**

1. Sector y objetivo de la web (reservas, pedidos, visitas a tienda…).
2. Material disponible: fotos, vídeos, foto 360°, productos físicos.
3. Coste de carga en móvil y coste de producción.
4. Propuesta de recursos en tabla para que la aprobéis. No se implementa nada sin ese visto bueno.

### Matriz por sector

| Sector | 1ª opción | 2ª opción | Solo si lo justifica | Evitar |
|---|---|---|---|---|
| Restaurante, bar, café | Portada con movimiento (CSS o vídeo de platos reales) | 360° del local si hay foto 360° real | Spline decorativo | Modelos 3D de platos (pesan y no venden más que una buena foto) |
| Hotel, villa | 360° de habitaciones y piscina con recorrido | Vídeo de portada | Elemento 3D decorativo | Skybox inventado |
| Tienda | Visor 3D con AR del producto estrella | Vídeo de producto | Colección animada | 3D de todo el catálogo |
| Inmobiliaria | Recorrido 360° con puntos de interés | Vídeo de la propiedad | Modelo 3D arquitectónico (si el cliente lo tiene) | — |
| Gimnasio, estética, spa | Vídeo de instalaciones | Animaciones de servicios | 3D | 360° salvo que el local sea su fuerte |
| Excursiones | Vídeo de la experiencia (material del operador) | 360° del barco/lugar | — | 3D |

### Niveles comerciales (sin precios todavía)

| Nivel | Qué lleva | Herramientas | Coste de producción |
|---|---|---|---|
| **Estándar** | Lo actual + portada con movimiento suave por CSS | sharp | 0 |
| **Premium** | Vídeo de portada (del cliente o Hailuo de pago), animaciones avanzadas, 1 panorámica | ffmpeg, Pannellum, Hailuo | Hailuo: 1 mes de plan o pago por clip |
| **Experience** | Recorrido 360° con varios puntos, visor 3D/AR de productos, escena Spline | + model-viewer, Three.js, gltf-transform, Meshy, Spline | Planes de pago de Meshy/Spline durante el proyecto |

Para las **propuestas en frío** (demos que mandamos sin que nos lo pidan): solo nivel Estándar y, si el negocio tiene material propio, 360° o vídeo. No gastamos dinero en IA para un negocio que aún no ha dicho que sí.

## 5. Arquitectura técnica

Encaja en el generador actual. No cambia nada de lo que ya funciona: si `datos.json` no trae el campo nuevo, la propuesta sale igual que hoy.

### Archivos nuevos

```
negocios/<slug>/media/          ← vídeos, panorámicas y modelos originales (como fotos/)
plantillas/_comun/multimedia/   ← componentes (HTML + JS + CSS)
  cinematic-background          ← movimiento suave sobre una foto, solo CSS (0 KB extra)
  hero-video                    ← vídeo de portada con póster
  panorama-360                  ← Pannellum, una o varias escenas con puntos
  product-3d                    ← model-viewer, girar/ampliar/AR
  interactive-3d                ← Three.js, para escenas a medida
  spline-scene                  ← Spline, solo al pulsar
public/vendor/                  ← Pannellum, model-viewer, Three.js alojados por nosotros
scripts/demo/media.mjs          ← optimiza vídeo (ffmpeg), panorámicas (sharp) y GLB (gltf-transform)
```

Las librerías se sirven desde nuestro dominio, no desde un CDN externo: más fiable, sin rastreo de terceros y con caché de Cloudflare.

### Campo nuevo en `datos.json` (borrador)

```json
"multimedia": {
  "portada": {
    "tipo": "video",
    "archivo": "media/portada.mp4",
    "poster": "f01.jpg",
    "origen": { "herramienta": "hailuo", "plan": "standard", "marca_agua": false }
  },
  "panoramas": [
    { "archivo": "media/piscina-360.jpg", "titulo": { "en": "Pool", "ms": "Kolam" },
      "puntos": [ { "yaw": 40, "pitch": -5, "ir_a": "habitacion", "texto": { "en": "Room", "ms": "Bilik" } } ] }
  ],
  "modelos": [
    { "archivo": "media/bolso.glb", "poster": "g01.jpg", "ar": true, "nombre": { "en": "Batik bag", "ms": "Beg batik" } }
  ],
  "spline": { "url": "https://prod.spline.design/…/scene.splinecode", "poster": "f02.jpg" }
}
```

Los colores y fuentes salen de `colores` y `fuentes` del negocio, como el resto de la página. Cada componente usa las mismas variables CSS.

### Reglas de rendimiento (las comprobará `npm run check`)

| Recurso | Límite | Cómo carga |
|---|---|---|
| Vídeo de portada | MP4 H.264 sin audio, máx. 12 s: 1280 px ≤ 2,5 MB (ordenador) y ≤ 1,2 MB para móvil, recortado al formato de la portada en el móvil (9:16 a pantalla completa, 4:3,4 en las demás) y de 720 px de ancho como máximo. Solo MP4: lo reproduce cualquier móvil | Póster WebP primero. El vídeo solo arranca si **no** hay "movimiento reducido", "ahorro de datos" ni conexión lenta. Si no, se queda la foto |
| Movimiento CSS | 0 KB | Desactivado con movimiento reducido |
| Panorámica | 4096×2048 máx. (límite de muchos móviles), JPEG ≤ 1,5 MB | Foto fija con botón "Ver en 360°". Pannellum se descarga al pulsar |
| Modelo GLB | ≤ 2 MB tras compresión | Póster WebP. model-viewer carga al verlo en pantalla o al pulsar |
| Spline | ~1 MB + escena | **Solo al pulsar**. En móvil, por defecto, se queda el póster |
| Todo | — | Sin JavaScript sigue viéndose la foto. Accesible con teclado y texto alternativo |

La regla general: la primera pantalla nunca espera a un recurso pesado.

## 6. Procedimiento para recursos hechos a mano

Para lo que generéis vosotros en Hailuo, Spline, Meshy o una cámara 360°:

1. **Generar** con estos ajustes:
   - Hailuo: foto real del negocio, 16:9 (portada en ordenador) y 9:16 (móvil) si se puede, 6–10 s, movimiento de cámara suave. Descarga sin marca de agua (requiere plan de pago).
   - Foto 360°: cámara 360 o app que dé **imagen equirectangular 2:1** (las panorámicas normales del móvil no valen para 360° completo).
   - Meshy: foto del producto con fondo limpio. Descargar en **GLB**.
   - Spline: exportar "Public URL / Viewer" y copiar la URL `.splinecode`. Con plan gratis sale el logo de Spline.
2. **Guardar** el archivo en `negocios/<slug>/media/` con nombre claro (`portada.mp4`, `piscina-360.jpg`, `bolso.glb`).
3. **Decirme** "media de <slug>: …" y qué herramienta y plan usasteis.
4. Yo añado el bloque `multimedia` a `datos.json`, ejecuto `npm run demo <slug>` (que comprime todo) y `npm run check`, y lo pruebo en móvil antes de publicar.

## 7. Plan por fases

| Fase | Qué | Instala | Coste | Necesita vuestro OK |
|---|---|---|---|---|
| **0** | Este análisis | Nada | 0 | — |
| **1** | Movimiento CSS, vídeo de portada con póster, visor 360° con Pannellum, carga diferida y reglas en `check` | `ffmpeg-static` (dev, licencia GPL, binario de decenas de MB en vuestro Mac, no se publica) + Pannellum en `public/vendor/` (21 KB) | 0 | Sí: toca `plantillas/`, `scripts/demo*` y `check` |
| **2** | Visor 3D de productos (model-viewer, con AR) y escena Three.js base | `@gltf-transform/cli` (dev) + model-viewer y Three.js en `public/vendor/` | 0 | Sí |
| **3** | Prueba real con 1 negocio de cada tipo: medir tiempo de carga en móvil (Lighthouse) y horas de trabajo | Nada | 0 | Sí: elegir los negocios |
| **4** | Integraciones de pago, una a una y solo con un cliente que lo pague: MiniMax MCP (Hailuo), Meshy, Spline MCP | Según la herramienta. Claves en variables de entorno, nunca en el repo | El plan de cada herramienta | Sí, cada una |

Las fases 1 y 2 aplican solo a propuestas nuevas, vía generador. Las propuestas ya publicadas no se tocan.

Tras la fase 3 tendremos datos reales (peso, segundos de carga, horas por recurso) para poner precios a Premium y Experience.

### Fase 2A: lo hecho y lo medido (4-12-2026)

- devDependencies nuevas (gratis, MIT): `@gltf-transform/core`, `extensions` y `functions` 4.5.1, `meshoptimizer` 1.3.0 y `draco3dgltf` 1.5.7 (solo para leer GLB con Draco). Solo se usan al generar; no llegan al visitante.
- Autoalojado en `public/vendor/`: `model-viewer-4.4.0/` (Apache-2.0) y `meshopt-1.3.0/` (MIT), con sus licencias. Ninguna petición a servidores de terceros.
- Código: `scripts/demo/modelos.mjs` (optimizador), `plantillas/_comun/secciones/modelos.html`, `modelos.css` y `motor-3d.js` (solo se añaden si hay modelos). Límites en `scripts/demo/limites.mjs` (`MODELO`).
- Medido en la demo local del restaurante ficticio con un modelo de prueba rotulado (esfera de 160.000 triángulos, textura PNG de 2048 px):
  - GLB: 12,9 MB → 635 KB, 95.000 triángulos.
  - Móvil, 4G lenta y CPU ×4: LCP 5,45 s con la sección 3D frente a 5,42 s sin ella (ruido). 0 KB de librería y de modelo antes de pulsar. El HTML crece ~9 KB sin comprimir.
  - Al pulsar, en local sin compresión: model-viewer 1.045 KB, decodificador 29 KB y GLB 635 KB; ~12 s hasta verlo con 4G lenta. Cloudflare sirve el JS comprimido (~290 KB gzip), así que en producción será bastante menos: **sin medir todavía**.
  - Funciona: abrir, girar solo, foco con teclado, textos al cambiar de idioma, sin WebGL (se queda la foto con aviso, no baja nada), GLB que falla (aviso y se puede reintentar), "reducir movimiento" (no gira solo), la rueda del ratón no atrapa el scroll.
  - **Sin probar**: realidad aumentada en un Android o iPhone reales (en el emulador el botón no sale, como debe), y el arrastre táctil real.

### Fase 2B: escena 3D con Three.js (4-12-2026)

- Para qué: espacios y conjuntos que se recorren girando la cámara, con vistas guardadas y etiquetas (villa, habitación, local, barco, maqueta de inmobiliaria). Para un objeto suelto sigue siendo mejor model-viewer (2A), que trae AR.
- devDependencies nuevas (gratis, MIT): `three` 0.187.0 y `esbuild` 0.28.2. Three.js 0.187 ya no publica versión minificada (núcleo + módulo = 2,1 MB): `npm run vendor:three` (`scripts/vendor-three.mjs`) empaqueta solo lo que se usa (núcleo, GLTFLoader, OrbitControls, MeshoptDecoder, Raycaster) en `public/vendor/three-0.187.0/escena.min.js`: 655 KB, **164 KB con gzip** (model-viewer: 290 KB).
- Código: `plantillas/_comun/secciones/escena.html`, `escena.css` y `motor-escena.js` (solo si hay escena); `multimedia.escena` en el generador, el validador y el check. El GLB usa el optimizador de 2A.
- Optimización en el navegador: sin bucle continuo (pinta solo si algo cambia), para fuera de pantalla, resolución máxima ×2, antialias solo en pantallas de densidad 1, sin sombras en tiempo real (dos luces baratas), giro automático 15 s, etiquetas tapadas calculadas al pararse la cámara o cada 0,5 s.
- Medido en la demo local del restaurante ficticio con una escena de prueba rotulada (comedor esquemático: 212 KB → 35 KB):
  - Móvil, 4G lenta y CPU ×4: LCP 5,09 s con la escena frente a 5,13 s sin ella (y 5,27 / 4,68 s en una primera pareja de medidas en la que el elemento LCP cambió de imagen a vídeo: ruido). La foto de portada llega a la vez (5,06 / 5,08 s). 0 KB de Three.js y de GLB antes de pulsar. El HTML crece ~15 KB sin comprimir.
  - Al pulsar, en local sin compresión (655 KB de JS + 35 KB de GLB): 5,6 s hasta verla con 4G lenta. En producción va comprimido (~165 KB): será bastante menos, **sin medir todavía**.
  - Funciona: abrir, vistas (también antes de cargar: abre en esa vista), arrastrar con ratón, rueda que baja la página, etiquetas traducidas y escondidas tras las paredes, flechas del teclado, encuadre en móvil vertical (se abre el ángulo), 0 fotogramas cuando está quieta o fuera de pantalla, "reducir movimiento" (sin giro y vistas sin animación), sin WebGL (no baja nada), GLB o Three.js que fallan (aviso y reintento; Three.js no se baja dos veces), pérdida del contexto WebGL (vuelve la foto). Consola sin errores.
  - **Sin probar**: arrastre con el dedo en un móvil real y rendimiento con una escena real grande (cerca de 100.000 triángulos con texturas).

### Fase 2C: escenas de Spline (4-12-2026)

- Para qué: una escena ya diseñada en Spline (decorativa o interactiva). Herramienta opcional: no sustituye a `escena` (Three.js), que es autoalojada, más ligera y con vistas y etiquetas.
- Sin instalar nada. El visor oficial (`@splinetool/viewer` 2.0.229, versión fija, compilación solo WebGL) se pide a `cdn.spline.design` al pulsar: 720 KB con brotli (la compilación con WebGPU, 1,1 MB). No se autoaloja: ni el paquete npm ni su README traen licencia, solo "© Spline, Inc.".
- Tres formas de poner la escena (`multimedia.spline`): URL del visor (`prod.spline.design/…/scene.splinecode`, recomendada), Public URL (`my.spline.design/…`, iframe) o el `.splinecode` descargado en `media/` (≤ 3 MB).
- Código: `plantillas/_comun/secciones/spline.html`, `spline.css` y `motor-spline.js` (solo si hay Spline); `multimedia.spline` en el generador, el validador y el check (que no haya visor ni iframe en el HTML, URL solo de Spline, visor con versión fija, peso del `.splinecode`). Límites en `limites.mjs` (`SPLINE`).
- Plan gratuito de Spline (spline.design/pricing, leído el 4-12-2026): 0 $, "Limited Personal Files", exportación web (Public URL, Viewer, Code) **con marca de agua**, sin créditos de IA. Hobby (12 $/mes anual, 15 $ mensual) quita el logo en las escenas 3D; Pro (25/30 $) añade descargar el Code Export, GLTF con texturas, USDZ y vídeo; el ZIP autoalojado es solo Enterprise. Para crear y exportar escenas hace falta una cuenta de Spline (es un editor con registro; las páginas leídas no lo dicen expresamente). Para usar una escena ya exportada no hace falta cuenta. No se ha creado ninguna cuenta ni contratado nada.
- Medido en la demo local del restaurante ficticio con la escena de ejemplo pública de Spline (la de su documentación, 6 KB):
  - Móvil, 4G lenta y CPU ×4: LCP 5,40 y 5,47 s con Spline frente a 5,44 s sin la sección (ruido). 681 KB antes de `load` en los dos casos. 0 peticiones a Spline antes de pulsar.
  - Al pulsar (móvil, 4G lenta): 5,9 s hasta verla. Peticiones a Spline: visor, escena y el icono del logo (`app.spline.design`).
  - El visor de Spline pinta siempre (120 fps en una pantalla de 120 Hz), aunque la escena esté quieta. Con la pausa fuera de pantalla: 0 fotogramas al salir y vuelve al entrar.
  - Funciona: abrir, ordenador y móvil vertical (sin desbordar), logo visible, textos al cambiar de idioma, rueda que no llega a la escena, `touch-action: pan-y`, preconexión al acercar el dedo o el ratón, sin WebGL (aviso, nada descargado), visor que no baja (aviso y reintento con otra URL), escena que no existe (aviso en 0,7 s en vez de quedarse cargando: el visor no da error), iframe con la Public URL de un ejemplo de la documentación de Spline (2,6 s).
  - Consola: un aviso del propio visor al abrir la escena de ejemplo ("updating from 12 to 136"), que convierte un archivo antiguo. Sin errores.
  - **Sin probar**: el arrastre con el dedo en un móvil real, una escena de Spline real y pesada, y el tiempo en producción.
- Limitaciones de Spline: el visor pesa ~4 veces lo de Three.js; depende de servidores de Spline (si cambian o cierran una URL, sale la foto con aviso); en el plan gratuito lleva su logo; resolución a la densidad completa de la pantalla (×3 en muchos móviles), sin forma de limitarla desde fuera; con iframe no se puede parar fuera de pantalla, ni evitar que atrape el scroll, ni saber si falla; animaciones y zoom de la escena se deciden en Spline (en Export: Play Settings y Performance). No respeta "reducir movimiento" (las animaciones son de la escena). El iframe va sin `sandbox` (sin probar si la escena funciona con él). Un `.splinecode` dañado da el aviso a los 45 s, no al momento.

### Fase 2D: modelos 3D con Meshy (4-12-2026, en local)

- Para qué: un modelo 3D de un producto real cuando el cliente no lo tiene, desde sus fotos (o desde texto, solo para objetos decorativos). El resultado va a los visores de 2A (model-viewer) y 2B (Three.js) por el mismo optimizador.
- Sin instalar nada. `scripts/meshy.mjs` (`npm run meshy`) usa la API v2 (`api.meshy.ai/openapi/v2`): `image-to-3d`, `multi-image-to-3d`, `text-to-3d`, `tasks/{id}` y `balance`. Por defecto simula; para gastar hace falta `--ejecutar`, `MESHY_API_KEY` y `--max-creditos`. Guarda la tarea antes de esperar (se puede retomar sin pagar otra), descarga GLB y miniatura, y comprueba cómo queda para web.
- Generador y check: `origen.herramienta "meshy"` exige `ia: true` (aviso de aprobar con el dueño); `origen.licencia "cc-by-4.0"` saca el crédito de Meshy junto al modelo o la escena; el check da error si ve una clave `msy_…` en una página. `.env` y `.env.*` en `.gitignore`.
- API y condiciones (docs.meshy.ai y meshy.ai/pricing, leídos el 4-12-2026):
  - La API solo en planes de pago: Pro (RM 80/mes, 1.000 créditos/mes, 10 tareas a la vez), Premium (RM 160, 3.000), Studio (RM 280, 5.500). El gratuito (100 créditos/mes) no deja crear claves (`402 plan_upgrade_required`). **No hay modo de prueba ni clave de prueba.**
  - Créditos: malla sola 5 (meshy-6-lite) o 20 (meshy-7.1); con textura 2K, 15 o 30. Si la tarea falla, se devuelven. Consultar el saldo es gratis.
  - Formatos: GLB, OBJ (+MTL), FBX, STL, USDZ, 3MF. Texturas PNG; sin Draco ni KTX2 (el optimizador las pasa a WebP y comprime con meshopt). meshy-7.1 saca ~900.000 caras; meshy-6-lite, ~30.000 ya remalladas.
  - Fotos: JPG, PNG o WebP, ≤ 20 MB, como data URI (no hace falta publicarlas). Meshy puede usar entradas y resultados para entrenar salvo en Enterprise.
  - Las tareas y los enlaces se borran a los 3 días (Studio 14 según la tabla de precios; Enterprise, nunca).
  - Propiedad: con plan de pago, del cliente que lo genera; con el gratuito, CC BY 4.0 con cita a Meshy.
- Probado (sin la API real, que exige pagar):
  - 7 tests contra un Meshy de mentira en local: simulación sin red, frenos (sin clave, sin límite, límite bajo, tarea ya hecha), flujo completo (petición, espera, descarga, ficha sin fotos ni clave), errores (tarea fallida, sin créditos, clave mala, descarga que no es GLB), orden real por terminal y crédito CC BY en la página.
  - Optimizador con un GLB tipo "calidad alta" (relieve irregular, 900.000 triángulos, textura PNG 2048 rotulada TEST): 24,2 MB → 583 KB y 95.000 triángulos en 1 s. Se ve en el visor de la demo del restaurante ficticio, con el crédito traducido, sin errores en consola.
  - **Sin probar**: una llamada real a Meshy, un modelo real de Meshy (forma, texturas, tiempo de generación) y si el plan gratuito deja descargar GLB a mano.

## 8. Cosas sin confirmar

- Precios exactos y créditos de Hailuo, Spline, Meshy y Skybox: las fuentes no coinciden. Revisar la web oficial el día que se vaya a pagar.
- Si el plan gratis de Spline permite usar su MCP y cuánto.
- Si Skybox deja descargar en el plan gratis.
- Si el plan gratis de Meshy deja descargar los modelos de las versiones nuevas (en la web; la API no está en el plan gratis).
- Los créditos exactos de Meshy cuando el modelo de textura no es el "por defecto" (la tabla y la referencia de la API no coinciden): el script usa la estimación y apunta lo que Meshy cobra de verdad (`consumed_credits`).
- Licencia de uso del Spline viewer: comprobado que no figura en npm ni en su README (solo "© Spline, Inc."). Por eso se carga desde su CDN y no se copia al repo.
- Si el plan gratuito de Spline deja descargar el `.splinecode` (la tabla de precios pone "Download Code Export" en Pro).

## Fuentes

- MiniMax MCP oficial: https://github.com/MiniMax-AI/MiniMax-MCP-JS · https://pypi.org/project/minimax-mcp/
- Términos de pago de Hailuo: https://hailuoai.video/doc/payment-policy.html
- Precios Hailuo (terceros): https://magichour.ai/blog/hailuo-23-pricing · https://wavespeed.ai/blog/cost-and-billing/hailuo-ai-pricing-2026/
- Spline MCP oficial: https://docs.spline.design/generate/spline-mcp-server · precios: https://www.spline.design/pricing
- Spline, exportar: https://docs.spline.design/exporting-your-scene/web/exporting-as-spline-viewer.md · https://docs.spline.design/exporting-your-scene/web/exporting-as-public-ur-ls.md · https://docs.spline.design/exporting-your-scene/web/exporting-as-code.md · https://docs.spline.design/exporting-your-scene/web/exporting-as-self-hosted-project.md · https://docs.spline.design/exporting-your-scene/how-to-optimize-your-scene.md
- Visor y runtime de Spline: https://unpkg.com/@splinetool/viewer/README.md · https://unpkg.com/@splinetool/runtime/README.md
- MCP de Spline de terceros (archivado, no usar): https://github.com/aydinfer/spline-mcp-server
- Skybox AI planes: https://skybox.blockadelabs.com/plans · https://skybox.blockadelabs.com/membership
- Meshy precios y API: https://docs.meshy.ai/api/pricing · https://help.meshy.ai/en/articles/12062933-meshy-pricing-plans-free-pro-studio-enterprise
- Meshy API v2: https://docs.meshy.ai/api/v2/quick-start.md · https://docs.meshy.ai/api/v2/image-to-3d.md · https://docs.meshy.ai/api/v2/multi-image-to-3d.md · https://docs.meshy.ai/api/v2/text-to-3d.md · https://docs.meshy.ai/api/v2/tasks.md · https://docs.meshy.ai/api/v2/balance.md · https://docs.meshy.ai/api/v2/errors.md · https://docs.meshy.ai/api/v2/asset-retention.md · https://docs.meshy.ai/api/developer-platform · términos: https://www.meshy.ai/terms-of-use
- Pannellum: https://npmjs.com/package/pannellum
- model-viewer y rendimiento: https://modelviewer.dev/examples/lighthouse2.html
