# Demo: Michael Massage

Masaje · sin demo de spa en el proyecto: estructura de demo-restaurante-1 (carta → lista de servicios)
#7 del Excel · Plan A-ligero · EN/MS/中文/TH · Hat Yai · nov. 2026

Web de muestra con los **datos reales** del negocio (Google Maps, su carta, carteles y reseñas) para enseñársela al dueño en la visita. Funciona sola.

## Qué tiene
- Gancho: **1 hora, 200 baht** y **“We speak your language”** (10 idiomas de su escaparate: malayo, iban, melanau, mandarín, cantonés, hokkien, foochow…).
- Lista de servicios, 5.0 con 340 reseñas, galería, reserva con WhatsApp.

## Enlaces reales del negocio (para la versión definitiva)
- Teléfonos 082 837 5738 y 061 206 7681 (escaparate). Sin web ni redes.

## Verificar en la visita
- Ficha de Google **sin reclamar**: ofrecer reclamarla y optimizarla como extra.
- Horario: Google cierra 00:00; carteles dicen abre 10:00 (otro, 11:00). Confirmar.
- Solo hay precio para 1 h de masaje (200). Pedir precios de 1,5/2 h, manicura, pedicura, exfoliación y facial.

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
