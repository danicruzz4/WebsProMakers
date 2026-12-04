// Analiza un negocio para el selector (fase 2E): deduce el perfil de datos.json, hace inventario del material de
// negocios/<slug>/ (fotos/ y media/) y mira qué herramientas hay. Solo lee: no cambia ni descarga nada.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { PALABRAS, NICHO_SECTOR, ONLINE, ZONAS_TURISTICAS, OBJETIVO, ESTILO_SECTOR, ESTILOS, PRESUPUESTOS, GAMA_RM, BANCOS, TERCEROS_URL, TERCEROS_NOTAS, SECTORES } from "./reglas.mjs";
import { VIDEO_EXT, PANO_EXT, MODELO_EXT, SPLINE_EXT } from "../demo/validar.mjs";

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const FOTO_EXT = [".jpg", ".jpeg", ".png", ".webp"];
const SERIF = /playfair|cormorant|lora|merriweather|garamond|libre baskerville|dm serif|prata|cinzel|bodoni|marcellus/i;

// Todos los textos de un valor (string u objeto por idioma), juntos y en minúsculas.
function textos(v, out = []) {
  if (v == null) return out;
  if (typeof v === "string") out.push(v.toLowerCase());
  else if (Array.isArray(v)) v.forEach((x) => textos(x, out));
  else if (typeof v === "object") Object.values(v).forEach((x) => textos(x, out));
  return out;
}
// Palabra entera en alfabeto latino ("inn" no cuenta dentro de "dinner"); en chino, tal cual.
const esta = (texto, p) => (/^[\x00-\u024f\s-]+$/.test(p) ? new RegExp(`(^|[^\\p{L}])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}])`, "u").test(texto) : texto.includes(p));
const contar = (texto, palabras) => palabras.reduce((n, p) => n + (esta(texto, p) ? 1 : 0), 0);

function luminancia(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/**
 * Perfil del negocio. Lo que venga en `extra` (perfil.json o --perfil) manda; lo demás se deduce y se dice de dónde sale.
 */
export function perfilDe(d, extra = {}) {
  const de = {};
  const errores = [];
  const texto = [d.nombre, d.textos?.eslogan, d.textos?.titulo, d.textos?.intro, d.textos?.meta_descripcion, d.oferta?.titulo, (d.oferta?.categorias || []).map((c) => c.nombre)]
    .flatMap((v) => textos(v)).join(" · ");

  let sector = extra.sector;
  if (sector) de.sector = "indicado";
  else {
    const pts = Object.fromEntries(Object.entries(PALABRAS).map(([s, p]) => [s, contar(texto, p)]));
    const previo = NICHO_SECTOR[d.nicho];
    if (previo) pts[previo] += 2;
    const [mejor, n] = Object.entries(pts).sort((a, b) => b[1] - a[1])[0];
    sector = n > 0 ? mejor : "otro";
    de.sector = n > 0 ? (previo === mejor && n === 2 ? `nicho "${d.nicho}"` : `palabras del nombre y los textos${previo ? ` + nicho "${d.nicho}"` : ""}`) : "sin pistas";
  }
  if (!(sector in SECTORES)) errores.push(`sector "${sector}" no existe (valen: ${Object.keys(SECTORES).join(", ")})`);

  const tipo = extra.tipo || (PALABRAS[sector] || []).find((p) => esta(texto, p)) || sector;
  const online = extra.online ?? (sector === "tienda" && ONLINE.some((p) => esta(texto, p)));
  if (extra.online == null && online) de.online = "texto menciona venta online o envíos";

  const idiomas = d.idiomas || [];
  const zona = String(d.zona || "").toLowerCase();
  const pub = extra.publico || {};
  const turistaZona = ZONAS_TURISTICAS.some((z) => zona.includes(z));
  // Sin pistas de turismo, el público es desconocido (null), no "local": no hay nada que diga que es local.
  const publico = {
    turistas: pub.turistas ?? (idiomas.includes("zh") || turistaZona ? true : null),
    chino: pub.chino ?? idiomas.includes("zh"),
    datos_limitados: pub.datos_limitados ?? false
  };
  if (pub.turistas == null) de.turistas = publico.turistas ? (idiomas.includes("zh") ? "página en chino" : `zona turística (${d.zona})`) : "sin pistas: indícalo en perfil.publico.turistas";

  // Gama: precio medio de la oferta en RM. Sin precios, desconocida (no se inventa).
  let gama = extra.gama;
  if (gama) de.gama = "indicada";
  else {
    const precios = (d.oferta?.categorias || []).flatMap((c) => c.items || []).map((it) => parseFloat(String(it.precio ?? "").replace(",", "."))).filter((x) => x > 0);
    const lim = GAMA_RM[sector];
    if (precios.length && lim) {
      const media = precios.reduce((a, b) => a + b, 0) / precios.length;
      gama = media < lim[0] ? "economica" : media <= lim[1] ? "media" : "alta";
      de.gama = `precio medio RM ${Math.round(media)} (${precios.length} precios)`;
    } else { gama = "desconocida"; de.gama = "sin precios"; }
  }

  let estilo = extra.estilo;
  if (estilo) de.estilo = "indicado";
  else {
    const f = d.fuentes?.titulos || "";
    const lum = luminancia(d.colores?.fondo);
    // Las fuentes y los colores de datos.json los elegimos nosotros: en gama económica no bastan para decir "elegante".
    const pistaElegante = SERIF.test(f) ? `títulos con serifa (${f})` : lum != null && lum < 0.05 ? "fondo oscuro" : null;
    if (ESTILO_SECTOR[sector]) { estilo = ESTILO_SECTOR[sector]; de.estilo = `por defecto en ${sector}`; }
    else if (pistaElegante && gama === "economica") { estilo = "casual"; de.estilo = `gama económica (${pistaElegante} no cuenta: es diseño nuestro)`; }
    else if (SERIF.test(f)) { estilo = "elegante"; de.estilo = `títulos con serifa (${f})`; }
    else if (lum != null && lum < 0.05) { estilo = "elegante"; de.estilo = "fondo oscuro"; }
    else if (gama === "alta") { estilo = "elegante"; de.estilo = "gama alta"; }
    else { estilo = "casual"; de.estilo = "sin pistas de un estilo concreto"; }
  }
  if (!ESTILOS.includes(estilo)) errores.push(`estilo "${estilo}" no existe (valen: ${ESTILOS.join(", ")})`);

  const presupuesto = extra.presupuesto || "ninguno";
  de.presupuesto = extra.presupuesto ? "indicado" : "no indicado: se supone ninguno";
  if (!PRESUPUESTOS.includes(presupuesto)) errores.push(`presupuesto "${presupuesto}" no existe (valen: ${PRESUPUESTOS.join(", ")})`);
  const en_frio = extra.en_frio ?? true;
  de.en_frio = extra.en_frio == null ? "no indicado: se supone propuesta en frío" : "indicado";

  return {
    perfil: { sector, tipo, online, objetivo: extra.objetivo || OBJETIVO[sector] || OBJETIVO.otro, publico, estilo, gama, presupuesto, en_frio, autorizado_pago: extra.autorizado_pago === true },
    de, errores
  };
}

// Tamaño de una imagen sin cargar sharp si no hace falta (solo cabeceras de JPEG, PNG y WebP).
export function medidas(archivo) {
  const fd = fs.openSync(archivo, "r");
  try {
    const b = Buffer.alloc(256 * 1024);
    const n = fs.readSync(fd, b, 0, b.length, 0);
    const buf = b.subarray(0, n);
    if (buf.readUInt32BE(0) === 0x89504e47) return { ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20) };
    if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
      const t = buf.toString("ascii", 12, 16);
      if (t === "VP8X") return { ancho: 1 + buf.readUIntLE(24, 3), alto: 1 + buf.readUIntLE(27, 3) };
      if (t === "VP8 ") return { ancho: buf.readUInt16LE(26) & 0x3fff, alto: buf.readUInt16LE(28) & 0x3fff };
      if (t === "VP8L") { const v = buf.readUInt32LE(21); return { ancho: 1 + (v & 0x3fff), alto: 1 + ((v >> 14) & 0x3fff) }; }
    }
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const m = buf[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { ancho: buf.readUInt16BE(i + 7), alto: buf.readUInt16BE(i + 5) };
        i += 2 + buf.readUInt16BE(i + 2);
      }
    }
  } finally { fs.closeSync(fd); }
  return null;
}

const esEquirect = (m) => m && m.ancho >= 2048 && Math.abs(m.ancho / m.alto - 2) < 0.02;
const nombreDe = (f) => (typeof f === "string" ? f : f && f.archivo) || null;

/** Inventario del material real de negocios/<slug>/ y de lo que ya dice datos.json. */
export function inventario(dirNegocio, d) {
  const m = d.multimedia || {};
  const ls = (sub, ext) => {
    const dir = path.join(dirNegocio, sub);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((f) => !f.startsWith(".") && ext.includes(path.extname(f).toLowerCase())).map((f) => ({ archivo: f, ruta: path.join(dir, f) }));
  };
  // Fotos: horizontales de ≥ 1600 px sirven para portada y para un vídeo desde fotos.
  const fotos = ls("fotos", FOTO_EXT).map((f) => ({ ...f, ...(medidas(f.ruta) || {}) }));
  const normales = fotos.filter((f) => !esEquirect(f));
  const refFotos = [d.fotos?.portada, ...(d.fotos?.sobre || []), ...(d.fotos?.galeria || []), d.fotos?.reserva].map(nombreDe).filter(Boolean);
  const notas = textos(d.notas_internas).join(" ");
  const bancoUrl = refFotos.some((r) => /^https?:/.test(r) && BANCOS.some((b) => r.toLowerCase().includes(b)));
  const de_banco = bancoUrl || BANCOS.some((b) => notas.includes(b));
  const terceroUrl = refFotos.find((r) => /^https?:/.test(r) && TERCEROS_URL.some((t) => r.toLowerCase().includes(t)));
  const terceros = terceroUrl ? `fotos enlazadas de ${terceroUrl.replace(/^https?:\/\/([^/?#]+).*$/i, "$1")}` : TERCEROS_NOTAS.test(notas) ? "las notas internas piden permiso o citan fotos ajenas" : null;

  // Panorámicas: las del recorrido de datos.json (con su origen) y las equirectangulares sueltas de media/ o fotos/.
  const enRecorrido = new Map((m.recorrido?.escenas || []).map((e) => [e.archivo, e.origen]));
  const panos = [...ls("media", PANO_EXT), ...fotos.filter(esEquirect)].map((f) => ({ ...f, ...(f.ancho ? {} : medidas(f.ruta) || {}) }))
    .filter((f) => esEquirect(f) || enRecorrido.has(f.archivo))
    .map((f) => ({ archivo: f.archivo, ancho: f.ancho, alto: f.alto, origen: enRecorrido.get(f.archivo) || null }));

  const usoGlb = new Map();
  for (const mo of m.modelos || []) usoGlb.set(mo.archivo, { uso: "modelo", origen: mo.origen });
  if (m.escena) usoGlb.set(m.escena.archivo, { uso: "escena", origen: m.escena.origen });
  const glb = ls("media", MODELO_EXT).map((f) => ({ archivo: f.archivo, bytes: fs.statSync(f.ruta).size, uso: usoGlb.get(f.archivo)?.uso || null, origen: usoGlb.get(f.archivo)?.origen || null }));

  const portadaVideo = m.portada?.tipo === "video" ? m.portada : null;
  const videos = ls("media", VIDEO_EXT).map((f) => ({ archivo: f.archivo, bytes: fs.statSync(f.ruta).size, origen: portadaVideo?.archivo === f.archivo ? portadaVideo.origen : null }));

  const splineArchivos = ls("media", SPLINE_EXT);
  const spline = m.spline ? { marca_agua: m.spline.origen?.marca_agua === true } : splineArchivos.length ? { marca_agua: null, archivo: splineArchivos[0].archivo } : null;

  const items = (d.oferta?.categorias || []).flatMap((c) => c.items || []);
  return {
    fotos: { total: normales.length, horizontales: normales.filter((f) => f.ancho >= 1600 && f.ancho > f.alto).length, de_banco, terceros },
    videos, panoramas: panos, glb, spline,
    productos: items.filter((it) => it.foto).length,
    multimedia: m
  };
}

/** Herramientas que hay de verdad en este proyecto (sin mostrar ninguna clave). */
export function herramientas(raiz = RAIZ, env = process.env) {
  const req = createRequire(path.join(raiz, "package.json"));
  let ffmpeg = false;
  try { const p = req("ffmpeg-static"); ffmpeg = !!p && fs.existsSync(p); } catch { ffmpeg = false; }
  let meshyClave = !!env.MESHY_API_KEY;
  const envLocal = path.join(raiz, ".env.local");
  if (!meshyClave && fs.existsSync(envLocal)) meshyClave = /^\s*MESHY_API_KEY\s*=\s*\S/m.test(fs.readFileSync(envLocal, "utf8"));
  const dirs = fs.existsSync(path.join(raiz, "public", "vendor")) ? fs.readdirSync(path.join(raiz, "public", "vendor")) : [];
  return {
    ffmpeg,
    pannellum: dirs.some((n) => n.startsWith("pannellum-")),
    modelViewer: dirs.some((n) => n.startsWith("model-viewer-")),
    three: dirs.some((n) => n.startsWith("three-")),
    meshyClave
  };
}
