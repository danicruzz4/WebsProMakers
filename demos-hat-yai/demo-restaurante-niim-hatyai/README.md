# Demo: Niim Hatyai (ร้านอาหารนิ่ม)

Restaurante-bar · basada en demo-restaurante-1 (Api & Daun)
#8 del Excel · Plan A · EN/TH/MS · Hat Yai · nov. 2026

Web de muestra con los **datos reales** del negocio (Google Maps, su carta, carteles y reseñas) para enseñársela al dueño en la visita. Funciona sola.

## Qué tiene
- Sección **“Cómo encontrarnos” en 3 pasos** (mapa + fachada de bloques de vidrio + barra), el argumento del Excel.
- Carta con precios de su carta impresa (Maps). Precios que no se ven = “Ask us”.
- Sección bar/cócteles, galería del ambiente, carta QR en `menu/`.

## Enlaces reales del negocio (para la versión definitiva)
- Teléfono 061 198 8103 · FB facebook.com/niimhatyai · Carta (Google Photos): https://photos.app.goo.gl/Rk1bxLN3NxKik5wL8

## Verificar en la visita
- Horario: Google dice cierra 23:00; Excel dice abre 17:00. Confirmar días.
- Hacer fotos del callejón y la puerta el día de la visita y cambiarlas en los pasos 2 y 3.
- Precios sin dato: Japanese Hamburg Rice, Spicy Shrimp Salad, Cream Truffle Salmon, cocktail flight.
- Su post de oct-2026 habla de una fiesta con Sin Tonic Bar: preguntar si el bar es suyo o colaboración.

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
