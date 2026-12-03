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

Una foto puede ser el nombre de un archivo de `fotos/`, una URL `https://` (el generador la descarga) o `{ "archivo": "…", "alt": {…} }` si quieres un texto alternativo propio.
