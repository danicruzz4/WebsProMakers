// Generador de propuestas:  npm run demo <slug>
// Lee negocios/<slug>/datos.json (+ fotos/) y construye public/propuestas/<slug>/
// a partir de la plantilla del nicho (plantillas/<nicho>/ + plantillas/_comun/).
// Las propuestas se crean siempre así: nunca a mano.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { validar, placeholders } from "./demo/validar.mjs";
import { crearMotor, esc, esIdiomas } from "./demo/plantilla.mjs";
import { procesar, og } from "./demo/fotos.mjs";
import { procesarMedia } from "./demo/media.mjs";
import { SPLINE } from "./demo/limites.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SITE = "https://webspromakers-site.pages.dev";
const IDIOMAS_INFO = {
  en: { code: "en", label: "English", short: "EN", html: "en" },
  ms: { code: "ms", label: "Bahasa Melayu", short: "BM", html: "ms" },
  zh: { code: "zh", label: "中文", short: "中文", html: "zh-CN" },
  es: { code: "es", label: "Español", short: "ES", html: "es" }
};
export const PANNELLUM = "/vendor/pannellum-2.5.7/"; // alojado en public/vendor/: no se borra nunca una versión usada
export const MODEL_VIEWER = "/vendor/model-viewer-4.4.0/";
export const MESHOPT = "/vendor/meshopt-1.3.0/meshopt_decoder.js";
export const THREE_ESCENA = "/vendor/three-0.187.0/escena.min.js"; // npm run vendor:three
// Visor oficial de Spline, versión fija y solo WebGL (~720 KB con brotli; la de WebGPU+WebGL pesa ~1,1 MB).
// No se autoaloja: el paquete npm no trae licencia que permita redistribuirlo. Se pide a su CDN al pulsar.
export const SPLINE_VIEWER = "https://cdn.spline.design/@splinetool/viewer@2.0.229/build/spline-viewer.webgl.js";
const OG_LOCALE = { en: "en_US", ms: "ms_MY", zh: "zh_CN", es: "es_ES" };
const UNA_SOLA_VARIANTE = ["Archivo Black", "DM Serif Display"];
const leer = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const leerJson = (...p) => JSON.parse(leer(...p));

class ErrorDatos extends Error {
  constructor(errores) { super(errores.join("\n")); this.errores = errores; }
}

// ---------- colores ----------
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// ---------- generador ----------
export async function generar(slug, { dirNegocios = path.join(ROOT, "negocios"), dirSalida = path.join(ROOT, "public", "propuestas"), site = SITE } = {}) {
  const dirNegocio = path.join(dirNegocios, slug);
  const fJson = path.join(dirNegocio, "datos.json");
  if (!fs.existsSync(fJson)) throw new ErrorDatos([`no existe ${path.relative(ROOT, fJson)}`]);
  let d;
  try { d = JSON.parse(fs.readFileSync(fJson, "utf8")); } catch (e) { throw new ErrorDatos([`datos.json no es JSON válido: ${e.message}`]); }

  const errores = validar(d, slug);
  if (!errores.length) {
    if (contraste(d.colores.texto, d.colores.fondo) < 4.5) errores.push(`colores: texto sobre fondo no se lee bien (contraste ${contraste(d.colores.texto, d.colores.fondo).toFixed(1)}, mínimo 4.5)`);
    if (contraste(d.colores.texto, d.colores.fondo2) < 4.5) errores.push(`colores: texto sobre fondo2 no se lee bien (contraste ${contraste(d.colores.texto, d.colores.fondo2).toFixed(1)}, mínimo 4.5)`);
  }
  if (errores.length) throw new ErrorDatos(errores);

  const nicho = leerJson("plantillas", d.nicho, "nicho.json");
  const uiBase = leerJson("plantillas", "_comun", "ui.json");
  delete uiBase._comentario;
  const ui = { ...uiBase, ...nicho.ui };
  const idiomas = d.idiomas, principal = idiomas[0];
  const avisos = [];

  // ---------- fotos ----------
  const heroFoto = nicho.hero === "foto";
  const ref = (x) => (x == null ? null : typeof x === "string" ? { archivo: x } : x);
  const pedidas = new Map();
  const pedir = (r, ancho, sufijo = "") => {
    if (!r) return;
    const clave = r.archivo + (sufijo ? "#" + sufijo : "");
    pedidas.set(clave, { origen: r.archivo, ancho: Math.max(pedidas.get(clave)?.ancho || 0, ancho), sufijo });
  };
  const f = d.fotos;
  // La portada es la foto que más tarda en aparecer (LCP): versión pequeña para móvil y grande para ordenador.
  pedir(ref(f.portada), heroFoto ? 1600 : 1100);
  pedir(ref(f.portada), heroFoto ? 800 : 720, "movil");
  (f.sobre || []).forEach((x) => pedir(ref(x), 900));
  (f.galeria || []).forEach((x) => pedir(ref(x), 800));
  pedir(ref(f.reserva), 900);
  pedir(ref(d.logo), 300);
  for (const c of d.oferta.categorias) for (const it of c.items) pedir(ref(it.foto), nicho.oferta === "lista" ? 240 : 700);
  const listaModelos = (d.multimedia && d.multimedia.modelos) || [];
  for (const mo of listaModelos) pedir(ref(mo.poster), 900);
  const datosEscena = (d.multimedia && d.multimedia.escena) || null;
  if (datosEscena) pedir(ref(datosEscena.poster), 1200);
  const datosSpline = (d.multimedia && d.multimedia.spline) || null;
  if (datosSpline) pedir(ref(datosSpline.poster), 1200);

  const dirOut = path.join(dirSalida, slug);
  const { fotos, errores: errFotos } = await procesar(pedidas, path.join(dirNegocio, "fotos"), path.join(dirOut, "img"));
  if (errFotos.length) throw new ErrorDatos(errFotos.map((e) => "fotos: " + e));
  const mm = d.multimedia || {};
  // Formato de la portada en el móvil (base.css): a pantalla completa en vertical (~9:16) o .hero-pic con aspect-ratio 4/3.4.
  const media = await procesarMedia(mm, path.join(dirNegocio, "media"), path.join(dirOut, "media"), { proporcionMovil: heroFoto ? 9 / 16 : 4 / 3.4 });
  if (media.errores.length) throw new ErrorDatos(media.errores.map((e) => "multimedia: " + e));
  avisos.push(...media.avisos);

  const motor = crearMotor({ parciales: {}, ui, idiomas, principal });
  const attrI18n = (obj, attr) => (esIdiomas(obj) ? ` data-i18n-${attr}="${motor.registrar(obj)}"` : "");
  const texto = (obj) => (esIdiomas(obj) ? obj[principal] : String(obj));
  let primera = true;
  function img(x, altPorDefecto) {
    const r = ref(x);
    if (!r) return null;
    const ft = fotos.get(r.archivo), alt = r.alt || altPorDefecto;
    const carga = primera ? ' fetchpriority="high"' : ' loading="lazy"';
    primera = false;
    return `<img src="${ft.src}" width="${ft.w}" height="${ft.h}" alt="${esc(texto(alt))}"${attrI18n(alt, "alt")}${carga} decoding="async">`;
  }

  // ---------- contexto de la plantilla ----------
  const portada = fotos.get(ref(f.portada).archivo), portadaMovil = fotos.get(ref(f.portada).archivo + "#movil");
  const portadaSizes = heroFoto ? "100vw" : "(min-width: 960px) 50vw, 100vw";
  const portadaSrcset = `${portadaMovil.src} ${portadaMovil.w}w, ${portada.src} ${portada.w}w`;
  // src = la versión de móvil: si algo no entiende srcset, que baje la ligera.
  const portadaHtml = img(f.portada, d.nombre).replace("<img ", `<img srcset="${portadaSrcset}" sizes="${portadaSizes}" `).replace(`src="${portada.src}"`, `src="${portadaMovil.src}"`);
  const sobreFotos = (f.sobre || []).map((x) => ({ html: img(x, d.nombre) }));
  const tieneUnidad = !!ui["precio.unidad"];
  const categorias = d.oferta.categorias.map((c, i) => ({
    id: `cat-${i + 1}`,
    nombre: c.nombre,
    items: c.items.map((it) => ({
      nombre: it.nombre,
      descripcion: it.descripcion || null,
      detalles: it.detalles || [],
      etiquetas: (it.etiquetas || []).map((t) => ui["tag." + t]),
      precioTxt: it.precio != null ? `RM ${it.precio}` : null,
      desde: !!it.desde,
      unidad: tieneUnidad && it.precio != null,
      fotoHtml: img(it.foto, it.nombre)
    }))
  }));
  const galeria = (f.galeria || []).map((x) => ({ html: img(x, d.nombre) }));
  const reservaFoto = img(f.reserva, d.nombre);
  const opciones = d.oferta.categorias.flatMap((c) => c.items).map((it) => ({ html: `<option${esIdiomas(it.nombre) ? ` data-i18n="${motor.registrar(it.nombre)}"` : ""}>${esc(texto(it.nombre))}</option>` }));
  const hayPrecios = d.oferta.categorias.some((c) => c.items.some((it) => it.precio != null));

  // ---------- multimedia ----------
  const heroVideo = media.video ? { movil: media.video.movil.src, grande: media.video.grande.src } : null;
  const heroMov = !heroVideo && mm.portada?.tipo === "movimiento";
  const escenas = mm.recorrido ? mm.recorrido.escenas : [];
  const recorrido = escenas.length ? {
    escenas: escenas.map((s, i) => ({ id: s.id, titulo: s.titulo, activa: i === 0 })),
    varias: escenas.length > 1,
    sub: mm.recorrido.subtitulo || null,
    vistaHtml: (() => { const v = media.panoramas.get(escenas[0].id).vista, alt = escenas[0].titulo; return `<img src="${v.src}" width="${v.w}" height="${v.h}" alt="${esc(texto(alt))}"${attrI18n(alt, "alt")} loading="lazy" decoding="async">`; })()
  } : null;

  const modelos = listaModelos.length ? {
    uno: listaModelos.length === 1,
    items: listaModelos.map((mo) => ({ nombre: mo.nombre, descripcion: mo.descripcion || null, posterHtml: img(mo.poster, mo.nombre), credito: mo.origen.licencia === "cc-by-4.0" }))
  } : null;
  const escena = datosEscena ? {
    titulo: datosEscena.titulo || null,
    sub: datosEscena.subtitulo || null,
    posterHtml: img(datosEscena.poster, datosEscena.titulo || d.nombre),
    vistas: (datosEscena.vistas || []).length ? datosEscena.vistas.map((v) => ({ nombre: v.nombre })) : null,
    credito: datosEscena.origen.licencia === "cc-by-4.0"
  } : null;
  const spline = datosSpline ? {
    titulo: datosSpline.titulo || null,
    sub: datosSpline.subtitulo || null,
    posterHtml: img(datosSpline.poster, datosSpline.titulo || d.nombre)
  } : null;
  const splineModo = datosSpline ? (datosSpline.url && SPLINE.iframe.test(datosSpline.url) ? "iframe" : "visor") : null;
  if (datosSpline) {
    if (datosSpline.origen.ia) avisos.push("escena de Spline hecha con IA: que el dueño la apruebe antes de enseñarla");
    if (datosSpline.origen.marca_agua) avisos.push("escena de Spline con el logo de Spline (plan gratuito): vale para la demo; para la web definitiva, plan Hobby o quitarla");
    if (splineModo === "iframe") avisos.push("escena de Spline por iframe (Public URL): en el móvil puede atrapar el scroll; mejor la URL de Export → Viewer (prod.spline.design/…/scene.splinecode)");
    if (datosEscena) avisos.push("escena 3D y escena de Spline en la misma página: pesa mucho; deja solo una si no hacen falta las dos");
  }
  if (datosEscena && datosEscena.origen.ia) avisos.push("escena 3D hecha con IA: que el dueño la apruebe antes de enseñarla");
  for (const mo of listaModelos) if (mo.origen.ia) avisos.push(`modelo 3D "${mo.id}" hecho con IA: que el dueño lo apruebe antes de enseñarlo`);

  const k = d.contacto;
  const wa = !!k.whatsapp;
  const reserva = !!d.reserva && wa;
  const secciones = ordenSecciones(nicho);
  const enNav = { sobre: !!d.textos.sobre_texto, oferta: true, galeria: galeria.length > 0, recorrido: escenas.length > 0, modelos: false, escena: false, spline: false, reserva, visita: true };
  const nav = secciones.filter((id) => enNav[id]).map((id) => ({ id, clave: motor.uiClave("nav." + id), texto: ui["nav." + id][principal] }));
  const redes = [["instagram", "Instagram", "ig"], ["facebook", "Facebook", "fb"], ["tiktok", "TikTok", "tt"]].filter(([r]) => k[r]).map(([r, nombre, icono]) => ({ url: k[r], nombre, icono }));

  const porIdioma = (fn) => Object.fromEntries(idiomas.map((l) => [l, fn(l)]));
  const banner = porIdioma((l) => ui.banner[l].replace("{b}", d.nombre));
  const titulo = porIdioma((l) => `${d.nombre} | ${esIdiomas(d.textos.eslogan) ? d.textos.eslogan[l] : d.textos.eslogan}`);
  const logoHtml = d.logo
    ? img(d.logo, d.nombre).replace(/ loading="lazy"| fetchpriority="high"/, "")
    : `<span class="logo-ic"><svg class="icon" aria-hidden="true"><use href="#d-${nicho.icono}"/></svg></span>${esc(d.nombre)}`;
  const url = `${site}/propuestas/${slug}/`;

  const ctx = {
    d, slug, url, titulo, banner, nav, redes, galeria, categorias, opciones, reservaFoto, sobreFotos: sobreFotos.length ? sobreFotos : null,
    portadaHtml, logoHtml, heroFoto, wa, reserva, hayPrecios, heroVideo, heroMov, heroAnim: !!(heroVideo || heroMov), recorrido, modelos, escena, spline,
    variasCategorias: categorias.length > 1,
    variosIdiomas: idiomas.length > 1,
    idiomaCorto: IDIOMAS_INFO[principal].short,
    htmlLang: IDIOMAS_INFO[principal].html,
    ogImage: `${url}og.jpg`,
    ogLocale: OG_LOCALE[principal],
    ogAlt: `${d.nombre} – ${d.zona}`,
    portadaSrcset, portadaSizes,
    numAcciones: 1 + (wa ? 1 : 0) + (k.telefono ? 1 : 0),
    valoracionTxt: d.valoracion ? d.valoracion.nota.toFixed(1) : "",
    telHref: k.telefono ? String(k.telefono).replace(/[^\d+]/g, "") : "",
    mapaQ: encodeURIComponent(k.mapa),
    favicon: encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="${d.colores.acento}"/><text x="32" y="43" font-family="Georgia,serif" font-size="32" font-weight="700" text-anchor="middle" fill="${lum(d.colores.acento) > 0.4 ? "#111" : "#fff"}">${esc(d.nombre.trim()[0].toUpperCase())}</text></svg>`),
    fuentesUrl: fuentesUrl(d.fuentes || nicho.fuentes),
    css: "",
    scripts: "/*__SCRIPTS__*/"
  };

  // ---------- CSS y JS incrustados (la propuesta no depende de cambios futuros en las plantillas) ----------
  const fuentes = d.fuentes || nicho.fuentes;
  const vars = `:root { --bg: ${d.colores.fondo}; --bg2: ${d.colores.fondo2}; --tx: ${d.colores.texto}; --ac: ${d.colores.acento}; --ac2: ${d.colores.acento2}; --ac-tx: ${lum(d.colores.acento) > 0.4 ? "#111" : "#fff"}; --fh: "${fuentes.titulos}"; --ft: "${fuentes.texto}"; }`;
  ctx.css = [leer("public", "assets", "css", "demo-base.css"), vars, leer("plantillas", "_comun", "base.css"), leer("plantillas", d.nicho, "style.css"), ...(modelos ? [leer("plantillas", "_comun", "modelos.css")] : []), ...(escena ? [leer("plantillas", "_comun", "escena.css")] : []), ...(spline ? [leer("plantillas", "_comun", "spline.css")] : [])].join("\n");

  // Secciones reutilizables: cada nicho elige cuáles y en qué orden (nicho.json → "secciones").
  const parciales = {
    "oferta-items": leer("plantillas", "_comun", `oferta-${nicho.oferta}.html`),
    formulario: leer("plantillas", "_comun", `form-${nicho.formulario}.html`),
    // "modelos", "escena" y "spline" solo entran si hay 3D: así las propuestas sin 3D salen idénticas a antes.
    cuerpo: ["portada", ...secciones.filter((n) => (n !== "modelos" || modelos) && (n !== "escena" || escena) && (n !== "spline" || spline))].map((n) => `{{> ${n}}}`).join("\n\n")
  };
  for (const n of [...SECCIONES, "portada", "anim-btn", "cabecera", "pie", "barra"]) parciales[n] = leer("plantillas", "_comun", "secciones", `${n}.html`);
  const motorPagina = crearMotorConParciales(motor, parciales);
  let html = motorPagina.render(leer("plantillas", "_comun", "pagina.html"), ctx);
  // Fondo alterno según el orden real de las secciones (cambia por nicho y si falta alguna).
  let nSec = 0;
  html = html.replace(/<section class="section(?: section--alt)?" id="/g, () => `<section class="section${nSec++ % 2 ? " section--alt" : ""}" id="`);

  // Textos que usa el JavaScript (no aparecen en el HTML).
  motor.uiClave("cerrar");
  motor.uiClave("form.intro");
  motor.uiClave("mapa");
  for (const key of Object.keys(ui).filter((x) => x.startsWith("val."))) for (const l of idiomas) motor.dict[l][key] = ui[key][l];
  if (recorrido || modelos || escena || spline) motor.uiClave("recorrido.cargando");
  if (recorrido) motor.uiClave("recorrido.error");
  if (modelos) for (const c of ["modelos.ver", "modelos.ar", "modelos.error"]) motor.uiClave(c);
  if (escena) for (const c of ["escena.ver", "escena.ayuda", "modelos.error"]) motor.uiClave(c);
  if (spline) for (const c of ["escena.ver", "spline.ayuda", "modelos.error"]) motor.uiClave(c);

  const config = {
    contact: { whatsapp: k.whatsapp || "", phone: k.telefono || "", email: k.email || "" },
    social: { instagram: k.instagram || "", facebook: k.facebook || "", tiktok: k.tiktok || "" },
    map: { query: k.mapa },
    languages: idiomas.map((l) => ({ code: l, label: IDIOMAS_INFO[l].label, short: IDIOMAS_INFO[l].short }))
  };
  if (recorrido) config.recorrido = {
    vendor: PANNELLUM,
    escenas: escenas.map((s) => ({
      id: s.id, src: media.panoramas.get(s.id).src, yaw: s.yaw || 0,
      puntos: (s.puntos || []).map((p) => ({ yaw: p.yaw, pitch: p.pitch, ir_a: p.ir_a, texto: esIdiomas(p.texto) ? motor.registrar(p.texto) : null, textoPlano: esIdiomas(p.texto) ? null : String(p.texto) }))
    }))
  };
  if (modelos) config.modelos = {
    vendor: MODEL_VIEWER, meshopt: MESHOPT,
    items: listaModelos.map((mo) => ({ src: media.modelos.get(mo.id).src, ar: !!mo.ar, alt: esIdiomas(mo.nombre) ? motor.registrar(mo.nombre) : null, altPlano: esIdiomas(mo.nombre) ? null : String(mo.nombre) }))
  };
  if (escena) config.escena = {
    vendor: THREE_ESCENA, src: media.escena.src,
    vistas: (datosEscena.vistas || []).map((v) => ({ camara: v.camara, objetivo: v.objetivo })),
    puntos: (datosEscena.puntos || []).map((p) => ({ posicion: p.posicion, texto: esIdiomas(p.texto) ? motor.registrar(p.texto) : null, textoPlano: esIdiomas(p.texto) ? null : String(p.texto) }))
  };
  if (spline) config.spline = splineModo === "iframe"
    ? { modo: "iframe", src: datosSpline.url }
    : { modo: "visor", vendor: SPLINE_VIEWER, src: datosSpline.url || media.spline.src };
  const sprite = leer("public", "assets", "js", "demo.js").match(/var SPRITE = ('[\s\S]*?');\n/);
  if (!sprite) throw new Error("no encuentro los iconos (SPRITE) en public/assets/js/demo.js");
  const textos = idiomas.map((l) => `WPM.addStrings(${JSON.stringify(l)}, ${JSON.stringify(motor.dict[l])});`).join("\n");
  const js = [
    `window.WPM_CONFIG = ${JSON.stringify(config)};`,
    leer("public", "assets", "js", "core.js"),
    textos,
    `window.PP_SPRITE = ${sprite[1]};`,
    leer("plantillas", "_comun", "motor.js"),
    ...(modelos ? [leer("plantillas", "_comun", "motor-3d.js")] : []),
    ...(escena ? [leer("plantillas", "_comun", "motor-escena.js")] : []),
    ...(spline ? [leer("plantillas", "_comun", "motor-spline.js")] : [])
  ].join("\n");
  html = html.replace("/*__SCRIPTS__*/", () => js.replace(/<\/script/gi, "<\\/script"));

  // ---------- escribir ----------
  fs.mkdirSync(dirOut, { recursive: true });
  fs.writeFileSync(path.join(dirOut, "index.html"), html);
  fs.writeFileSync(path.join(dirOut, "og.jpg"), await og(fotos.get(ref(f.portada).archivo).buf));
  const qr = qrSvg(url, d.nombre);
  fs.writeFileSync(path.join(dirOut, "qr.svg"), qr);
  fs.writeFileSync(path.join(dirOut, "qr.html"), paginaQr(d, url, qr, nicho.oferta === "lista" ? qrSvg(url + "#oferta", d.nombre) : null));

  // ---------- informe ----------
  if (!k.whatsapp) avisos.push("sin WhatsApp: no hay botón de WhatsApp ni formulario");
  if (!k.email) avisos.push("sin email");
  if (!d.horario) avisos.push("sin horario: la sección de horario no aparece");
  if (!hayPrecios) avisos.push("sin precios en la oferta");
  if (!d.textos.sobre_texto) avisos.push("sin texto 'sobre el negocio': sección quitada");
  if (!galeria.length) avisos.push("sin galería");
  if (d.reserva && !wa) avisos.push("reserva pedida pero sin WhatsApp: formulario quitado");
  return {
    url, dir: dirOut, avisos,
    placeholders: placeholders(d),
    fotos: [...fotos.values()].map((x) => ({ src: x.src, kb: Math.ceil(x.bytes / 1024) })),
    media: [...(media.video ? [media.video.movil, media.video.grande] : []), ...[...media.panoramas.values()].map((x) => ({ src: x.src, kb: x.kb })), ...[...media.modelos.values()].map((x) => ({ src: x.src, kb: x.kb, triangulos: x.triangulos })), ...(media.escena ? [{ src: media.escena.src, kb: media.escena.kb, triangulos: media.escena.triangulos }] : []), ...(media.spline ? [media.spline] : [])],
    bytesHtml: Buffer.byteLength(html)
  };
}

function crearMotorConParciales(motor, parciales) {
  // Sustituye {{> parcial}} (también dentro de otros parciales) y luego rellena con el motor, que guarda las claves de idioma.
  const expandir = (src, nivel = 0) => {
    if (nivel > 5) throw new Error("parciales anidados demasiadas veces");
    return src.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (m, n) => { if (!(n in parciales)) throw new Error(`falta el parcial ${n}`); return expandir(parciales[n], nivel + 1); });
  };
  return { render: (src, ctx) => motor.render(expandir(src), ctx) };
}

// Secciones que puede ordenar cada nicho. La portada va siempre primero; la cabecera, el pie y la barra de acciones, siempre.
export const SECCIONES = ["destacados", "sobre", "oferta", "modelos", "galeria", "recorrido", "escena", "spline", "reserva", "visita"];
export function ordenSecciones(nicho) {
  let lista = nicho.secciones || SECCIONES;
  // El recorrido 360° solo sale si el negocio tiene panorámicas. Si el nicho no dice dónde va: después de la galería (o de la oferta).
  if (!lista.includes("recorrido")) { lista = [...lista]; lista.splice(lista.indexOf(lista.includes("galeria") ? "galeria" : "oferta") + 1, 0, "recorrido"); }
  // Los modelos 3D (solo si hay): justo después de la oferta, porque enseñan una pieza de ella.
  if (!lista.includes("modelos")) { lista = [...lista]; lista.splice(lista.indexOf("oferta") + 1, 0, "modelos"); }
  // La escena 3D (solo si hay): después del recorrido 360°, que a su vez va tras la galería o la oferta.
  if (!lista.includes("escena")) { lista = [...lista]; lista.splice(lista.indexOf("recorrido") + 1, 0, "escena"); }
  // La escena de Spline (solo si hay): justo después de la escena 3D.
  if (!lista.includes("spline")) { lista = [...lista]; lista.splice(lista.indexOf("escena") + 1, 0, "spline"); }
  const malas = lista.filter((n) => !SECCIONES.includes(n));
  if (malas.length) throw new Error(`nicho.json: secciones desconocidas: ${malas.join(", ")} (valen: ${SECCIONES.join(", ")})`);
  for (const n of ["oferta", "visita"]) if (!lista.includes(n)) throw new Error(`nicho.json: falta la sección obligatoria "${n}"`);
  return lista;
}

function fuentesUrl(fu) {
  // Solo los pesos que usan los estilos: menos archivos de fuente que descargar.
  const pesos = (n) => (UNA_SOLA_VARIANTE.includes(n) ? "" : n === fu.texto && n === fu.titulos ? ":wght@400;500;600;700" : n === fu.texto ? ":wght@400;600;700" : ":wght@500;600");
  const fam = (n) => `family=${encodeURIComponent(n).replace(/%20/g, "+")}${pesos(n)}`;
  const lista = [...new Set([fu.titulos, fu.texto])].map(fam).join("&");
  return `https://fonts.googleapis.com/css2?${lista}&display=swap`;
}

function qrSvg(texto, nombre) {
  const sandbox = { module: { exports: {} } };
  vm.runInNewContext(leer("public", "assets", "js", "qr.js"), sandbox);
  return sandbox.module.exports.toSVG(texto, { dark: "#111111", light: "#ffffff", label: `QR ${esc(nombre)}` });
}

function paginaQr(d, url, qr, qrCarta) {
  const tarjeta = (svg, titulo) => `<figure>${svg}<figcaption><b>${esc(titulo)}</b><span>${esc(url.replace(/^https:\/\//, ""))}${titulo.includes("Menu") ? "#oferta" : ""}</span></figcaption></figure>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>QR · ${esc(d.nombre)}</title>
<style>
body { margin: 0; font: 16px/1.4 system-ui, sans-serif; color: #111; background: #fff; display: grid; place-items: center; min-height: 100vh; }
main { display: flex; gap: 40px; flex-wrap: wrap; justify-content: center; padding: 30px; }
figure { margin: 0; width: min(320px, 80vw); text-align: center; }
figure svg { width: 100%; height: auto; display: block; }
figcaption { display: grid; gap: 4px; margin-top: 10px; }
figcaption span { font-size: 13px; color: #555; word-break: break-all; }
p { text-align: center; font-size: 13px; color: #555; }
</style>
</head>
<body>
<main>
${tarjeta(qr, d.nombre)}
${qrCarta ? tarjeta(qrCarta, "Menu · " + d.nombre) : ""}
</main>
<p>Propuesta de diseño de WebsProMakers · no es la web oficial</p>
</body>
</html>
`;
}

// ---------- línea de comandos ----------
const esCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esCli) {
  const slug = process.argv[2];
  if (!slug) {
    console.log("Uso: npm run demo <slug>\n  Lee negocios/<slug>/datos.json y crea public/propuestas/<slug>/\n  Campos de datos.json: negocios/LEEME.md");
    process.exit(1);
  }
  try {
    const r = await generar(slug);
    console.log(`✓ Propuesta generada: ${path.relative(ROOT, r.dir)}/`);
    console.log(`  Enlace (tras el push): ${r.url}`);
    console.log(`  HTML: ${Math.round(r.bytesHtml / 1024)} KB · fotos: ${r.fotos.map((x) => `${x.src} ${x.kb} KB`).join(", ")}`);
    if (r.media.length) console.log(`  Multimedia: ${r.media.map((x) => `${x.src} ${x.kb} KB`).join(", ")}`);
    if (r.placeholders.length) console.log("  Placeholders marcados:\n" + r.placeholders.map((p) => "    - " + p).join("\n"));
    if (r.avisos.length) console.log("  Datos que faltan:\n" + r.avisos.map((a) => "    - " + a).join("\n"));
  } catch (e) {
    if (e instanceof ErrorDatos) {
      console.log(`✗ No se ha generado ${slug}. Corrige negocios/${slug}/datos.json:\n` + e.errores.map((x) => "  - " + x).join("\n"));
    } else console.log("✗ Error: " + (e.stack || e.message));
    process.exitCode = 1;
  }
}
