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
| `escena.poster` | Obligatorio: foto o captura real de la escena en `fotos/`, mejor horizontal. Se ve hasta que se pulsa y si el 3D no puede abrirse |
| `escena.titulo`, `subtitulo` | Opcionales, por idioma. Por defecto "Explóralo en 3D" y "Arrastra de lado para girarla, pellizca para acercarte o elige una vista." |
| `escena.vistas[]` | Opcional (máx. 6): botones que llevan la cámara a un sitio. `nombre` por idioma, `camara` [x, y, z] (dónde está) y `objetivo` [x, y, z] (a dónde mira). La primera es la de entrada. Sin vistas, la cámara encuadra la escena entera |
| `escena.puntos[]` | Opcional (máx. 8): etiquetas sobre la escena. `posicion` [x, y, z] y `texto` por idioma. Se esconden si quedan detrás de una pared |
| `spline` | Escena hecha en Spline (opcional; una por propuesta). Para una escena decorativa o interactiva ya diseñada en Spline. Sale después de la escena 3D (o de la galería), fuera del menú, con "Explorar en 3D". Para un espacio propio con vistas y etiquetas es mejor `escena` (Three.js, autoalojado y más ligero) |
| `spline.url` | La URL que da Spline al exportar. **Recomendada**: Export → Viewer o Code → `https://prod.spline.design/<id>/scene.splinecode` (visor oficial). También vale la Public URL `https://my.spline.design/<nombre>/` (iframe), pero controla menos: en el móvil puede atrapar el scroll y no se sabe si la escena falla |
| `spline.archivo` | En lugar de `url`: el `.splinecode` descargado (Export → Code → icono de descarga; el plan gratuito puede no dejarlo) en `media/`. Se copia tal cual, ≤ 3 MB |
| `spline.poster` | Obligatorio: captura real de la escena en `fotos/`. Se ve hasta que se pulsa y si Spline no carga |
| `spline.titulo`, `subtitulo` | Opcionales, por idioma. Por defecto "Explóralo en 3D" y "Arrastra para explorarla. Se abre al pulsar, así la página sigue siendo rápida." |
| `origen` | Obligatorio en vídeo, panorámicas, modelos, escena y Spline: `herramienta` (cliente, insta360, hailuo, spline…), `ia` (true si está generado o retocado con IA) y `marca_agua`, que tiene que ser `false` (en Spline puede ser `true`: ver abajo) |

Reglas que el generador comprueba:
- Nada con marca de agua. Excepción: Spline con el logo "Built with Spline" del plan gratuito (`marca_agua: true`), que se acepta con aviso para las demos. Para la web definitiva hace falta el plan Hobby de Spline (lo quita) o quitar la escena.
- El recorrido 360° no puede ser generado con IA (`ia: true` da error): tiene que enseñar el local de verdad.
- Un modelo 3D o una escena con `ia: true` (p. ej. hecho con Meshy desde fotos del producto) se acepta con aviso: el dueño tiene que aprobarlo antes de enseñarlo.
- Un modelo no puede tener `id: "escena"` (es el nombre del archivo de la escena).
- Las coordenadas de vistas y puntos se sacan del programa 3D (Blender: posición del objeto, con Y arriba al exportar a glTF) o probando en el navegador.
- Para el vídeo hace falta ffmpeg, que se instala con `npm install` (paquete `ffmpeg-static`). Si falta, el generador lo dice.

Cómo se comporta en la web:
- El vídeo se descarga después de cargar la página. Hasta entonces se ve la foto de portada, que es también el póster del vídeo (misma URL, una sola descarga): así Google mide el LCP con la foto y no con el vídeo. No se descarga con "reducir movimiento", ahorro de datos o conexión 2G/3G: se queda la foto. Se para al salir de pantalla y tiene botón de pausa.
- El visor 360° (Pannellum, en `public/vendor/pannellum-2.5.7/`) y las panorámicas solo se descargan al pulsar "Ver en 360°".
- El visor 3D (model-viewer 4.4.0 y el decodificador de meshopt, en `public/vendor/`) y el GLB solo se descargan al pulsar "Ver en 3D" (~300 KB comprimido + el modelo). Gira solo, salvo con "reducir movimiento". La rueda del ratón no hace zoom, para no atrapar el scroll. Sin WebGL o si el modelo falla, se queda la foto con un aviso.
- La escena 3D (Three.js 0.187, empaquetado con lo justo en `public/vendor/three-0.187.0/escena.min.js`, ~165 KB comprimido) y su GLB solo se descargan al pulsar "Explorar en 3D" o una vista. Gira sola 15 s (no con "reducir movimiento") y luego solo se pinta cuando alguien la mueve; fuera de pantalla no pinta. En el móvil, arrastrar en vertical sigue bajando por la página y en horizontal gira; se acerca con dos dedos. La rueda del ratón no hace zoom. Con el teclado: las flechas izquierda y derecha la giran. Sin WebGL, si falla la descarga o si el móvil pierde el contexto gráfico, vuelve la foto con un aviso y se puede reintentar.
- La escena de Spline (visor oficial 2.0.229, solo WebGL, ~720 KB comprimido, desde `cdn.spline.design`; no se autoaloja porque no tiene licencia que lo permita) y la escena solo se descargan al pulsar "Explorar en 3D". Al acercar el dedo o el ratón se abre ya la conexión con Spline. Antes de montar el visor se comprueba que la escena existe (si no, aviso en menos de 1 s). Fuera de pantalla se para (el visor de Spline pinta siempre mientras se ve). En el móvil, arrastrar en vertical sigue bajando por la página; la rueda del ratón no la mueve. Sin WebGL, con menos de 1 GB de memoria, si el visor no baja o si no termina en 45 s, vuelve la foto con un aviso y se puede reintentar. Lo que haga la escena (animaciones, zoom, eventos) se decide en Spline, no aquí: con "reducir movimiento" la escena sigue animándose si así se hizo en Spline (mejor escenas sin animación automática). Un `.splinecode` dañado no se detecta hasta abrirlo (aviso a los 45 s): abre siempre la demo y prueba la escena antes de enseñarla.
- Para actualizar el visor de Spline: cambia la versión en `SPLINE_VIEWER` (`scripts/demo.mjs`), regenera la demo y prueba abrirla, la pausa fuera de pantalla y los fallos (usa `stop()`/`play()` internos del visor; si dejan de existir, la escena sigue funcionando pero sin pausa).
- Para actualizar Three.js: `npm i -D --save-exact three@<versión>`, `npm run vendor:three` (crea `public/vendor/three-<versión>/`), cambia `THREE_ESCENA` en `scripts/demo.mjs` y mide de nuevo. Una versión ya publicada no se sobrescribe.
