# Demo: Moahland Beauty and Spa (โมอาแลนด์)

Salón de belleza · sin demo de belleza en el proyecto: estructura de demo-restaurante-1
#9 del Excel · Plan A · EN/MS/TH · Hat Yai · nov. 2026

Web de muestra con los **datos reales** del negocio (Google Maps, su carta, carteles y reseñas) para enseñársela al dueño en la visita. Funciona sola.

## Qué tiene
- **“Thai School Uniform Experience” arriba del todo**, con qué incluye (accesorios, zapatos, ayuda para vestirse) y pasos.
- Precios del cartel de la entrada (pelo, uñas gel, pestañas, cejas). Alquiler de trajes = “Ask us”.
- Galería, reseñas reales cortas, reserva con WhatsApp.

## Enlaces reales del negocio (para la versión definitiva)
- Teléfono 065 939 3699 · FB “moahland - โมอาแลนด์” (enlace por confirmar)

## Verificar en la visita
- Horario: cartel 10:00–20:00; Google cierra 19:00; una reseña dice 9:00–21:00. Confirmar.
- Pedir precio del alquiler de uniforme y trajes, y cuánto tiempo incluye.
- Las fotos de uniformes llevan caras de clientes: pedir fotos propias antes de publicar.

## Abrirla
- **Doble clic** en `public/index.html` (Chrome, Edge o Safari). Necesita internet: fotos, tipografías y mapa se cargan de Google.
- O con servidor local: `cd public` y `python3 -m http.server 8080` → http://localhost:8080

## Qué editar
- Carta / precios: `public/site-data.js`.
- Textos en inglés: `public/index.html`. Traducciones: `public/i18n.js`.
- Colores y tipografías: bloque `:root` de `public/style.css` (la maqueta común está en `assets/css/site-base.css`).
- Fotos: `public/assets/js/photos.js`. Prefijo `g:` = foto de la ficha de Google Maps del negocio (enlazada, no descargada).

## Antes de convertirla en la web real
1. **Fotos:** son de la ficha de Google Maps (dueño y clientes). Para la demo vale; para publicar, pedid las fotos al dueño o su permiso, y quitad las fotos donde salgan clientes.
2. Quitad la franja superior (`<div class="demo-banner">…</div>`).
3. Botones de WhatsApp/LINE/llamada/redes: ahora abren un aviso de demo (`data-demo="…"`). Cambiadlos por enlaces reales (ver abajo).
4. Formularios (`data-demo-form`): conectadlos a Web3Forms como en la web principal.
5. Cabeceras: `_headers` ya permite imágenes de `lh3.googleusercontent.com`.

## Publicarla (Cloudflare Pages, gratis)
Framework preset **None** · Build command **vacío** · Build output directory **`public`**.
