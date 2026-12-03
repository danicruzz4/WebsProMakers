// Valida negocios/<slug>/datos.json antes de generar la propuesta.
// Devuelve la lista de errores (vacía = correcto). No inventa nada: si falta un
// texto o un idioma, es un error, no un relleno silencioso.

export const NICHOS = ["cafe", "restaurant", "hotel", "shop", "tours"];
export const IDIOMAS = ["en", "ms", "zh", "es"];
export const OBLIGATORIOS = ["en", "ms"];
const ICONOS = ["clock", "pin", "call", "coffee", "sun", "leaf", "check", "users", "bed", "pool", "wifi", "car", "spa", "bike", "map", "shield", "bag", "globe"];
const ETIQUETAS = ["pop", "rev", "veg", "vegan", "spicy", "chef", "new", "halal"];
const COLORES = ["fondo", "fondo2", "texto", "acento", "acento2"];
const HEX = /^#[0-9a-f]{6}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;

export function validar(d, slug) {
  const err = [];
  const e = (ruta, msg) => err.push(`${ruta}: ${msg}`);
  if (!d || typeof d !== "object") return ["datos.json: no es un objeto JSON"];

  if (!SLUG.test(slug)) e("slug", `"${slug}" no sigue el formato zona-nombre-negocio (minúsculas y guiones)`);
  if (!NICHOS.includes(d.nicho)) e("nicho", `debe ser uno de: ${NICHOS.join(", ")}`);
  if (!texto(d.nombre)) e("nombre", "obligatorio");
  if (!texto(d.zona)) e("zona", "obligatoria");

  const idiomas = Array.isArray(d.idiomas) ? d.idiomas : [];
  if (!idiomas.length) e("idiomas", "lista obligatoria, p. ej. [\"en\", \"ms\"]");
  for (const l of idiomas) if (!IDIOMAS.includes(l)) e("idiomas", `"${l}" no soportado (${IDIOMAS.join(", ")})`);
  for (const l of OBLIGATORIOS) if (idiomas.length && !idiomas.includes(l)) e("idiomas", `falta "${l}" (inglés y malayo son obligatorios)`);
  if (new Set(idiomas).size !== idiomas.length) e("idiomas", "hay idiomas repetidos");

  const c = d.colores || {};
  for (const k of COLORES) if (!HEX.test(c[k] || "")) e(`colores.${k}`, "obligatorio, formato #rrggbb");

  // Recorre todo el JSON: cada objeto de idiomas debe tener todos los idiomas declarados.
  recorrerTextos(d, "", idiomas.filter((l) => IDIOMAS.includes(l)), e);

  const t = d.textos || {};
  for (const k of ["eslogan", "titulo", "intro", "meta_descripcion"]) if (!t[k]) e(`textos.${k}`, "obligatorio");
  if (t.sobre_texto && !t.sobre_titulo) e("textos.sobre_titulo", "obligatorio si hay sobre_texto");

  const k = d.contacto || {};
  if (!texto(k.direccion)) e("contacto.direccion", "obligatoria");
  if (!texto(k.mapa)) e("contacto.mapa", "obligatorio (texto de búsqueda de Google Maps)");
  if (k.whatsapp != null && !/^\d{9,15}$/.test(String(k.whatsapp))) e("contacto.whatsapp", "solo dígitos con prefijo de país, sin + ni espacios (ej. 60123456789)");
  if (k.telefono != null && !/^\+?[\d\s\-()]{7,20}$/.test(String(k.telefono))) e("contacto.telefono", "formato no válido");
  if (k.email != null && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(k.email))) e("contacto.email", "formato no válido");
  for (const red of ["instagram", "facebook", "tiktok"]) if (k[red] != null && !/^https:\/\//.test(k[red])) e(`contacto.${red}`, "debe ser una URL https:// completa");
  if (k.whatsapp && !t.mensaje_whatsapp) e("textos.mensaje_whatsapp", "obligatorio si hay WhatsApp");
  if (!k.whatsapp && !k.telefono && !k.email) e("contacto", "hace falta al menos WhatsApp, teléfono o email");
  if (d.reserva && !k.whatsapp) e("reserva", "el formulario envía por WhatsApp: sin contacto.whatsapp, pon reserva: false");

  const f = d.fotos || {};
  if (!f.portada) e("fotos.portada", "obligatoria (es también la foto de la vista previa en WhatsApp)");
  if (f.sobre != null && (!Array.isArray(f.sobre) || f.sobre.length !== 3)) e("fotos.sobre", "deben ser exactamente 3 fotos o null");
  if (f.galeria != null && !Array.isArray(f.galeria)) e("fotos.galeria", "debe ser una lista");

  const fotoMal = (x) => x != null && !(typeof x === "string" && x.trim()) && !(x && typeof x === "object" && texto(x.archivo));
  for (const [r, x] of [["logo", d.logo], ["fotos.portada", f.portada], ["fotos.reserva", f.reserva], ...(Array.isArray(f.sobre) ? f.sobre : []).map((x, i) => [`fotos.sobre[${i}]`, x]), ...(Array.isArray(f.galeria) ? f.galeria : []).map((x, i) => [`fotos.galeria[${i}]`, x])])
    if (fotoMal(x)) e(r, "una foto es un nombre de archivo de fotos/ (o URL https) o {\"archivo\": …, \"alt\": {…}}");

  const o = d.oferta;
  if (!o || !Array.isArray(o.categorias) || !o.categorias.length) e("oferta.categorias", "hace falta al menos una categoría");
  else {
    if (!o.titulo) e("oferta.titulo", "obligatorio");
    o.categorias.forEach((cat, i) => {
      const r = `oferta.categorias[${i}]`;
      if (!cat.nombre) e(`${r}.nombre`, "obligatorio");
      if (!Array.isArray(cat.items) || !cat.items.length) return e(`${r}.items`, "hace falta al menos un elemento");
      cat.items.forEach((it, j) => {
        if (!it.nombre) e(`${r}.items[${j}].nombre`, "obligatorio");
        if (fotoMal(it.foto)) e(`${r}.items[${j}].foto`, "nombre de archivo, URL https o {\"archivo\": …}");
        if (it.precio != null && !/^[\d.,]+(\s*[–-]\s*[\d.,]+)?$/.test(String(it.precio))) e(`${r}.items[${j}].precio`, "solo el número en RM (ej. \"18\" o \"18–25\"), o null si no se conoce");
        for (const tag of it.etiquetas || []) if (!ETIQUETAS.includes(tag)) e(`${r}.items[${j}].etiquetas`, `"${tag}" no existe (${ETIQUETAS.join(", ")})`);
      });
    });
  }

  for (const [i, x] of (d.destacados || []).entries()) {
    if (!ICONOS.includes(x.icono)) e(`destacados[${i}].icono`, `usa uno de: ${ICONOS.join(", ")}`);
    if (!x.texto) e(`destacados[${i}].texto`, "obligatorio");
  }
  for (const [i, h] of (d.horario || []).entries()) {
    if (!h.dias) e(`horario[${i}].dias`, "obligatorio");
    if (!h.horas) e(`horario[${i}].horas`, "obligatorio (\"9:00 – 15:00\" o un texto por idioma, p. ej. Cerrado)");
  }
  if (d.valoracion != null) {
    const v = d.valoracion;
    if (typeof v.nota !== "number" || v.nota < 0 || v.nota > 5) e("valoracion.nota", "número entre 0 y 5");
    if (!Number.isInteger(v.resenas) || v.resenas < 1) e("valoracion.resenas", "número entero de reseñas");
  }
  return err;
}

const texto = (s) => typeof s === "string" && s.trim().length > 0;

// Un objeto de idiomas es el que tiene la clave "en". Cada uno debe tener todos los idiomas declarados.
function recorrerTextos(v, ruta, idiomas, e) {
  if (Array.isArray(v)) return v.forEach((x, i) => recorrerTextos(x, `${ruta}[${i}]`, idiomas, e));
  if (!v || typeof v !== "object") return;
  if (ruta === "notas_internas") return;
  if ("en" in v && Object.keys(v).every((k) => IDIOMAS.includes(k))) {
    for (const l of idiomas) if (!texto(v[l])) e(ruta, `falta el texto en "${l}"`);
    return;
  }
  for (const [k, x] of Object.entries(v)) recorrerTextos(x, ruta ? `${ruta}.${k}` : k, idiomas, e);
}

// Lista de placeholders marcados ("placeholder": true) para el informe de revisión.
export function placeholders(d) {
  const out = [];
  (function walk(v, ruta) {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${ruta}[${i}]`));
    if (!v || typeof v !== "object") return;
    if (v.placeholder === true) out.push(ruta || "(raíz)");
    for (const [k, x] of Object.entries(v)) walk(x, ruta ? `${ruta}.${k}` : k);
  })(d, "");
  return out;
}
