# Negocios: datos de cada propuesta

Cada negocio tiene una carpeta `negocios/<slug>/` con:

- `datos.json`: todo lo que sale en la propuesta.
- `fotos/`: las fotos originales (jpg, png o webp, de cualquier tamaño).

Para generar o regenerar la propuesta:

```
npm run demo <slug>
```

Esto crea `public/propuestas/<slug>/`, con `index.html`, `img/*.webp`, `og.jpg`, `qr.svg` y `qr.html`. No se edita nada a mano en esa carpeta: si hay un cambio, se cambia `datos.json` y se vuelve a generar.

Ejemplo completo: `test/fixtures/negocios/prueba-cafe-ejemplo/datos.json` (negocio ficticio).

## Reglas
- **Slug:** `zona-nombre-negocio`, en minúsculas y con guiones (ej. `cenang-warung-pak-ali`).
- **Textos traducibles:** un objeto con un texto por idioma, por ejemplo `{ "en": "…", "ms": "…", "zh": "…" }`. Tiene que llevar **todos** los idiomas de `idiomas`; si falta uno, el generador para y dice dónde. Los nombres propios pueden ir como texto simple, por ejemplo `"Kopi O"`.
- **No se inventa nada.** Si un dato no se conoce:
  - si es opcional, se pone `null` o se quita, y la sección desaparece;
  - si se usa un texto provisional, se añade `"placeholder": true` en ese objeto y saldrá en el informe de revisión.
- `notas_internas` nunca se publica.

## Campos

| Campo | Obligatorio | Qué es |
|---|---|---|
| `nicho` | sí | `cafe`, `restaurant`, `hotel`, `shop` o `tours` |
| `nombre`, `zona` | sí | Texto simple |
| `idiomas` | sí | El primero es el principal. `en` y `ms` son obligatorios. Se puede añadir `zh` y `es` |
| `colores` | sí | `fondo`, `fondo2`, `texto`, `acento`, `acento2` en `#rrggbb`. El texto tiene que leerse bien sobre los dos fondos (contraste ≥ 4,5) |
| `fuentes` | no | `{ "titulos": "…", "texto": "…" }` de Google Fonts. Si no se pone, se usan las del nicho |
| `logo` | no | Foto del logo o `null` |
| `textos.eslogan`, `titulo`, `intro`, `meta_descripcion` | sí | `titulo` admite `<em>…</em>`. `meta_descripcion` sale en la vista previa de WhatsApp |
| `textos.sobre_titulo`, `sobre_texto` | no | Sección "sobre el negocio" |
| `textos.mensaje_whatsapp` | sí, si hay WhatsApp | Mensaje que se escribe solo al pulsar WhatsApp |
| `destacados` | no | `[{ "icono": "clock", "texto": {…} }]`. Iconos: clock, pin, call, coffee, sun, leaf, check, users, bed, pool, wifi, car, spa, bike, map, shield, bag, globe |
| `puntos` | no | Lista de textos debajo de "sobre el negocio" |
| `valoracion` | no | `{ "nota": 4.5, "resenas": 27 }`, solo si sale en Google |
| `oferta.titulo` | sí | Título de la carta, las habitaciones, los productos o las excursiones |
| `oferta.subtitulo`, `oferta.nota` | no | La nota sale debajo, por ejemplo "precios a confirmar con el negocio" |
| `oferta.categorias[]` | sí | `{ "nombre": {…}, "items": [...] }`. Con más de una categoría salen pestañas |
| `items[]` | sí | `nombre` (obligatorio), `descripcion`, `precio` (solo el número en RM, ej. `"18"` o `"18–25"`, o `null`), `foto`, `etiquetas` (pop, rev, veg, vegan, spicy, chef, new, halal), `detalles` (lista corta, ej. duración o capacidad) y `desde: true` para "desde RM …" |
| `fotos.portada` | sí | Foto principal. También es la de la vista previa en WhatsApp |
| `fotos.sobre` | no | Exactamente 3 fotos, o `null` |
| `fotos.galeria`, `fotos.reserva` | no | Lista de fotos / una foto |
| `horario` | no | `[{ "dias": {…}, "horas": "9:00 – 15:00" }]`. Para un día cerrado, `horas` va por idioma: `{ "en": "Closed", … }` |
| `contacto.direccion`, `contacto.mapa` | sí | `mapa` es lo que se busca en Google Maps (nombre + dirección) |
| `contacto.telefono`, `whatsapp`, `email` | al menos uno | WhatsApp solo con dígitos y prefijo de país (`60123456789`), y solo si se ha comprobado que ese número tiene WhatsApp |
| `contacto.instagram`, `facebook`, `tiktok` | no | URL completa `https://…` |
| `reserva` | no | `true` añade un formulario que manda la petición por WhatsApp. Necesita WhatsApp |
| `notas_internas` | no | Fuentes de los datos y observaciones. No se publica |
| `multimedia` | no | Portada con movimiento o vídeo, recorrido 360°, modelos 3D y escena 3D. Ver abajo |
| `perfil` | no | Datos para que `npm run recursos` elija la multimedia (sector, público, estilo, presupuesto…). No se publica ni lo usa el generador. Ver "Selección automática de recursos" |

Una foto puede ser el nombre de un archivo de `fotos/`, una URL `https://` (el generador la descarga) o `{ "archivo": "…", "alt": {…} }` si quieres un texto alternativo propio.

## Multimedia (opcional)

Los archivos van en `negocios/<slug>/media/`. El generador los comprime; nada se sube tal cual. Cuándo usar cada cosa: `docs/RECURSOS_VISUALES.md`.

```json
"multimedia": {
  "portada": { "tipo": "movimiento" },
  "recorrido": { "escenas": [
    { "id": "piscina", "archivo": "piscina-360.jpg", "titulo": { "en": "Pool", "ms": "Kolam" }, "yaw": 0,
      "origen": { "herramienta": "insta360", "ia": false, "marca_agua": false },
      "puntos": [ { "yaw": 40, "pitch": -5, "ir_a": "habitacion", "texto": { "en": "Room", "ms": "Bilik" } } ] }
  ] },
  "modelos": [
    { "id": "bolso-batik", "archivo": "bolso.glb", "poster": "bolso.jpg", "ar": true,
      "nombre": { "en": "Batik bag", "ms": "Beg batik" },
      "origen": { "herramienta": "cliente", "ia": false, "marca_agua": false } }
  ],
  "escena": {
    "archivo": "villa.glb", "poster": "villa-3d.jpg",
    "vistas": [ { "nombre": { "en": "Pool", "ms": "Kolam" }, "camara": [8, 5, 8], "objetivo": [0, 0, 0] } ],
    "puntos": [ { "posicion": [2, 1.5, -1], "texto": { "en": "Master bedroom", "ms": "Bilik utama" } } ],
    "origen": { "herramienta": "cliente", "ia": false, "marca_agua": false }
  },
  "spline": {
    "url": "https://prod.spline.design/<id>/scene.splinecode", "poster": "terraza-spline.jpg",
    "origen": { "herramienta": "spline", "ia": false, "marca_agua": true }
  }
}
```

| Campo | Qué es |
|---|---|
| `portada.tipo` | `"movimiento"`: la foto de portada se acerca despacio (solo CSS, no descarga nada). `"video"`: vídeo de portada |
| `portada.archivo` | Solo con `"video"`: MP4, MOV, M4V o WebM de `media/`. Sale sin sonido, recortado a 12 s, en MP4 de 1280 px (≤ 2,5 MB, ordenador) y otro para móvil (≤ 1,2 MB, 720 px de ancho como máximo) recortado por el centro al formato de la portada en el móvil: vertical 9:16 en las portadas a pantalla completa (restaurant, hotel, tours) y 4:3,4 en las demás. Deja lo importante en el centro del encuadre. La foto de portada se sigue viendo primero |
| `recorrido.escenas[]` | Fotos 360° **reales** del local: imagen equirectangular (el doble de ancho que de alto, mínimo 2048 px). Sale en JPEG de 4096 px como máximo (≤ 1,5 MB) |
| `recorrido.subtitulo` | Opcional, por idioma. Cambia el texto bajo el título (por defecto "Arrastra para mirar alrededor. Fotos 360° reales del lugar."). Solo para demos internas o un texto mejor, nunca para decir algo que no es verdad |
| `escenas[].id`, `titulo` | Identificador (`piscina`) y nombre por idioma. Con más de una escena salen botones para cambiar |
| `escenas[].yaw` | Hacia dónde mira al abrir, de -180 a 180. Por defecto 0 (el centro de la foto) |
| `escenas[].puntos[]` | Puntos para pasar a otra escena: `yaw` (-180 a 180), `pitch` (-90 a 90), `ir_a` (id de otra escena) y `texto` |
| `modelos[]` | Modelos 3D de la pieza estrella (como mucho 3): un producto, mueble o artesanía real. No para platos ni para todo el catálogo. Sale la sección "Míralo de cerca" justo después de la oferta, fuera del menú |
| `modelos[].archivo` | GLB de `media/` (glTF binario, con texturas PNG o JPEG; vale con Draco). El generador lo limpia, lo baja a ≤ 100.000 triángulos si hace falta, pasa las texturas a WebP de 2048 px (1024 o 512 si no cabe) y lo comprime con meshopt: tiene que quedar en ≤ 2 MB o da error. No admite texturas KTX2 |
| `modelos[].poster` | Obligatorio: foto real de la pieza en `fotos/`. Se ve hasta que se pulsa "Ver en 3D" y si el 3D no puede abrirse |
| `modelos[].nombre`, `descripcion` | Nombre (obligatorio) y descripción corta (opcional), por idioma. El nombre es también el texto alternativo del visor |
| `modelos[].ar` | Opcional (`true`/`false`): botón "Verlo en tu espacio" en móviles con realidad aumentada (iPhone con Quick Look y Android con WebXR; donde no hay, el botón no sale). Pruébalo en un móvil real antes de enseñarlo |
| `escena` | Escena 3D con Three.js: un espacio o conjunto que el visitante recorre girando la cámara (villa, local, barco, maqueta de una obra). Una por propuesta. Sale "Explóralo en 3D" después del recorrido 360° (o de la galería), fuera del menú |
| `escena.archivo` | GLB de `media/`. Pasa por el mismo optimizador que los modelos (≤ 100.000 triángulos, texturas WebP, meshopt, ≤ 2 MB). Unidades del modelo en metros, con el suelo en y = 0 |
| `escena.poster` | Obligatorio: foto o captura real de la escena en `fotos/`. Mejor una captura 16:9 de la vista de entrada, con el mismo fondo: en el móvil se ve entera (caja 4:3) y así al abrir la escena nada cambia de tamaño. Se ve hasta que se pulsa y si el 3D no puede abrirse |
| `escena.titulo`, `subtitulo` | Opcionales, por idioma. Por defecto "Explóralo en 3D" y "Arrastra de lado para girarla, pellizca para acercarte o elige una vista." |
| `escena.vistas[]` | Opcional (máx. 6): botones que llevan la cámara a un sitio. `nombre` por idioma, `camara` [x, y, z] (dónde está) y `objetivo` [x, y, z] (a dónde mira). La primera es la de entrada. Sin vistas, la cámara encuadra la escena entera |
| `escena.puntos[]` | Opcional (máx. 8): etiquetas sobre la escena. `posicion` [x, y, z] y `texto` por idioma. Se esconden si quedan detrás de una pared |
| `spline` | Escena hecha en Spline (opcional; una por propuesta). Para una escena decorativa o interactiva ya diseñada en Spline. Sale después de la escena 3D (o de la galería), fuera del menú, con "Explorar en 3D". Para un espacio propio con vistas y etiquetas es mejor `escena` (Three.js, autoalojado y más ligero) |
| `spline.url` | La URL que da Spline al exportar. **Recomendada**: Export → Viewer o Code → `https://prod.spline.design/<id>/scene.splinecode` (visor oficial). También vale la Public URL `https://my.spline.design/<nombre>/` (iframe), pero controla menos: en el móvil puede atrapar el scroll y no se sabe si la escena falla |
| `spline.archivo` | En lugar de `url`: el `.splinecode` descargado (Export → Code → icono de descarga; el plan gratuito puede no dejarlo) en `media/`. Se copia tal cual, ≤ 3 MB |
| `spline.poster` | Obligatorio: captura real de la escena en `fotos/`. Se ve hasta que se pulsa y si Spline no carga |
| `spline.titulo`, `subtitulo` | Opcionales, por idioma. Por defecto "Explóralo en 3D" y "Arrastra para explorarla. Se abre al pulsar, así la página sigue siendo rápida." |
| `origen` | Obligatorio en vídeo, panorámicas, modelos, escena y Spline: `herramienta` (cliente, insta360, hailuo, spline, meshy…), `ia` (true si está generado o retocado con IA) y `marca_agua`, que tiene que ser `false` (en Spline puede ser `true`: ver abajo) |
| `origen.licencia` | Solo en modelos y escena, opcional: `"propia"` o `"cc-by-4.0"`. `cc-by-4.0` es para modelos del plan gratuito de Meshy: la página pone sola "Modelo 3D generado con Meshy AI (CC BY 4.0)" junto al modelo |

Reglas que el generador comprueba:
- Nada con marca de agua. Excepción: Spline con el logo "Built with Spline" del plan gratuito (`marca_agua: true`), que se acepta con aviso para las demos. Para la web definitiva hace falta el plan Hobby de Spline (lo quita) o quitar la escena.
- El recorrido 360° no puede ser generado con IA (`ia: true` da error): tiene que enseñar el local de verdad.
- Un modelo 3D o una escena con `ia: true` (p. ej. hecho con Meshy desde fotos del producto) se acepta con aviso: el dueño tiene que aprobarlo antes de enseñarlo.
- Un modelo no puede tener `id: "escena"` (es el nombre del archivo de la escena).
- Un modelo de Meshy (`herramienta: "meshy"`) tiene que llevar `ia: true`.
- Las coordenadas de vistas y puntos se sacan del programa 3D (Blender: posición del objeto, con Y arriba al exportar a glTF) o probando en el navegador.
- Para el vídeo hace falta ffmpeg, que se instala con `npm install` (paquete `ffmpeg-static`). Si falta, el generador lo dice.

Cómo se comporta en la web:
- El vídeo se descarga después de cargar la página. Hasta entonces se ve la foto de portada, que es también el póster del vídeo (misma URL, una sola descarga): así Google mide el LCP con la foto y no con el vídeo. No se descarga con "reducir movimiento", ahorro de datos o conexión 2G/3G: se queda la foto. Se para al salir de pantalla y tiene botón de pausa.
- El visor 360° (Pannellum, en `public/vendor/pannellum-2.5.7/`) y las panorámicas solo se descargan al pulsar "Ver en 360°".
- El visor 3D (model-viewer 4.4.0 y el decodificador de meshopt, en `public/vendor/`) y el GLB solo se descargan al pulsar "Ver en 3D" (~300 KB comprimido + el modelo). Gira solo, salvo con "reducir movimiento". Se amplía pellizcando (móvil y trackpad), con Ctrl + rueda o con RePág/AvPág, hasta ~1,8× (para no ver los píxeles de la textura); la rueda sola sigue bajando por la página. Con el ratón encima del visor, Ctrl + rueda acerca el modelo y no la página. En un Mac con la ampliación de pantalla de Accesibilidad activada, Ctrl + rueda amplía la pantalla: ahí se usa el pellizco. Sin WebGL o si el modelo falla, se queda la foto con un aviso.
- La escena 3D (Three.js 0.187, empaquetado con lo justo en `public/vendor/three-0.187.0/escena.min.js`, ~165 KB comprimido) y su GLB solo se descargan al pulsar "Explorar en 3D" o una vista. Gira sola 15 s (no con "reducir movimiento") y luego solo se pinta cuando alguien la mueve; fuera de pantalla no pinta. En el móvil, arrastrar en vertical sigue bajando por la página y en horizontal gira; se acerca con dos dedos. En el ordenador, pellizco del trackpad o Ctrl + rueda; la rueda sola sigue bajando por la página. Con el teclado: las flechas izquierda y derecha la giran. Sin WebGL, si falla la descarga o si el móvil pierde el contexto gráfico, vuelve la foto con un aviso y se puede reintentar.
- La escena de Spline (visor oficial 2.0.229, solo WebGL, ~720 KB comprimido, desde `cdn.spline.design`; no se autoaloja porque no tiene licencia que lo permita) y la escena solo se descargan al pulsar "Explorar en 3D". Al acercar el dedo o el ratón se abre ya la conexión con Spline. Antes de montar el visor se comprueba que la escena existe (si no, aviso en menos de 1 s). Fuera de pantalla se para (el visor de Spline pinta siempre mientras se ve). En el móvil, arrastrar en vertical sigue bajando por la página; la rueda del ratón no la mueve. Sin WebGL, con menos de 1 GB de memoria, si el visor no baja o si no termina en 45 s, vuelve la foto con un aviso y se puede reintentar. Lo que haga la escena (animaciones, zoom, eventos) se decide en Spline, no aquí: con "reducir movimiento" la escena sigue animándose si así se hizo en Spline (mejor escenas sin animación automática). Un `.splinecode` dañado no se detecta hasta abrirlo (aviso a los 45 s): abre siempre la demo y prueba la escena antes de enseñarla.
- Para actualizar el visor de Spline: cambia la versión en `SPLINE_VIEWER` (`scripts/demo.mjs`), regenera la demo y prueba abrirla, la pausa fuera de pantalla y los fallos (usa `stop()`/`play()` internos del visor; si dejan de existir, la escena sigue funcionando pero sin pausa).
- Para actualizar Three.js: `npm i -D --save-exact three@<versión>`, `npm run vendor:three` (crea `public/vendor/three-<versión>/`), cambia `THREE_ESCENA` en `scripts/demo.mjs` y mide de nuevo. Una versión ya publicada no se sobrescribe.

## Modelos 3D con Meshy (IA)

Meshy genera un modelo 3D a partir de fotos de un producto o de un texto. El GLB que sale se usa como cualquier otro: en `multimedia.modelos[]` (visor con AR) o en `multimedia.escena` (Three.js). El generador lo optimiza (≤ 100.000 triángulos, texturas WebP, ≤ 2 MB).

Cuándo sí y cuándo no:
- **Desde fotos** del producto real del negocio (1 de frente, mejor 2-4 desde varios lados, fondo limpio): sí, si el dueño aprueba el resultado.
- **Desde texto**: solo objetos decorativos o genéricos. Nunca para enseñar "el producto del negocio": sería inventarlo.
- Para un modelo que ya existe (del cliente o comprado), no hace falta Meshy: el GLB va directo a `media/`.

Órdenes (`scripts/meshy.mjs`). **Por defecto solo simulan**: enseñan la petición y los créditos, sin llamar a Meshy.

```bash
npm run meshy -- imagen <slug> <id> --fotos bolso.jpg,bolso-lado.jpg   # 1 foto: image-to-3d; 2-4: multi-image-to-3d
npm run meshy -- texto <slug> <id> --prompt "woven rattan lamp"         # mejor en inglés, máx. 800 caracteres
npm run meshy -- imagen <slug> <id> --fotos bolso.jpg --ejecutar --max-creditos 15   # genera de verdad
npm run meshy -- estado <slug> <id>                                    # retoma una tarea que se cortó
npm run meshy -- saldo                                                 # créditos que quedan (gratis)
```

- `--calidad rapida` (por defecto): `meshy-6-lite`, ~30.000 caras, 15 créditos con textura. `--calidad alta`: el modelo más nuevo (`latest`), cientos de miles de caras, 30 créditos. `--sin-textura`: 5 o 20.
- Con `--ejecutar` no se envía nada si falta la clave, si falta `--max-creditos` o si la estimación lo supera. Si ya hay una tarea para ese id, no crea otra (para repetir y pagar de nuevo: `--nuevo`).
- Lo que deja: `media/<id>.glb` (el original de Meshy), `fotos/<id>-meshy.png` (miniatura) y `media/<id>.meshy.json` (tarea, petición sin las fotos, créditos cobrados). Dice cómo quedará para web y enseña el trozo de `datos.json`. La ficha no se publica.
- Las fotos se envían a Meshy, que puede usarlas para entrenar su IA (salvo plan Enterprise). Nada de fotos con personas.
- Meshy borra las tareas y los enlaces de descarga **3 días** después de terminar: descarga en ese plazo (`estado`).
- Revisa siempre el modelo (forma, colores, partes inventadas) y que el dueño lo apruebe antes de enseñarlo. El generador lo recuerda con un aviso.

Qué hace falta (comprobado en docs.meshy.ai y meshy.ai/pricing, 4-12-2026):
- La **API solo funciona con un plan de pago** (Pro o superior; Pro ~RM 80/mes con 1.000 créditos). El plan gratuito no deja crear claves y la API responde `plan_upgrade_required`. No hay modo de prueba gratuito.
- Créditos por modelo: 15 (rápida, con textura) a 30 (alta). Si la tarea falla, Meshy los devuelve.
- Con plan de pago, el modelo es de quien lo genera (uso comercial). Con el gratuito es CC BY 4.0: hay que citar a Meshy.
- **Sin API (gratis)**: generar a mano en meshy.ai con el plan gratuito (100 créditos/mes), descargar el GLB, ponerlo en `media/` con `"origen": { "herramienta": "meshy", "ia": true, "marca_agua": false, "licencia": "cc-by-4.0" }`. Sin comprobar todavía si el plan gratuito deja descargar con los modelos nuevos.

Cómo configurar la clave de forma segura (solo cuando haya plan de pago):
1. En meshy.ai → API → crear una clave (empieza por `msy_`). Si lo permite, ponle un límite de créditos.
2. Guárdala en el Llavero del Mac (no queda en el historial):
   `security add-generic-password -a "$USER" -s meshy-api -w` (pide la clave).
   En cada terminal donde se use: `export MESHY_API_KEY="$(security find-generic-password -s meshy-api -w)"`.
   Otra opción: un archivo `webspromakers/.env.local` con `MESHY_API_KEY=msy_…` y `chmod 600 .env.local` (git lo ignora; el script lo lee solo).
3. Comprueba que funciona sin gastar: `npm run meshy -- saldo`.
- Nunca en el código, en `datos.json`, en un commit ni pegada en el chat. `npm run check` da error si ve una clave `msy_…` en una página. Si se filtra: revocarla en meshy.ai y crear otra.

Otros formatos: Meshy puede dar GLB directamente (es lo que pide el script). Un modelo en OBJ, FBX o USDZ (de Meshy o de otro sitio) se pasa a GLB con Blender (gratis: File → Export → glTF Binary) o con la API de Meshy (Remesh, de pago).

## Selección automática de recursos (npm run recursos)

Decide qué multimedia conviene a un negocio, por qué, de dónde sale cada recurso y qué falta. Solo lee `negocios/<slug>/` y escribe un informe: no cambia `datos.json`, no descarga nada y no gasta créditos.

```bash
npm run recursos -- <slug>                    # informe en la terminal
npm run recursos -- <slug> --nivel premium    # forzar el nivel (una propuesta en frío no pasa de avanzado)
npm run recursos -- <slug> --perfil p.json    # perfil desde un archivo (manda sobre el de datos.json)
npm run recursos -- <slug> --json             # el plan completo en JSON
```

Cómo decide:
1. **Perfil** del negocio, deducido de `datos.json` y corregible con `perfil`: sector (por el nicho y por palabras del nombre y los textos), si es tienda online, público (turistas si la página va en chino o la zona es turística; sin pistas, desconocido), gama (precio medio de la oferta), estilo (fuentes con serifa o fondo oscuro → elegante, salvo en gama económica; clínicas, inmobiliarias y servicios → sobrio) y presupuesto.
2. **Inventario** del material real: fotos horizontales de ≥ 1600 px, fotos 360° (2:1, ≥ 2048 px), vídeos, GLB y escenas de Spline de `fotos/` y `media/`, y lo que ya hay en `multimedia`. Detecta fotos de banco (Unsplash, Pexels… en las URL o en `notas_internas`), fotos de terceros (Google Maps, Wanderlog, Tripadvisor… en las URL, o "pedir permiso" sobre fotos en `notas_internas`) y material de prueba.
3. **Herramientas** que hay de verdad: FFmpeg, visores en `public/vendor/` y si hay clave de Meshy (solo si existe, nunca su valor).
4. **Valor** de cada recurso (0-5) según el sector, con ajustes por público, estilo, gama y venta online. Por debajo de 4 (3 en el movimiento CSS) no aporta y se descarta.
5. **Nivel**: el techo lo pone el presupuesto y el nivel final es el de lo que de verdad aporta (una clínica con presupuesto se queda en básico si nada más ayuda).

| Nivel | Recursos pesados | Peso diferido máximo | Para |
|---|---|---|---|
| básico | 0: fotos + movimiento CSS (0 KB) | 0 KB | presupuesto 0 o negocios donde nada más aporta |
| avanzado | 1 (vídeo, 360° o visor 3D) | ~3 MB | propuestas en frío con material propio, presupuesto bajo |
| premium | hasta 3, y escena 3D o Spline | ~7 MB | presupuesto medio o alto, con el cliente ya dentro |

Cada recurso sale con su decisión: **incluir** (aporta y el material está o se hace aquí gratis), **cuando haya material** (aporta, pero faltan archivos, un servicio o trabajo a mano), **otro nivel** (aporta, pero no cabe en el nivel) o **descartar** (no aporta). Para cada uno dice de dónde sale: material listo, se hace aquí gratis (movimiento CSS, vídeo desde 3-4 fotos reales con FFmpeg), de pago (Meshy, solo si `autorizado_pago` y hay clave), trabajo a mano (Spline, Meshy web gratis) o falta material (qué pedir y en qué formato).

Reglas que no se saltan:
- Nunca da por bueno un 360° hecho con IA ni material de prueba como si fuera el local.
- Con fotos de banco no propone un vídeo desde fotos: parecería el local sin serlo. Con fotos de terceros, el vídeo queda pendiente de permiso del negocio.
- No combina visor 3D y escena 3D (cada uno carga su Three.js); si los ponéis los dos en `multimedia`, los respeta y avisa.
- Nada de pago sin `autorizado_pago: true`, presupuesto medio o alto y que no sea una propuesta en frío. Sin presupuesto indicado, se supone ninguno y propuesta en frío.
- Avisa si `multimedia` ya tiene algo que no aporta a ese negocio (por ejemplo un plato en 3D).
- El bloque que propone para `datos.json` pone `RELLENAR` en lo que no se puede saber (origen, títulos, póster): el generador no lo acepta hasta completarlo.

`perfil` (todo opcional):

```json
"perfil": {
  "sector": "restaurante",
  "tipo": "marisquería",
  "online": false,
  "publico": { "turistas": true, "chino": true, "datos_limitados": false },
  "estilo": "elegante",
  "gama": "media",
  "presupuesto": "ninguno",
  "en_frio": true,
  "autorizado_pago": false
}
```

| Campo | Valores |
|---|---|
| `sector` | restaurante, cafe, hotel, inmobiliaria, clinica, tienda, tours, belleza, gimnasio, servicios, eventos, otro |
| `estilo` | elegante, moderno, casual, sobrio |
| `gama` | economica, media, alta |
| `presupuesto` | ninguno, bajo, medio, alto |
| `en_frio` | `true` si el negocio aún no ha pedido nada (por defecto) |
| `autorizado_pago` | `true` solo si el cliente ha aprobado pagar un servicio (por defecto `false`) |
| `publico.datos_limitados` | `true` si el público suele ir con roaming o conexión mala: baja el valor del vídeo y del 3D |

Las reglas (valores por sector, ajustes y niveles) están en `scripts/recursos/reglas.mjs`. Si se cambian, hay que cambiar también la matriz de `docs/RECURSOS_VISUALES.md` y la Skill.
