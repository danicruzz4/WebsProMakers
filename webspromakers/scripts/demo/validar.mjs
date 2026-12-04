// Valida negocios/<slug>/datos.json antes de generar la propuesta.
// Devuelve la lista de errores (vacía = correcto). No inventa nada: si falta un
// texto o un idioma, es un error, no un relleno silencioso.

import { MODELO, ESCENA, SPLINE } from "./limites.mjs";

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
  if (d.multimedia != null) validarMultimedia(d.multimedia, e, fotoMal);
  return err;
}

// ---------- multimedia (opcional): portada con movimiento o vídeo, recorrido 360°, modelos 3D ----------
// Los archivos van en negocios/<slug>/media/. Cada recurso dice de dónde sale (origen) para
// poder comprobar licencias y que no se publica nada con marca de agua.
export const VIDEO_EXT = [".mp4", ".mov", ".m4v", ".webm"];
export const PANO_EXT = [".jpg", ".jpeg", ".png", ".webp"];
export const MODELO_EXT = [".glb"];
export const SPLINE_EXT = [".splinecode"];
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validarMultimedia(m, e, fotoMal) {
  if (typeof m !== "object" || Array.isArray(m)) return e("multimedia", "debe ser un objeto");
  for (const k of Object.keys(m)) if (!["portada", "recorrido", "modelos", "escena", "spline"].includes(k)) e(`multimedia.${k}`, "no existe (valen: portada, recorrido, modelos, escena, spline)");
  if (m.modelos != null) validarModelos(m.modelos, e, fotoMal);
  if (m.escena != null) validarEscena(m.escena, e, fotoMal);
  if (m.spline != null) validarSpline(m.spline, e, fotoMal);

  const p = m.portada;
  if (p != null) {
    if (!["movimiento", "video"].includes(p.tipo)) e("multimedia.portada.tipo", '"movimiento" (la foto se mueve despacio, sin descargar nada más) o "video"');
    if (p.tipo === "video") {
      archivoMedia(p.archivo, "multimedia.portada.archivo", VIDEO_EXT, e);
      origen(p.origen, "multimedia.portada.origen", e);
    }
  }

  const r = m.recorrido;
  if (r == null) return;
  if (typeof r !== "object" || Array.isArray(r)) return e("multimedia.recorrido", "debe ser un objeto");
  for (const k of Object.keys(r)) if (!["escenas", "subtitulo"].includes(k)) e(`multimedia.recorrido.${k}`, "no existe (valen: escenas, subtitulo)");
  const sub = r.subtitulo;
  if (sub != null && !texto(sub) && (typeof sub !== "object" || Array.isArray(sub))) e("multimedia.recorrido.subtitulo", "si se pone, texto por idioma (o un texto) que no esté vacío");
  if (!Array.isArray(r.escenas) || !r.escenas.length) return e("multimedia.recorrido.escenas", "hace falta al menos una escena");
  const ids = new Set(r.escenas.map((s) => s && s.id).filter(Boolean));
  const vistos = new Set();
  r.escenas.forEach((s, i) => {
    const ru = `multimedia.recorrido.escenas[${i}]`;
    if (!s || typeof s !== "object") return e(ru, "debe ser un objeto");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.id || "")) e(`${ru}.id`, "obligatorio: minúsculas, números y guiones (ej. piscina)");
    else if (vistos.has(s.id)) e(`${ru}.id`, `"${s.id}" repetido`);
    vistos.add(s.id);
    if (!s.titulo) e(`${ru}.titulo`, "obligatorio (nombre del espacio, por idioma)");
    archivoMedia(s.archivo, `${ru}.archivo`, PANO_EXT, e);
    origen(s.origen, `${ru}.origen`, e);
    if (s.origen && s.origen.ia === true) e(`${ru}.origen.ia`, "el recorrido 360° tiene que ser del local real: no vale una panorámica generada con IA");
    if (s.yaw != null && !angulo(s.yaw, 180)) e(`${ru}.yaw`, "número entre -180 y 180 (hacia dónde mira al abrir)");
    for (const [j, pt] of (Array.isArray(s.puntos) ? s.puntos : []).entries()) {
      const rp = `${ru}.puntos[${j}]`;
      if (!angulo(pt.yaw, 180)) e(`${rp}.yaw`, "número entre -180 y 180");
      if (!angulo(pt.pitch, 90)) e(`${rp}.pitch`, "número entre -90 y 90");
      if (!ids.has(pt.ir_a) || pt.ir_a === s.id) e(`${rp}.ir_a`, `tiene que ser el id de otra escena (${[...ids].filter((x) => x !== s.id).join(", ") || "no hay otras"})`);
      if (!pt.texto) e(`${rp}.texto`, "obligatorio (texto del punto, por idioma)");
    }
    if (s.puntos != null && !Array.isArray(s.puntos)) e(`${ru}.puntos`, "debe ser una lista");
  });
}

// Modelos 3D de productos o piezas reales: visor al pulsar, con foto (póster) de la misma pieza.
function validarModelos(lista, e, fotoMal) {
  if (!Array.isArray(lista) || !lista.length) return e("multimedia.modelos", "si se pone, lista con al menos un modelo");
  if (lista.length > MODELO.maxModelos) e("multimedia.modelos", `como mucho ${MODELO.maxModelos} (el 3D es para la pieza estrella, no para todo el catálogo)`);
  const vistos = new Set();
  lista.forEach((mo, i) => {
    const ru = `multimedia.modelos[${i}]`;
    if (!mo || typeof mo !== "object" || Array.isArray(mo)) return e(ru, "debe ser un objeto");
    for (const k of Object.keys(mo)) if (!["id", "archivo", "nombre", "descripcion", "poster", "ar", "origen"].includes(k)) e(`${ru}.${k}`, "no existe (valen: id, archivo, nombre, descripcion, poster, ar, origen)");
    if (!ID.test(mo.id || "")) e(`${ru}.id`, "obligatorio: minúsculas, números y guiones (ej. silla-rattan)");
    else if (mo.id === "escena") e(`${ru}.id`, '"escena" está reservado (es el archivo de la escena 3D): usa otro');
    else if (vistos.has(mo.id)) e(`${ru}.id`, `"${mo.id}" repetido`);
    vistos.add(mo.id);
    archivoMedia(mo.archivo, `${ru}.archivo`, MODELO_EXT, e);
    if (!mo.nombre) e(`${ru}.nombre`, "obligatorio (nombre de la pieza, por idioma)");
    if (!mo.poster || fotoMal(mo.poster)) e(`${ru}.poster`, "obligatorio: foto real de la pieza en fotos/ (se ve hasta que se pulsa y si el 3D no carga)");
    if (mo.ar != null && typeof mo.ar !== "boolean") e(`${ru}.ar`, "true o false (botón para verlo en tu espacio con el móvil)");
    origen(mo.origen, `${ru}.origen`, e, { licencia: true });
  });
}

// Escena 3D (Three.js): un GLB del espacio o del conjunto (local, habitación, barco, maqueta), con vistas de cámara y puntos.
function validarEscena(s, e, fotoMal) {
  const r = "multimedia.escena";
  if (!s || typeof s !== "object" || Array.isArray(s)) return e(r, "debe ser un objeto");
  for (const k of Object.keys(s)) if (!["archivo", "poster", "titulo", "subtitulo", "vistas", "puntos", "origen"].includes(k)) e(`${r}.${k}`, "no existe (valen: archivo, poster, titulo, subtitulo, vistas, puntos, origen)");
  archivoMedia(s.archivo, `${r}.archivo`, MODELO_EXT, e);
  if (!s.poster || fotoMal(s.poster)) e(`${r}.poster`, "obligatorio: foto o captura real de la escena en fotos/ (se ve hasta que se pulsa y si el 3D no carga)");
  for (const k of ["titulo", "subtitulo"]) if (s[k] != null && !texto(s[k]) && (typeof s[k] !== "object" || Array.isArray(s[k]))) e(`${r}.${k}`, "si se pone, texto por idioma (o un texto) que no esté vacío");
  origen(s.origen, `${r}.origen`, e, { licencia: true });
  const lista = (k, max) => {
    if (s[k] == null) return [];
    if (!Array.isArray(s[k])) { e(`${r}.${k}`, "debe ser una lista"); return []; }
    if (s[k].length > max) e(`${r}.${k}`, `como mucho ${max}`);
    return s[k];
  };
  lista("vistas", ESCENA.maxVistas).forEach((v, i) => {
    const rv = `${r}.vistas[${i}]`;
    if (!v || typeof v !== "object") return e(rv, "debe ser un objeto");
    if (!v.nombre) e(`${rv}.nombre`, "obligatorio (nombre de la vista, por idioma)");
    if (!vector(v.camara)) e(`${rv}.camara`, "obligatoria: [x, y, z], dónde está la cámara (en las unidades del modelo)");
    if (!vector(v.objetivo)) e(`${rv}.objetivo`, "obligatorio: [x, y, z], hacia dónde mira la cámara");
  });
  lista("puntos", ESCENA.maxPuntos).forEach((p, i) => {
    const rp = `${r}.puntos[${i}]`;
    if (!p || typeof p !== "object") return e(rp, "debe ser un objeto");
    if (!vector(p.posicion)) e(`${rp}.posicion`, "obligatoria: [x, y, z] (en las unidades del modelo)");
    if (!p.texto) e(`${rp}.texto`, "obligatorio (texto del punto, por idioma)");
  });
}
// Escena hecha en Spline (opcional): la URL que da Spline al exportar o el .splinecode descargado en media/.
// - url "https://prod.spline.design/<id>/scene.splinecode" (Export → Web → Viewer o Code): visor oficial de Spline.
// - url "https://my.spline.design/<nombre>/" (Export → Public URL): iframe. Funciona, pero controla menos (scroll, errores).
// - archivo "<nombre>.splinecode" en media/: el mismo visor con la escena servida desde la propuesta.
function validarSpline(s, e, fotoMal) {
  const r = "multimedia.spline";
  if (!s || typeof s !== "object" || Array.isArray(s)) return e(r, "debe ser un objeto");
  for (const k of Object.keys(s)) if (!["url", "archivo", "poster", "titulo", "subtitulo", "origen"].includes(k)) e(`${r}.${k}`, "no existe (valen: url, archivo, poster, titulo, subtitulo, origen)");
  if ((s.url == null) === (s.archivo == null)) e(r, 'hace falta "url" (la que da Spline al exportar) o "archivo" (.splinecode en media/), uno de los dos');
  else if (s.url != null && !(typeof s.url === "string" && (SPLINE.visor.test(s.url) || SPLINE.iframe.test(s.url))))
    e(`${r}.url`, "tiene que ser https://prod.spline.design/<id>/scene.splinecode (Export → Viewer o Code) o https://my.spline.design/<nombre>/ (Export → Public URL)");
  else if (s.archivo != null) archivoMedia(s.archivo, `${r}.archivo`, SPLINE_EXT, e);
  if (!s.poster || fotoMal(s.poster)) e(`${r}.poster`, "obligatorio: captura real de la escena en fotos/ (se ve hasta que se pulsa y si Spline no carga)");
  for (const k of ["titulo", "subtitulo"]) if (s[k] != null && !texto(s[k]) && (typeof s[k] !== "object" || Array.isArray(s[k]))) e(`${r}.${k}`, "si se pone, texto por idioma (o un texto) que no esté vacío");
  // El plan gratuito de Spline pone su logo: se admite (marca_agua: true) y el generador lo avisa.
  origen(s.origen, `${r}.origen`, e, { marcaAguaPermitida: true });
}
const vector = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === "number" && Number.isFinite(x));

const angulo = (v, max) => typeof v === "number" && v >= -max && v <= max;

function archivoMedia(a, ruta, ext, e) {
  if (!texto(a)) return e(ruta, "obligatorio: nombre de un archivo de media/");
  if (/[\\/]|\.\./.test(a) || /^[a-z]+:/i.test(a)) return e(ruta, "solo el nombre del archivo de media/ (sin carpetas ni URL)");
  if (!ext.includes(a.slice(a.lastIndexOf(".")).toLowerCase())) e(ruta, `formato no admitido (${ext.join(", ")})`);
}

function origen(o, ruta, e, { marcaAguaPermitida = false, licencia = false } = {}) {
  if (!o || typeof o !== "object") return e(ruta, 'obligatorio: { "herramienta": "cliente" | "hailuo" | …, "ia": true/false, "marca_agua": false }');
  if (!texto(o.herramienta)) e(`${ruta}.herramienta`, "obligatoria (con qué se hizo: cliente, insta360, hailuo…)");
  if (typeof o.ia !== "boolean") e(`${ruta}.ia`, "obligatorio: true si está generado o retocado con IA");
  if (marcaAguaPermitida) { if (typeof o.marca_agua !== "boolean") e(`${ruta}.marca_agua`, "obligatorio: true si la escena lleva el logo de Spline (plan gratuito)"); }
  else if (o.marca_agua !== false) e(`${ruta}.marca_agua`, "tiene que ser false: no se publica nada con marca de agua (se descarga con un plan sin marca)");
  // Meshy es IA siempre. Lo generado con su plan gratuito es CC BY 4.0: hay que citar a Meshy (la página lo hace sola).
  if (o.herramienta === "meshy" && o.ia !== true) e(`${ruta}.ia`, "un modelo de Meshy está generado con IA: tiene que ser true");
  if (o.licencia != null) {
    if (!licencia) e(`${ruta}.licencia`, "solo se usa en modelos 3D y en la escena 3D");
    else if (!LICENCIAS.includes(o.licencia)) e(`${ruta}.licencia`, `${LICENCIAS.join(" o ")} (cc-by-4.0: modelo del plan gratuito de Meshy, la página cita a Meshy)`);
    else if (o.licencia === "cc-by-4.0" && o.herramienta !== "meshy") e(`${ruta}.licencia`, 'cc-by-4.0 solo para modelos del plan gratuito de Meshy (herramienta "meshy"): el crédito que sale en la página es de Meshy');
  }
}

const texto = (s) => typeof s === "string" && s.trim().length > 0;
const LICENCIAS = ["propia", "cc-by-4.0"];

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
