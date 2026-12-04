# Pelangi Beach Resort & Spa · Demo PREMIUM (WebsProMakers)

Demo conceptual independiente. **No es la web oficial** ni está autorizada por Pelangi Beach Resort & Spa. Lleva `noindex`, franja de aviso en todas las páginas y enlace a la web oficial.

## Abrirla
- Web: https://webspromakers-site.pages.dev/propuestas/cenang-pelangi-premium/
- Panel: https://webspromakers-site.pages.dev/propuestas/cenang-pelangi-premium/admin.html
- QR para visitas: https://webspromakers-site.pages.dev/propuestas/cenang-pelangi-premium/qr.html
- Las solicitudes se guardan en el navegador: abrid web y panel en el mismo dispositivo y navegador.
- Hecha a mano, no con `npm run demo`: PREMIUM no tiene plantilla en el generador. `npm run check` lo marca como aviso esperado.

## Cómo enseñarla en una reunión (5 minutos)
1. Abrid la web y el panel (`admin.html`) en dos pestañas, una al lado de la otra.
2. En la web: barra del hero → fechas → huéspedes → «Choose a room». Completad la solicitud.
3. En el panel aparece al instante con aviso. Abridla → «Mark as reviewed» → «Reply on WhatsApp».
4. Repetid con una mesa (Dining → «Book a table»), un tratamiento (Spa → «Request») y un evento («Plan an event»): el evento recomienda sala según asistentes.
5. Panel → «Demo data» → «Add sample requests» para enseñarlo con volumen.

## Estructura (en public/propuestas/cenang-pelangi-premium/)
```
./
├── index.html            web pública
├── admin.html            panel de gestión (demo)
├── qr.html, qr.svg       QR para enseñarla en persona
├── og.jpg                vista previa de WhatsApp
├── img/                  fotos WebP locales (stock de Unsplash)
└── assets/
    ├── css/site.css      estilos (paleta y tipografías en :root)
    ├── css/admin.css
    └── js/
        ├── config.js     ← ÚNICO archivo para activar integraciones
        ├── data.js       ← contenido verificado (habitaciones, restaurantes, spa, salas)
        ├── core.js       almacenamiento, integraciones, validación, avisos
        ├── calendar.js   calendario propio (rango y fecha única, teclado)
        ├── flows.js      los 4 asistentes de solicitud
        ├── site.js       página principal
        └── admin.js      panel
docs/pelangi-premium/
├── FUNCIONALIDADES.md    qué está operativo, qué es demostrativo, qué falta conectar
├── INTEGRACIONES.md      EmailJS, Google Sheets (código incluido), Make/Zapier, WhatsApp
├── INVESTIGACION.md      datos usados y su fuente
└── _headers.ejemplo      cabeceras de seguridad para Cloudflare Pages
```

## Antes de convertirla en web real
- Fotos: ahora son de stock (Unsplash) en `img/`. Sustituir por las del resort (WebP < 200 KB) manteniendo los nombres, o cambiar `PBR_PHOTOS` en `data.js`.
- Quitar la franja `.demo-bar` y poner `demo: false` en `config.js`.
- Conectar almacenamiento real (Google Sheets) y emails: ver `docs/pelangi-premium/INTEGRACIONES.md`.
- Proteger `admin.html` con Cloudflare Access (gratis hasta 50 usuarios) o sustituirlo por la hoja de Google.
- Idioma: la web está en inglés. Si BUSINESS incluye BM / 中文, añadir sus traducciones antes de presentarla como «todo lo de BUSINESS».
