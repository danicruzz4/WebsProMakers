# Demo: In Waii Massage Hatyai (อินหวาย นวดเพื่อสุขภาพ)

Masaje / spa · sin demo de spa en el proyecto: estructura de demo-restaurante-1 + estilo calmado
#10 del Excel · Plan A-ligero · EN/MS/TH · Hat Yai · nov. 2026

Web de muestra con los **datos reales** del negocio (Google Maps, su carta, carteles y reseñas) para enseñársela al dueño en la visita. Funciona sola.

## Qué tiene
- **Lista de precios completa** (1 h / 1,5 h / 2 h) copiada de su carta: Total Body Reset y Step Series (pies).
- Tarjetas de los 3 paquetes de pies, sección “se siente como casa”, galería, reseñas, reserva con WhatsApp.

## Enlaces reales del negocio (para la versión definitiva)
- Teléfono 064 997 1635. Sin web ni redes en Google.

## Verificar en la visita
- Horario carta: lunes–domingo 11:00–23:00; fuera de horario +100 baht/h. Google dice cierra 00:00.
- Negocio nuevo (abrió hace ~1-2 meses): buena candidata a cierre rápido.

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
