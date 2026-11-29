# Demo: The Second Hatyai

Restaurante · basada en demo-restaurante-1 (Api & Daun)
#6 del Excel · Plan A · EN/TH/MS · Hat Yai · nov. 2026

Web de muestra con los **datos reales** del negocio (Google Maps, su carta, carteles y reseñas) para enseñársela al dueño en la visita. Funciona sola.

## Qué tiene
- Carta completa 2026 (≈75 platos, precios reales) sacada de su menú en pubhtml5 (enlace de su Linktree).
- Reserva con día, hora, personas y ocasión; **bloquea los lunes** (cerrado). Botón LINE.
- Sección vino y bar, carta QR en `menu/`, mapa real, 3 reseñas reales cortas.

## Enlaces reales del negocio (para la versión definitiva)
- Teléfono 098 665 0905 · LINE https://lin.ee/7rum3Ab · IG instagram.com/thesecondhatyai · FB facebook.com/thesecondhatyai
- Carta: https://online.pubhtml5.com/glat/bjue/ · Vinos (Canva): https://canva.link/ezcxcqi36czg5m4 · Grab (en su Linktree)

## Verificar en la visita
- Horario 11:00–22:00, cocina hasta 21:00, cierra lunes (Trip.com + Google). Confirmar.
- Cena desde 17:00 con reserva (Trip.com). Confirmar si sigue igual.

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
