# Auditoría del sistema multimedia (fases 1 a 2E)

Fecha: 5-12-2026. Sin commit. No se ha publicado nada, no se ha tocado ninguna propuesta real, no se ha contactado con ningún negocio y no se ha gastado nada.

Cómo leer las pruebas:
- **Probado en navegador**: lo he hecho yo en Chrome (chrome-devtools) sobre la demo local del restaurante ficticio, servida en `localhost` sin compresión.
- **Solo tests automáticos**: lo cubre `npm test` (53 tests), pero no lo he visto funcionar en un navegador en esta auditoría.
- **Sin probar**: ni una cosa ni la otra.

## 1. Resumen

- Las seis fases funcionan y están bien conectadas: un solo validador, un solo optimizador de GLB, límites compartidos (`limites.mjs`) y extensiones compartidas (`validar.mjs`) entre el generador, el check y el selector.
- Las propuestas antiguas siguen igual: ninguna se ha modificado.
- Nada pesado se descarga antes de que cargue la página, ni en móvil ni en escritorio.
- He encontrado **8 cosas que mejorar** (sección 3). Ninguna rompe una propuesta. Las dos más importantes:
  - el 360° sin WebGL descarga 572 KB para nada y muestra un error en inglés;
  - el selector necesita tres ajustes que solo salen con negocios reales: fotos de Google Maps, estilo deducido de nuestras propias fuentes, y el vídeo en inmobiliarias.
- En la auditoría no corregí código; después aprobasteis H1-H7 y están corregidos (sección 3b). H8 queda para más adelante.

## 2. Auditoría general

### Integraciones por fase

| Fase | Generador | Validador | `npm run check` | Tests | Navegador (hoy) |
|---|---|---|---|---|---|
| 1. Movimiento CSS, vídeo, 360° | `media.mjs`, `motor.js` | sí | pesos, sin `<video>` en el HTML, visor presente | 7 | sí |
| 2A. model-viewer | `modelos.mjs`, `motor-3d.js` | sí | GLB, peso, sin Draco | 4 | sí |
| 2B. Three.js | mismo optimizador, `motor-escena.js` | sí | sin lienzo en el HTML, Three.js presente | 3 | sí |
| 2C. Spline | `motor-spline.js` | sí | URL de Spline, versión fija, peso | 5 | sí (escena de ejemplo pública) |
| 2D. Meshy | `scripts/meshy.mjs` → mismo optimizador | `ia: true`, licencia | clave `msy_` en la página | 7 + 1 | modelo de prueba sí; API real no |
| 2E. Selector | `scripts/recursos/` (solo lee) | perfil propio | — | 8 | no aplica (es terminal) |

### Conexiones y duplicidades

- Generador → validador → media → plantillas: un solo camino. Si `multimedia` no está, la propuesta sale igual que antes. Comprobado con 8 páginas de referencia, idénticas byte a byte.
- Sin funciones duplicadas que choquen. `ejecutar` existe en `meshy.mjs` y en `recursos.mjs`, pero son dos órdenes distintas y no se mezclan.
- Las extensiones, los límites, la comprobación de origen y el optimizador de GLB se definen una sola vez.
- **Duplicidad real (H2)**: si una página lleva visor 3D (model-viewer) y escena Three.js y el visitante abre los dos, se carga Three.js dos veces. Chrome avisa "Multiple instances of Three.js". Funciona, pero baja ~290 + 165 KB comprimidos en vez de uno.

### Skill global

- Conoce las seis fases, las órdenes (`npm run meshy`, `npm run recursos`), los niveles básico/avanzado/premium y las reglas de honestidad.
- Estaba desfasada en una línea (2E "en local"): corregida.
- No sabe aún nada de los hallazgos de esta auditoría. Se actualizará cuando decidáis qué se corrige.

### Propuestas antiguas

- 57 propuestas antiguas en `.html` sueltos y 7 carpetas (5 del generador, `cenang-pelangi-premium` hecha a mano y la demo ficticia): **ninguna modificada** (`git status` limpio en `public/propuestas/`).
- `npm run check`: 496 problemas, todos de propuestas antiguas o hechas a mano (falta noindex, Open Graph, fotos externas…), como siempre. Las 5 propuestas del generador y la demo pasan **sin ningún fallo**.
- Regeneradas aparte, en el scratchpad, sin tocar las publicadas: el contenido sale idéntico. Solo cambian el CSS y el JS comunes, que son las mejoras de las fases 1-2. Si algún día se regeneran, no cambia nada de lo que se ve.

### Carga optimizada (probado en navegador)

- Antes de `load` solo bajan el HTML, las fuentes y las fotos (~800 KB en la demo). Pannellum, model-viewer, Three.js, Spline, GLB y panorámicas: 0 bytes hasta pulsar.
- Vídeo: después de `load` (5,9 s en 4G lenta). No se baja con ahorro de datos.
- 17 de 18 imágenes en `loading="lazy"`; la que no lo es es la de portada, como debe.
- La foto de portada baja una sola vez, aunque sea también el póster del vídeo.
- Sin desbordamiento horizontal en móvil (390 px) ni en escritorio (1440 px).

## 3. Hallazgos (H1-H7 corregidos el 5-12-2026, ver 3b; H8 pendiente)

| # | Qué pasa | Dónde | Impacto | Propuesta |
|---|---|---|---|---|
| H1 | Sin WebGL, el 360° descarga Pannellum (65 KB) y la panorámica (572 KB) y luego muestra el error de Pannellum en inglés, sin traducir. Los visores 3D y Spline comprueban WebGL antes y no bajan nada | `plantillas/_comun/motor.js` (`bindPano`) | Media: móviles viejos o con WebGL desactivado | Comprobar WebGL antes, como en `motor-3d.js`, y usar el aviso traducido que ya existe |
| H2 | Three.js dos veces si se abren el visor 3D y la escena en la misma página | model-viewer trae su propio Three.js | Baja: solo si se abren los dos | Que el selector no combine modelos + escena salvo que lo pidáis; no cambiar los visores |
| H3 | En inmobiliarias el selector descarta el vídeo de la propiedad (vale 3): el estilo "sobrio" por defecto le resta 1, aunque la matriz lo pone como 2ª opción | `reglas.mjs` (`ESTILO_SECTOR` + ajuste sobrio) | Media: recomendación peor | Aplicar el −1 del estilo sobrio al vídeo solo en clínicas y servicios |
| H4 | El estilo se deduce de las fuentes de `datos.json`, que elegimos nosotros. New Water Garden (puesto de comida, RM 5 de media) sale "elegante" por la DM Serif | `analizar.mjs` (`perfilDe`) | Baja | Si la gama es económica, el estilo no puede ser "elegante" por las fuentes |
| H5 | Las fotos de Dar Yasmine son de su ficha de Google Maps (de usuarios, y las notas dicen "pedir permiso"). El selector las trata como propias y propone un vídeo con ellas "gratis, aquí" | `analizar.mjs` (inventario) | **Alta para la web definitiva**: derechos de las fotos | Detectar fotos de terceros (googleusercontent, Wanderlog, "pedir permiso" en las notas): valen para la demo, pero el vídeo queda "pendiente de permiso" |
| H6 | Con la zona "Langkawi" a secas, el público sale "local". Una inmobiliaria de Langkawi con web solo en inglés vende sobre todo a gente de fuera | `analizar.mjs` | Baja | Sin pistas: "público desconocido" en vez de "local" |
| H7 | En el puesto de comida económico recomienda un 360° (4/5) por ser zona turística | `reglas.mjs` | Baja | Gama económica: −1 al 360° |
| H8 | El selector dice que el vídeo desde fotos "se hace aquí gratis", pero no hay una orden del proyecto: se hace con la receta de FFmpeg de la Skill | — | Baja | Una orden `npm run video-fotos` en una fase posterior (no ahora: pedisteis no añadir herramientas) |

Conocido de antes y sin cambios: si el vídeo se monta antes de que Chrome cierre el LCP, el LCP cuenta su póster (la misma foto de portada). La carga real no empeora, pero la cifra sale peor.

## 3b. Correcciones H1-H7 (5-12-2026, sin commit)

| # | Corrección | Archivo | Comprobado |
|---|---|---|---|
| H1 | El 360° comprueba WebGL antes de descargar nada. Sin WebGL sale un aviso traducido ("The 360° tour could not open on this device.", clave nueva `recorrido.error` en inglés, malayo, chino y español) y la foto se queda. Los errores de Pannellum después de abrir (WebGL, archivo, desconocido) también salen traducidos | `motor.js`, `ui.json`, `base.css`, `demo.mjs` | **Navegador**: sin WebGL, 0 descargas, aviso en en/ms/es y sin duplicarse al volver a pulsar; con WebGL abre igual que antes y sin errores en consola. Test del generador |
| H2 | El selector no combina visor 3D y escena 3D: el segundo se descarta con el motivo. Si ya están los dos en `datos.json`, se respetan y avisa de que Three.js se carga dos veces. Los visores no cambian | `selector.mjs` | Solo tests |
| H3 | El estilo sobrio solo resta al vídeo en clínicas y servicios. En inmobiliaria el vídeo de la propiedad vuelve a contar (4/5) | `reglas.mjs` | Solo tests |
| H4 | En gama económica, las fuentes con serifa o el fondo oscuro (diseño nuestro) no hacen el estilo "elegante": sale "casual" y dice por qué | `analizar.mjs` | Solo tests |
| H5 | Detecta fotos de terceros por la URL (googleusercontent, ggpht, Wanderlog, Tripadvisor, Booking, Agoda, Yelp) o por las notas ("pedir permiso" en una frase sobre fotos, "fotos de usuarios"…). Valen para la demo, pero el vídeo desde fotos queda "trabajo a mano: pedir permiso" y sale un aviso | `reglas.mjs`, `analizar.mjs`, `selector.mjs` | Solo tests |
| H6 | Sin pistas de turismo, el público es "desconocido" (no "local"), con aviso para indicarlo en los sectores donde cambia algo | `analizar.mjs`, `selector.mjs`, `informe.mjs` | Solo tests |
| H7 | Gama económica: −1 al 360° | `reglas.mjs` | Solo tests |

Resultados:
- `npm test`: 54 de 54 (1 test nuevo del selector con todos los hallazgos y 2 comprobaciones nuevas en el generador).
- `npm run check`: 496, la misma cifra de base (todo de las propuestas antiguas).
- Regresión: 12 páginas (las 5 propuestas reales y 7 de prueba), generadas con el código de antes y el de ahora en una carpeta aparte. La única diferencia es lo de H1. No se ha tocado ninguna propuesta publicada.
- Los 5 escenarios ficticios del selector deciden lo mismo que antes.
- `/code-review`: 4 detalles menores; 3 corregidos. El cuarto se queda: si el visitante cambia de idioma después de un error de Pannellum, el error sigue en el idioma anterior (caso raro).

Selector con los negocios reales, después de corregir:

| Negocio | Antes | Ahora |
|---|---|---|
| Dar Yasmine (hotel) | Vídeo desde sus fotos "gratis, aquí" | Movimiento CSS. Vídeo y 360° cuando haya permiso o material. Aviso: fotos de lh3.googleusercontent.com |
| New Water Garden (restaurante) | Estilo "elegante"; 360° 4/5 | Estilo casual; 360° 3/5 (descartado). Vídeo pendiente (2 fotos, de usuarios). Aviso de fotos de terceros por sus notas |
| Langkawi Real Estate (inmobiliaria) | Público "local"; vídeo 3/5 descartado | Público desconocido, con aviso; vídeo 4/5 pendiente de material; 360° pendiente; maqueta 3D en premium |

## 4. Selector con negocios reales

Datos usados:
- **Hotel**: Dar Yasmine (`negocios/cenang-dar-yasmine/`, datos públicos ya recogidos en la campaña; 9 fotos de su ficha de Google Maps).
- **Restaurante**: New Water Garden Hawker Centre (`negocios/kuah-new-water-garden/`; 2 fotos de usuarios de Google vía Wanderlog).
- **Inmobiliaria**: Langkawi Real Estate (parte de Zerin Properties). Solo lo que dice su web: nombre, menú (terrenos, villas, apartamentos, hoteles y resorts; villas en alquiler) y nombres de anuncios. Su web no muestra precios ni dirección, y está solo en inglés. Sin fotos: no he descargado ninguna. El `datos.json` de prueba está en el scratchpad, no en `negocios/`.

El selector solo lee: no ha cambiado ningún `datos.json`. Cada negocio se ha probado dos veces: tal cual (propuesta en frío, sin presupuesto) y con un perfil hipotético "el cliente dice sí, presupuesto medio". Ese perfil es una prueba, no un dato del negocio.

| | Dar Yasmine (hotel) | New Water Garden (restaurante) | Langkawi Real Estate (inmobiliaria) |
|---|---|---|---|
| Perfil deducido | hotel (guesthouse), turistas (página en chino), estilo casual, gama desconocida (sin precios) | restaurante, turistas, "elegante" (H4), gama económica (RM 5 de media) | inmobiliaria, público "local" (H6), sobrio, gama desconocida |
| Nivel (en frío → si dice sí) | avanzado → avanzado | básico → básico | básico → básico |
| **Recomienda** | Vídeo de portada desde 3-4 de sus fotos (5/5) | Movimiento CSS (4/5) | Movimiento CSS (3/5) |
| **Cuando haya material** | 360° de habitaciones y zonas comunes (5/5) | Vídeo (5/5: solo hay 2 fotos, hacen falta 3 horizontales) y 360° (4/5, H7) | 360° de cada propiedad (5/5); maqueta 3D en premium (4/5) |
| **Descarta** | Movimiento CSS (lo sustituye el vídeo), visor 3D (no hay objeto), escena 3D (2/5 sin maqueta), Spline (decorativo) | Visor 3D (platos), escena, Spline (gama económica) | Vídeo (3/5, H3), visor 3D (1/5), Spline (0/5: resta seriedad) |
| **Por qué** | Al turista le convence ver el sitio antes de reservar; el vídeo enseña la experiencia; el 360° es lo que más vende un alojamiento | La comida se vende con fotos; con 2 fotos no hay vídeo posible; pedir vídeo y foto 360° del local | Recorrer las estancias en 360° ahorra visitas y filtra interesados; la maqueta enseña la distribución en obra nueva |
| **Herramientas** | FFmpeg (ffmpeg-static, ya instalado), Pannellum | CSS | CSS; cuando haya material: Pannellum, Three.js |
| **Intervención manual** | Permiso para usar las fotos de Google (H5); fotos 360° (cámara 360° o móvil) | Fotos propias o permiso; vídeo de 6-12 s; foto 360° | Fotos 360° de cada propiedad; maqueta GLB del promotor o arquitecto; fotos con permiso |
| **Costes potenciales** | 0 € con material propio. Cámara 360° si no la tienen (no investigado) | 0 € | 0 € con material del cliente. La maqueta, si no existe, es trabajo de un arquitecto o modelador (no investigado) |
| **Impacto en rendimiento** | +0 KB antes de `load`; vídeo de móvil ~1,2 MB después; 360° ~65 KB + ~0,6-1,5 MB por panorámica al pulsar | 0 KB | 0 KB; con 360° y maqueta: ~65 KB + panorámicas y ~165 KB + GLB ≤ 2 MB, todo al pulsar |

Lo que no ha recomendado en ningún caso: Meshy (ningún negocio vende un objeto) e IA para panorámicas o vídeo. Spline solo lo valoraría para una tienda con estilo moderno.

## 5. Pruebas técnicas

Demo del restaurante ficticio, con los cinco recursos. Móvil: 390×844, DPR 3, 4G lenta y CPU ×4. Escritorio: 1440×900, sin limitar la red. Cada prueba en un contexto de navegador limpio.

| Prueba | Resultado | Cómo |
|---|---|---|
| Carga en móvil, 4G lenta | `load` 5,5 s; ~800 KB antes de `load`; nada pesado antes; CLS 0,02; sin desbordar | **Navegador** |
| LCP en móvil | 5,26 s: el póster del vídeo (= foto de portada, que llega a los 5,2 s). En otras medidas sale el título (~0,95 s) | **Navegador** |
| Carga y LCP en escritorio | LCP 0,18 s (foto de portada); vídeo grande en marcha | **Navegador** |
| Vídeo | Móvil: `portada-movil.mp4` (1.225 KB) desde los 5,9 s, reproduciéndose. Escritorio: `portada-grande.mp4`. Con ahorro de datos: no se baja, se queda la foto | **Navegador** |
| Vídeo con "reducir movimiento" y con 2G/3G | Se queda la foto | **Solo tests** (y fase 1) |
| 360° | Al pulsar: Pannellum 65 KB + panorámica 572 KB, listo en 5,1 s (4G lenta). Cambio de escena: 4,2 s. Escritorio: 0,1 s | **Navegador** |
| Visor 3D (model-viewer) | Al pulsar: 1.045 KB de JS (sin comprimir) + 29 KB + GLB 635 KB, listo en 11,8 s en 4G lenta. Segundo modelo (el de Meshy de prueba): 4,1 s, solo su GLB | **Navegador** |
| Three.js | Al pulsar: 655 KB de JS + GLB 35 KB, listo en 5,3 s; las vistas guardadas funcionan | **Navegador** |
| Spline | Visor de cdn.spline.design + escena de ejemplo pública: 6,1 s en 4G lenta, 0,8 s en escritorio | **Navegador** |
| Alternativas sin WebGL | Visor 3D, Three.js y Spline: aviso traducido y 0 descargas. **360°: baja 637 KB y muestra un error en inglés (H1)** | **Navegador** |
| Alternativas si falla el recurso | GLB o escena de Spline que no bajan: aviso en ≤ 0,2 s, la foto se queda, botón para reintentar, aviso traducido al cambiar de idioma | **Navegador** |
| GLB pesado, con Draco o que no es GLB; vídeo pesado; 360° no 2:1; marca de agua; 360° con IA | El generador o el check lo paran | **Solo tests** |
| Meshy contra la API real | No se puede sin plan de pago | **Sin probar** |
| AR en iPhone o Android reales, arrastre con el dedo real, producción en Cloudflare (compresión), escenas reales pesadas | — | **Sin probar** |

Consola: dos avisos y ningún error. Uno es el de Three.js duplicado (H2); el otro es propio del visor de Spline ("updating from 12 to 136").

Tests: `npm test` 53 de 53 (check 11, generador 27, Meshy 7, selector 8). `npm run check`: 496, lo de siempre. Regresión: 8 páginas idénticas.

## 6. Plan: plantillas de inmobiliaria y de clínica

### Cómo están hechas las plantillas hoy

- Cada nicho es un `nicho.json` (tipo de oferta, portada, formulario, icono, fuentes, orden de secciones y textos propios) y un `style.css` pequeño (350-900 bytes).
- Todo lo demás es común (`plantillas/_comun/`): secciones, formularios (mesa, habitación, pedido, excursión), oferta en lista o en tarjetas, motores multimedia y estilos base.
- Por eso las 5 plantillas actuales se parecen mucho entre sí. Para que inmobiliaria y clínica tengan un diseño de verdad distinto hacen falta piezas nuevas, no solo colores.
- La multimedia ya es compatible: el recorrido, los modelos, la escena y Spline se colocan solos en cualquier nicho.

### Inmobiliaria (`nicho: "inmobiliaria"`)

- **Objetivo de la web**: que el comprador pida una visita o información de una propiedad concreta.
- **Diseño**: sobrio y de confianza. Mucho blanco, fotos grandes y datos clave muy legibles. Tipografía distinta de las actuales (por ejemplo Marcellus o Libre Caslon para títulos e Inter o Manrope para el texto; a decidir con muestras). Portada a pantalla completa con la mejor propiedad.
- **Piezas nuevas**:
  - `oferta-fichas.html`: ficha por propiedad con precio ("RM", "a consultar" o "desde"), dormitorios, baños, superficie (m² y sq ft), tipo (villa, condo, terreno, resort), tenencia (freehold/leasehold), si es tierra Malay Reserve, zona y venta o alquiler. Pestañas de venta y alquiler con las categorías que ya existen.
  - `form-visita.html`: pedir visita por WhatsApp (propiedad, fecha preferida, nombre; sin pedir presupuesto ni datos personales de más).
  - Iconos nuevos: casa, terreno, superficie, baño, llave.
  - Textos de interfaz en en/ms/zh/es.
- **Campos nuevos en `datos.json`**: los de la ficha como `detalles` estructurados. Y un número de registro de la agencia o del agente (REN/REA/VE): solo si es público y comprobado, nunca inventado. Si no hay, no sale.
- **Multimedia** (lo que dice el selector): 360° como recurso estrella, vídeo de la propiedad, maqueta en Three.js en premium.
- **Mejora que pediría el sector**: un recorrido 360° por propiedad. Hoy el recorrido es uno por página. Propuesta: fase 2, opcional, después de la plantilla base (toca el generador).
- **Cuidado**: no inventar precios, superficies ni tenencias. Muchos anuncios de Langkawi son de tierra Malay Reserve o agrícola, que limita quién puede comprar: si el dato no está, no se pone.

### Clínica (`nicho: "clinica"`)

- **Objetivo de la web**: pedir cita, llamar y llegar.
- **Diseño**: limpio, tranquilo y muy accesible. Letra base más grande, contraste AA amplio y colores serenos. Tipografía de alta legibilidad (por ejemplo Lexend o Atkinson Hyperlegible). Portada partida con "Pedir cita" y el horario de hoy bien visibles.
- **Piezas nuevas**:
  - `oferta-servicios.html`: tratamientos o especialidades sin precio por defecto (muchas clínicas no los publican), con duración si se conoce.
  - Sección "equipo": médicos con titulación y número de registro solo si son públicos; fotos solo con permiso.
  - `form-cita.html`: servicio, fecha y franja preferida, nombre. **Sin síntomas ni datos médicos**: por WhatsApp no deben viajar datos de salud.
  - Horario destacado arriba; teléfono de urgencias si lo publican.
  - Iconos nuevos: diente, estetoscopio, calendario, accesibilidad.
- **Multimedia** (lo que dice el selector): movimiento CSS discreto. Vídeo corto del equipo solo si existe. 360° solo si las instalaciones son un argumento. Nunca 3D ni Spline.
- **Cuidado legal (a verificar antes de la primera propuesta real)**: en Malasia la publicidad de clínicas privadas está regulada (Private Healthcare Facilities and Services Act 1998 y las normas del Ministerio de Sanidad y del Medicine Advertisements Board sobre anuncios médicos). La plantilla no debe llevar testimonios de pacientes, fotos de antes y después, promesas de resultados ni comparativas. No lo he comprobado en las fuentes oficiales: es lo primero que haría.

### Trabajo común a las dos plantillas

1. Nicho nuevo en el validador, el generador, `npm run check`, `NICHO_SECTOR` del selector y `negocios/LEEME.md`.
2. Piezas nuevas en `plantillas/_comun/` (oferta, formulario, iconos, textos de interfaz) sin cambiar las que usan los 5 nichos actuales.
3. Negocio de ejemplo ficticio por nicho en `test/fixtures/` y tests: genera, pasa el check, contraste, idiomas, formulario y multimedia.
4. Regresión: las 8 páginas de referencia y las 5 propuestas reales, idénticas.
5. Medida en navegador: móvil 4G lenta y escritorio, con y sin multimedia.
6. `/code-review` (toca `plantillas/` y `scripts/demo*`) y vuestra revisión visual antes del commit.

### Orden y esfuerzo estimado

| Paso | Qué | Sesiones |
|---|---|---|
| 0 | Corregir H1-H7 (hecho, sección 3b) | 1 |
| 1 | Inmobiliaria: ficha, formulario, nicho, estilos, ejemplo y tests | 1-2 |
| 2 | Clínica: verificar normas, servicios, equipo, cita, nicho, estilos, ejemplo y tests | 1-2 |
| 3 | Demos de ejemplo en la web principal (`public/demos/`), si las queréis: toca la web de la agencia, así que va con vuestro OK aparte | 1 |
| 4 | Opcional: recorrido 360° por propiedad | 1 |

Decisiones que necesito de vosotros antes de empezar:
- Si queréis ver primero muestras de tipografía y colores de cada plantilla.
- Si la clínica cubre todo tipo de clínicas (dental, general, estética, fisio) o solo dentales.
- Si añadimos las demos de ejemplo a la web principal.
