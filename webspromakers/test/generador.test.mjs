// Tests del generador de propuestas:  npm test
// Usa un negocio ficticio (test/fixtures/negocios/prueba-cafe-ejemplo) y fotos creadas al vuelo.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import sharp from "sharp";
import { generar, ordenSecciones } from "../scripts/demo.mjs";
import { validar } from "../scripts/demo/validar.mjs";
import { MAX_BYTES } from "../scripts/demo/fotos.mjs";

const FIX = path.join(import.meta.dirname, "fixtures", "negocios");
const SLUG = "prueba-cafe-ejemplo";
const base = () => JSON.parse(fs.readFileSync(path.join(FIX, SLUG, "datos.json"), "utf8"));
let tmp;
const leerHtml = (r) => fs.readFileSync(path.join(r.dir, "index.html"), "utf8");
const marcado = (html) => html.slice(0, html.lastIndexOf("<script>"));

// Fotos grandes y con ruido: obligan al generador a comprimir de verdad.
async function crearFotos(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const n of ["portada", "a", "b", "c", "taza"]) {
    const w = 2400, h = 1600, raw = Buffer.alloc(w * h * 3);
    for (let i = 0; i < raw.length; i++) raw[i] = (Math.random() * 255) | 0;
    await sharp(raw, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 92 }).toFile(path.join(dir, n + ".jpg"));
  }
}

function negocio(slug, datos) {
  const dir = path.join(tmp, "negocios", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "datos.json"), JSON.stringify(datos));
  if (!fs.existsSync(path.join(dir, "fotos"))) fs.cpSync(path.join(tmp, "negocios", SLUG, "fotos"), path.join(dir, "fotos"), { recursive: true });
  return { dirNegocios: path.join(tmp, "negocios"), dirSalida: path.join(tmp, "salida") };
}

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wpm-demo-"));
  fs.cpSync(path.join(FIX, SLUG), path.join(tmp, "negocios", SLUG), { recursive: true });
  await crearFotos(path.join(tmp, "negocios", SLUG, "fotos"));
});

test("genera la propuesta con todo lo obligatorio", async () => {
  const r = await generar(SLUG, negocio(SLUG, base()));
  const html = fs.readFileSync(path.join(r.dir, "index.html"), "utf8");
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(html, /<meta property="og:title" content="Café Ejemplo \| Coffee &amp; brunch · Pantai Tengah">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/webspromakers-site\.pages\.dev\/propuestas\/prueba-cafe-ejemplo\/og\.jpg">/);
  assert.match(html, /<meta property="og:description" content="Test proposal/);
  assert.match(html, /Design proposal for Café Ejemplo by WebsProMakers, no commitment – not the official website/);
  assert.match(html, /Test coffee <em>for the generator<\/em>/);
  assert.match(html, /RM 5/);
  assert.match(html, /"whatsapp":"60120000000"/);
  assert.match(html, /tel:\+60120000000/);
  assert.match(html, /data-map-src="https:\/\/www\.google\.com\/maps\?q=Pantai%20Tengah%2C%20Langkawi&amp;output=embed"/);
  // Vista previa de WhatsApp con foto y nombre del negocio.
  for (const re of [/<meta property="og:site_name" content="Café Ejemplo">/, /<meta property="og:image:alt" content="Café Ejemplo – Pantai Tengah">/, /<meta property="og:locale" content="en_US">/, /<meta name="twitter:image" content="https:\/\/[^"]+\/og\.jpg">/]) assert.match(html, re);
  assert.doesNotMatch(html, /\{\{|\}\}/, "no quedan etiquetas de plantilla sin rellenar");
  assert.doesNotMatch(html, /No publicar/, "las notas internas no se publican");
  assert.ok(fs.existsSync(path.join(r.dir, "og.jpg")));
  assert.match(fs.readFileSync(path.join(r.dir, "qr.svg"), "utf8"), /^<svg/);
  assert.match(fs.readFileSync(path.join(r.dir, "qr.html"), "utf8"), /noindex/);
  assert.deepEqual(r.placeholders, ["oferta.categorias[0].items[1]"]);
});

test("fotos en WebP de menos de 200 KB, lazy salvo la primera", async () => {
  const r = await generar(SLUG, negocio(SLUG, base()));
  const html = marcado(leerHtml(r));
  const imgs = [...html.matchAll(/<img [^>]+>/g)].map((m) => m[0]);
  assert.ok(imgs.length >= 5);
  assert.match(imgs[0], /fetchpriority="high"/);
  assert.doesNotMatch(imgs[0], /loading="lazy"/);
  for (const i of imgs.slice(1)) assert.match(i, /loading="lazy"/);
  for (const f of fs.readdirSync(path.join(r.dir, "img"))) {
    assert.match(f, /\.webp$/);
    assert.ok(fs.statSync(path.join(r.dir, "img", f)).size <= MAX_BYTES, `${f} pesa más de 200 KB`);
  }
});

test("todos los textos están en todos los idiomas y el JS de la página arranca", async () => {
  const r = await generar(SLUG, negocio(SLUG, base()));
  const html = leerHtml(r);
  const dict = {};
  for (const m of html.matchAll(/^WPM\.addStrings\("(\w+)", (\{.*\})\);$/gm)) dict[m[1]] = JSON.parse(m[2]);
  assert.deepEqual(Object.keys(dict), ["en", "ms", "zh"]);
  const keys = new Set([...marcado(html).matchAll(/data-i18n(?:-html|-alt|-aria|-title|-content)?="([^"]+)"/g)].map((m) => m[1]));
  for (const k of [...keys, "ui.cerrar", "ui.form.intro", "val.required"]) for (const l of ["en", "ms", "zh"]) assert.ok(typeof dict[l][k] === "string" && dict[l][k], `falta [${l}] ${k}`);
  assert.equal(dict.ms["val.required"], "Sila isi ruangan ini.");

  // El JavaScript incrustado se ejecuta sin errores con un DOM mínimo.
  const js = html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1];
  const el = { setAttribute() {}, getAttribute() { return null; }, addEventListener() {}, classList: { add() {}, toggle() {}, remove() {} } };
  const sb = {
    document: { readyState: "complete", addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, documentElement: { ...el }, body: { ...el, insertAdjacentHTML() {} }, dispatchEvent() {} },
    location: { search: "" }, localStorage: { getItem() { return null; }, setItem() {} }, URLSearchParams, CustomEvent: class {}, matchMedia: () => ({ matches: true }),
    addEventListener() {}, scrollY: 0
  };
  sb.window = sb;
  vm.runInNewContext(js, sb);
  assert.equal(sb.WPM.lang(), "en");
  assert.equal(sb.WPM.t("p.1", "zh"), dict.zh["p.1"]);

  // Con otro idioma (?lang= o guardado), el script de <head> esconde la página hasta que core.js avisa con "wpm:lang".
  const cabeza = html.slice(0, html.indexOf("</head>")).match(/<script>(\(function[\s\S]*?)<\/script>/)[1];
  const probar = (search, guardado) => {
    const clases = new Set(), oyentes = {}, relojes = [];
    const doc = { documentElement: { lang: "en", classList: { add: (c) => clases.add(c), remove: (c) => clases.delete(c) } }, addEventListener: (n, f) => { oyentes[n] = f; } };
    vm.runInNewContext(cabeza, { document: doc, location: { search }, localStorage: { getItem: () => guardado }, URLSearchParams, setTimeout: (f, ms) => relojes.push([f, ms]) });
    return { clases, oyentes, relojes };
  };
  assert.equal(probar("", null).clases.size, 0, "en el idioma principal no se esconde nada");
  assert.equal(probar("?lang=en", "zh").clases.size, 0, "?lang= manda sobre el guardado");
  const zh = probar("", "zh");
  assert.ok(zh.clases.has("idioma-pendiente"), "con chino guardado se espera al idioma");
  zh.oyentes["wpm:lang"]();
  assert.equal(zh.clases.size, 0, "se enseña al ponerse el idioma");
  // Si core.js falla, se enseña a los 2,5 s: con temporizador y con una animación que "reducir movimiento" no quita.
  const roto = probar("?lang=zh", null);
  assert.equal(roto.relojes[0][1], 2500);
  roto.relojes[0][0]();
  assert.equal(roto.clases.size, 0);
  assert.match(html, /html\.idioma-pendiente body \{ visibility: hidden; animation: idioma-ver 0s 2\.5s forwards !important; \}/);
});

test("si falta un idioma en un texto, no genera y dice dónde", async () => {
  const d = base();
  delete d.textos.intro.zh;
  d.oferta.categorias[0].nombre = { en: "Coffee", ms: "Kopi" };
  await assert.rejects(generar("prueba-sin-idioma", negocio("prueba-sin-idioma", d)), (e) => {
    assert.ok(e.errores.includes('textos.intro: falta el texto en "zh"'));
    assert.ok(e.errores.includes('oferta.categorias[0].nombre: falta el texto en "zh"'));
    return true;
  });
});

test("el validador exige inglés, malayo, slug y datos de contacto reales", () => {
  const d = base();
  d.idiomas = ["en", "zh"];
  d.contacto.whatsapp = "+60 12 000";
  d.oferta.categorias[1].items[0].precio = "approx 9";
  const err = validar(d, "CafeMal");
  assert.ok(err.some((x) => x.startsWith("slug:")));
  assert.ok(err.includes('idiomas: falta "ms" (inglés y malayo son obligatorios)'));
  assert.ok(err.some((x) => x.startsWith("contacto.whatsapp:")));
  assert.ok(err.some((x) => x.startsWith("oferta.categorias[1].items[0].precio:")));
});

test("carga rápida: portada para móvil, fuentes sin bloquear y mapa solo al pulsar", async () => {
  const r = await generar(SLUG, negocio(SLUG, base()));
  const html = marcado(leerHtml(r));
  assert.match(html, /<link rel="preload" as="image" imagesrcset="img\/portada-movil\.webp \d+w, img\/portada\.webp \d+w"[^>]*fetchpriority="high">/);
  assert.match(html, /<img srcset="img\/portada-movil\.webp/);
  assert.ok(fs.existsSync(path.join(r.dir, "img", "portada-movil.webp")));
  assert.doesNotMatch(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, ""), /<link rel="stylesheet" href="https:\/\/fonts/, "las fuentes no bloquean el primer pintado");
  assert.doesNotMatch(html, /<iframe/, "el mapa no se carga hasta que se pulsa");
});

test("barra fija con WhatsApp, llamar y cómo llegar; solo los botones con datos", async () => {
  const barra = (html) => html.match(/<nav class="acciones[\s\S]*?<\/nav>/)[0];
  const r = await generar(SLUG, negocio(SLUG, base()));
  const b = barra(marcado(leerHtml(r)));
  assert.match(b, /acciones--3/);
  assert.match(b, /class="acc acc--wa"/);
  assert.match(b, /href="tel:\+60120000000"/);
  assert.match(b, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=/);
  const d = base();
  d.contacto.whatsapp = null;
  delete d.textos.mensaje_whatsapp;
  d.reserva = false;
  const b2 = barra(marcado(leerHtml(await generar("prueba-barra", negocio("prueba-barra", d)))));
  assert.match(b2, /acciones--2/);
  assert.doesNotMatch(b2, /acc--wa/);
});

test("secciones reutilizables: cada nicho elige el orden y no acepta nombres desconocidos", async () => {
  const d = base();
  d.nicho = "hotel";
  const html = marcado(leerHtml(await generar("prueba-orden", negocio("prueba-orden", d))));
  const ids = [...html.matchAll(/<section class="section[^"]*" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ["sobre", "oferta", "galeria", "reserva", "visita"]);
  const alt = [...html.matchAll(/<section class="section( section--alt)?"/g)].map((m) => Boolean(m[1]));
  assert.deepEqual(alt, [false, true, false, true, false], "fondos alternos según el orden");
  assert.throws(() => ordenSecciones({ secciones: ["oferta", "visita", "precios"] }), /secciones desconocidas: precios/);
  assert.throws(() => ordenSecciones({ secciones: ["oferta"] }), /falta la sección obligatoria "visita"/);
});

test("sin WhatsApp no hay botones de WhatsApp ni formulario", async () => {
  const d = base();
  d.contacto.whatsapp = null;
  delete d.textos.mensaje_whatsapp;
  d.reserva = false;
  const r = await generar("prueba-sin-wa", negocio("prueba-sin-wa", d));
  const html = marcado(leerHtml(r));
  assert.doesNotMatch(html, /data-wa=/);
  assert.doesNotMatch(html, /data-wa-form/);
  assert.ok(r.avisos.some((a) => a.startsWith("sin WhatsApp")));
});

test("secciones opcionales sin datos se quitan, no se rellenan", async () => {
  const d = base();
  d.horario = null;
  delete d.textos.sobre_texto;
  delete d.textos.sobre_titulo;
  d.fotos.galeria = null;
  d.fotos.sobre = null;
  const r = await generar("prueba-minima", negocio("prueba-minima", d));
  const html = fs.readFileSync(path.join(r.dir, "index.html"), "utf8");
  assert.doesNotMatch(html, /id="sobre"/);
  assert.doesNotMatch(html, /id="galeria"/);
  assert.doesNotMatch(html, /class="hours"/);
});

test("cada nicho genera su propuesta", async () => {
  for (const nicho of ["restaurant", "hotel", "shop", "tours"]) {
    const d = base();
    d.nicho = nicho;
    const slug = `prueba-${nicho}-ejemplo`;
    const r = await generar(slug, negocio(slug, d));
    const html = fs.readFileSync(path.join(r.dir, "index.html"), "utf8");
    assert.doesNotMatch(html, /\{\{|\}\}/, nicho);
    assert.match(html, /data-wa-form/, nicho);
  }
});

test("contraste de colores insuficiente es un error", async () => {
  const d = base();
  d.colores.texto = "#f3e4cb";
  await assert.rejects(generar("prueba-contraste", negocio("prueba-contraste", d)), (e) => e.errores.some((x) => x.startsWith("colores: texto sobre fondo")));
});

// ---------- multimedia ----------
const FFMPEG = (await import("ffmpeg-static")).default;
const { spawnSync } = await import("node:child_process");

// Vídeo de prueba: 15 s a 1920×1080 con movimiento (obliga a recortar y comprimir).
function crearVideo(f) {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-y", "-f", "lavfi", "-i", "testsrc2=size=1920x1080:rate=30", "-t", "15", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", f], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}
// Panorámica de prueba 2:1 con algo de detalle.
async function crearPano(f, w = 4096, h = 2048, color = { r: 40, g: 120, b: 160 }) {
  const raya = await sharp({ create: { width: w, height: Math.round(h / 8), channels: 3, background: { r: 230, g: 200, b: 120 } } }).png().toBuffer();
  await sharp({ create: { width: w, height: h, channels: 3, background: color } }).composite([{ input: raya, top: Math.round(h / 2), left: 0 }]).jpeg({ quality: 90 }).toFile(f);
}
const ORIGEN = { herramienta: "cliente", ia: false, marca_agua: false };
function conMedia(slug, d) {
  const opts = negocio(slug, d);
  fs.mkdirSync(path.join(opts.dirNegocios, slug, "media"), { recursive: true });
  return opts;
}

// Ancho y alto del vídeo según ffmpeg.
function medidas(f) {
  const m = spawnSync(FFMPEG, ["-hide_banner", "-i", f], { encoding: "utf8" }).stderr.match(/Video:.*?, (\d+)x(\d+)/);
  return [+m[1], +m[2]];
}

test("portada con vídeo: MP4 sin audio para móvil y ordenador, dentro del límite, cargado por JavaScript", async () => {
  const d = base();
  d.multimedia = { portada: { tipo: "video", archivo: "portada.mp4", origen: { herramienta: "hailuo", ia: true, marca_agua: false } } };
  const opts = conMedia("prueba-video", d);
  crearVideo(path.join(opts.dirNegocios, "prueba-video", "media", "portada.mp4"));
  const r = await generar("prueba-video", opts);
  const html = marcado(leerHtml(r));
  const { VIDEO } = await import("../scripts/demo/media.mjs");
  for (const tam of ["movil", "grande"]) {
    const f = path.join(r.dir, "media", `portada-${tam}.mp4`);
    assert.ok(fs.statSync(f).size <= VIDEO[tam].maxBytes, `portada-${tam}.mp4 pesa demasiado`);
    const log = spawnSync(FFMPEG, ["-hide_banner", "-i", f], { encoding: "utf8" }).stderr;
    assert.doesNotMatch(log, /Audio:/, "sin audio");
    const [w, h] = medidas(f);
    // Ordenador: 16:9 a 1280 px. Móvil (nicho cafe, portada partida 4:3,4): recortado a ese formato.
    if (tam === "grande") assert.deepEqual([w, h], [1280, 720]);
    else { assert.ok(w <= VIDEO.movil.ancho && w % 2 === 0, `ancho ${w}`); assert.ok(Math.abs(w / h - 4 / 3.4) < 0.02, `${w}x${h} no es 4:3,4`); }
    const s = log.match(/Duration: 00:00:(\d+)/)[1];
    assert.ok(+s <= VIDEO.maxSegundos);
  }
  assert.match(html, /data-video-movil="media\/portada-movil\.mp4" data-video-grande="media\/portada-grande\.mp4"/);
  assert.doesNotMatch(html, /<video/, "el vídeo no va en el HTML: lo añade el JS tras cargar la página");
  assert.match(html, /<img srcset="[^"]+" sizes="[^"]+" src="img\/portada-movil\.webp"[^>]*fetchpriority="high"/, "la foto sigue siendo la portada (LCP)");
  assert.match(html, /data-anim-btn[^>]*aria-label="Pause animation"/);
  assert.ok(r.avisos.some((a) => /recortado a 12 s/.test(a)));
  // Portada a pantalla completa (restaurant): el vídeo de móvil sale en vertical 9:16.
  d.nicho = "restaurant";
  const r2 = await generar("prueba-video", negocio("prueba-video", d));
  const [w, h] = medidas(path.join(r2.dir, "media", "portada-movil.mp4"));
  assert.ok(w <= VIDEO.movil.ancho && Math.abs(w / h - 9 / 16) < 0.02, `${w}x${h} no es 9:16`);
  assert.deepEqual(medidas(path.join(r2.dir, "media", "portada-grande.mp4")), [1280, 720]);
});

test("portada con movimiento: solo CSS, sin archivos nuevos", async () => {
  const d = base();
  d.multimedia = { portada: { tipo: "movimiento" } };
  const r = await generar("prueba-mov", negocio("prueba-mov", d));
  const html = leerHtml(r);
  assert.match(marcado(html), /class="hero-pic ph hero-pic--mov"/);
  assert.match(html, /@keyframes wpm-kb/);
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.ok(!fs.existsSync(path.join(r.dir, "media")));
});

test("recorrido 360°: panorámicas comprimidas, vista previa y visor solo al pulsar", async () => {
  const d = base();
  d.multimedia = { recorrido: { escenas: [
    { id: "terraza", archivo: "terraza.jpg", titulo: { en: "Terrace", ms: "Teres", zh: "露台" }, yaw: 20, origen: { herramienta: "insta360", ia: false, marca_agua: false },
      puntos: [{ yaw: 90, pitch: -5, ir_a: "sala", texto: { en: "Go inside", ms: "Masuk ke dalam", zh: "进入室内" } }] },
    { id: "sala", archivo: "sala.jpg", titulo: { en: "Dining room", ms: "Ruang makan", zh: "餐厅" }, origen: ORIGEN, puntos: [{ yaw: -90, pitch: 0, ir_a: "terraza", texto: { en: "Terrace", ms: "Teres", zh: "露台" } }] }
  ], subtitulo: { en: "Drag to look around.", ms: "Seret untuk melihat sekeliling.", zh: "拖动查看四周。" } } };
  const opts = conMedia("prueba-360", d);
  await crearPano(path.join(opts.dirNegocios, "prueba-360", "media", "terraza.jpg"), 6000, 3000);
  await crearPano(path.join(opts.dirNegocios, "prueba-360", "media", "sala.jpg"), 4096, 2048, { r: 120, g: 60, b: 40 });
  const r = await generar("prueba-360", opts);
  const full = leerHtml(r), html = marcado(full);
  const { PANO } = await import("../scripts/demo/media.mjs");
  for (const id of ["terraza", "sala"]) {
    const m = await sharp(path.join(r.dir, "media", id + ".jpg")).metadata();
    assert.equal(m.width, 4096);
    assert.equal(m.height, 2048);
    assert.ok(fs.statSync(path.join(r.dir, "media", id + ".jpg")).size <= PANO.maxBytes);
  }
  assert.ok(fs.statSync(path.join(r.dir, "media", "terraza-vista.webp")).size <= MAX_BYTES);
  const ids = [...html.matchAll(/<section class="section[^"]*" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.slice(ids.indexOf("galeria"), ids.indexOf("galeria") + 2), ["galeria", "recorrido"], "va después de la galería");
  assert.match(html, /href="#recorrido"/);
  assert.match(html, /<img src="media\/terraza-vista\.webp"[^>]*loading="lazy"/);
  assert.match(html, /data-pano-escena="terraza" aria-pressed="true"/);
  assert.match(html, /data-pano-escena="sala" aria-pressed="false"/);
  assert.match(html, /<p class="pano-sub">[^<]*Drag to look around\.[^<]*<\/p>|<p class="pano-sub"><[^>]+>Drag to look around\.</, "subtítulo propio");
  assert.doesNotMatch(html, /Real 360° photos of the place/);
  assert.doesNotMatch(full, /<(?:script|link)[^>]+pannellum/, "Pannellum no se carga de entrada");
  assert.match(full, /"ui\.recorrido\.error":"The 360° tour could not open on this device\."/, "aviso traducido sin WebGL (H1)");
  assert.match(full, /"ui\.recorrido\.error":"Lawatan 360° tidak dapat dibuka/);
  const cfg = JSON.parse(full.match(/window\.WPM_CONFIG = (\{.*?\});\n/)[1]);
  assert.equal(cfg.recorrido.vendor, "/vendor/pannellum-2.5.7/");
  assert.deepEqual(cfg.recorrido.escenas.map((e) => [e.id, e.src, e.yaw]), [["terraza", "media/terraza.jpg", 20], ["sala", "media/sala.jpg", 0]]);
  assert.match(cfg.recorrido.escenas[0].puntos[0].texto, /^p\.\d+$/, "el texto del punto se traduce");
  // Gestos sobre el visor: vertical de un dedo baja la página (Pannellum no lo recibe); horizontal, dos dedos o a
  // pantalla completa, mueve la panorámica. Mientras el dedo no se ha movido 6 px, no le llega a Pannellum.
  const oyentes = {}, el = { setAttribute() {}, getAttribute() { return null; }, addEventListener() {}, classList: { add() {}, toggle() {}, remove() {} } };
  const caja = { ...el, innerHTML: "", addEventListener: (n, f, o) => { if (o && o.capture) oyentes[n] = f; } };
  const doc = { readyState: "complete", addEventListener() {}, querySelector: (s) => (s === "[data-pano]" ? caja : null), querySelectorAll() { return []; }, documentElement: { ...el }, body: { ...el, insertAdjacentHTML() {} }, dispatchEvent() {} };
  const sb = { document: doc, location: { search: "" }, localStorage: { getItem() { return null; }, setItem() {} }, URLSearchParams, CustomEvent: class {}, matchMedia: () => ({ matches: true }), addEventListener() {}, scrollY: 0 };
  sb.window = sb;
  vm.runInNewContext(full.match(/<script>\n([\s\S]*?)\n<\/script>/)[1], sb);
  const gesto = (pasos, dedos = 1) => {
    const t = (x, y) => Array.from({ length: dedos }, () => ({ clientX: x, clientY: y }));
    oyentes.touchstart({ touches: t(100, 100) });
    return pasos.map(([x, y]) => { let parada = false; oyentes.touchmove({ touches: t(100 + x, 100 + y), stopPropagation() { parada = true; } }); return parada; });
  };
  assert.deepEqual(gesto([[0, 3], [1, 20], [2, 60]]), [true, true, true], "vertical: baja la página");
  assert.deepEqual(gesto([[3, 0], [20, 1], [60, 2]]), [true, false, false], "horizontal: gira la panorámica");
  assert.deepEqual(gesto([[0, 20]], 2), [false], "dos dedos: zoom");
  doc.fullscreenElement = {};
  assert.deepEqual(gesto([[0, 20]]), [false], "a pantalla completa todo va al visor");
  // Al volver a generar sin multimedia, la carpeta media/ desaparece.
  delete d.multimedia;
  await generar("prueba-360", negocio("prueba-360", d));
  assert.ok(!fs.existsSync(path.join(r.dir, "media")));
});

test("multimedia: no se publica nada con marca de agua ni un 360° inventado con IA", () => {
  const d = base();
  d.multimedia = {
    portada: { tipo: "video", archivo: "../x.mp4", origen: { herramienta: "hailuo", ia: true, marca_agua: true } },
    recorrido: { escenas: [{ id: "uno", archivo: "uno.jpg", titulo: { en: "One", ms: "Satu" }, origen: { herramienta: "skybox", ia: true, marca_agua: false }, puntos: [{ yaw: 300, pitch: 0, ir_a: "dos", texto: { en: "x", ms: "x", zh: "x" } }] }] },
    sonido: true
  };
  d.multimedia.recorrido.titulo = "x";
  d.multimedia.recorrido.subtitulo = { en: "Look", ms: "" };
  const err = validar(d, SLUG).join("\n");
  assert.match(err, /multimedia\.sonido: no existe/);
  assert.match(err, /multimedia\.portada\.archivo: solo el nombre del archivo/);
  assert.match(err, /multimedia\.portada\.origen\.marca_agua: tiene que ser false/);
  assert.match(err, /escenas\[0\]\.origen\.ia: el recorrido 360° tiene que ser del local real/);
  assert.match(err, /escenas\[0\]\.puntos\[0\]\.yaw: número entre -180 y 180/);
  assert.match(err, /escenas\[0\]\.puntos\[0\]\.ir_a: tiene que ser el id de otra escena/);
  assert.match(err, /escenas\[0\]\.titulo: falta el texto en "zh"/);
  assert.match(err, /multimedia\.recorrido\.titulo: no existe \(valen: escenas, subtitulo\)/);
  assert.match(err, /multimedia\.recorrido\.subtitulo: falta el texto en "ms"/);
});

test("multimedia: una panorámica que no es 2:1 no se genera", async () => {
  const d = base();
  d.multimedia = { recorrido: { escenas: [{ id: "mala", archivo: "mala.jpg", titulo: { en: "Bad", ms: "Buruk", zh: "坏" }, origen: ORIGEN }] } };
  const opts = conMedia("prueba-360-mala", d);
  await crearPano(path.join(opts.dirNegocios, "prueba-360-mala", "media", "mala.jpg"), 4000, 3000);
  await assert.rejects(generar("prueba-360-mala", opts), /no es una panorámica 360° equirectangular/);
});

test("multimedia: si una regeneración falla, la media/ publicada no se toca", async () => {
  const d = base();
  d.multimedia = { recorrido: { escenas: [{ id: "sala", archivo: "sala.jpg", titulo: { en: "Room", ms: "Bilik", zh: "房间" }, origen: ORIGEN }] } };
  const opts = conMedia("prueba-360-fallo", d);
  const f = path.join(opts.dirNegocios, "prueba-360-fallo", "media", "sala.jpg");
  await crearPano(f);
  const r = await generar("prueba-360-fallo", opts);
  await crearPano(f, 4000, 3000);
  await assert.rejects(generar("prueba-360-fallo", opts), /no es una panorámica 360°/);
  assert.ok(fs.existsSync(path.join(r.dir, "media", "sala.jpg")));
  assert.ok(!fs.existsSync(path.join(r.dir, "media.nuevo")));
});

// ---------- modelos 3D ----------
const { crearGlb, leerGlb } = await import("./fixtures/glb.mjs");
const { MODELO } = await import("../scripts/demo/limites.mjs");
const PIEZA = (extra = {}) => ({ id: "jarron", archivo: "jarron.glb", poster: "taza.jpg", ar: true, nombre: { en: "Vase", ms: "Pasu", zh: "花瓶" }, origen: { herramienta: "cliente", ia: false, marca_agua: false }, ...extra });

test("modelos 3D: GLB simplificado y comprimido, sección tras la oferta y visor solo al pulsar", async () => {
  const d = base();
  d.multimedia = { modelos: [PIEZA({ descripcion: { en: "Hand made", ms: "Buatan tangan", zh: "手工制作" } })] };
  const opts = conMedia("prueba-3d", d);
  const entrada = path.join(opts.dirNegocios, "prueba-3d", "media", "jarron.glb");
  await crearGlb(entrada); // 160.000 triángulos y textura PNG de 2048 px con ruido
  const r = await generar("prueba-3d", opts);
  const salida = path.join(r.dir, "media", "jarron.glb"), g = leerGlb(salida);
  assert.ok(fs.statSync(salida).size <= MODELO.maxBytes, "dentro del límite");
  assert.ok(fs.statSync(salida).size < fs.statSync(entrada).size / 4, "mucho más ligero que el original");
  assert.ok(g.triangulos <= MODELO.maxTriangulos && g.triangulos > MODELO.maxTriangulos * 0.5, `simplificado sin destrozarlo (${g.triangulos})`);
  assert.ok(g.requeridas.includes("EXT_meshopt_compression"));
  assert.deepEqual(g.imagenes, ["image/webp"]);
  assert.deepEqual(r.media.find((x) => x.src === "media/jarron.glb").triangulos, g.triangulos);
  const full = leerHtml(r), html = marcado(full);
  const ids = [...html.matchAll(/<section class="section[^"]*" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.equal(ids[ids.indexOf("oferta") + 1], "modelos", "va justo después de la oferta");
  assert.doesNotMatch(html, /href="#modelos"/, "no ocupa sitio en el menú");
  assert.match(html, /data-modelo="0"[\s\S]*?<img src="img\/[^"]+\.webp"[^>]*alt="Vase"[^>]*loading="lazy"/, "póster con alt, diferido");
  assert.match(html, /Hand made/);
  assert.doesNotMatch(full, /<model-viewer|<script[^>]+model-viewer/, "model-viewer no se carga de entrada");
  const cfg = JSON.parse(full.match(/window\.WPM_CONFIG = (\{.*?\});\n/)[1]);
  assert.equal(cfg.modelos.vendor, "/vendor/model-viewer-4.4.0/");
  assert.equal(cfg.modelos.meshopt, "/vendor/meshopt-1.3.0/meshopt_decoder.js");
  assert.deepEqual(cfg.modelos.items.map((x) => [x.src, x.ar]), [["media/jarron.glb", true]]);
  assert.match(cfg.modelos.items[0].alt, /^p\.\d+$/, "el alt del visor se traduce");
  assert.match(full, /meshoptDecoderLocation/);
  assert.match(full, /\.m3d-grid/);
  // Zoom con pellizco o Ctrl + rueda, con tope; la rueda sola sigue bajando por la página.
  assert.doesNotMatch(full, /disable-zoom/);
  assert.match(full, /v\.addEventListener\("wheel", function \(e\) \{ if \(!e\.ctrlKey\) e\.stopPropagation\(\); \}, \{ capture: true \}\)/);
  assert.match(full, /"min-field-of-view", "30deg"/);
  for (const v of ["model-viewer-4.4.0/model-viewer.min.js", "meshopt-1.3.0/meshopt_decoder.js"]) assert.ok(fs.existsSync(path.join(import.meta.dirname, "..", "public", "vendor", v)), `falta public/vendor/${v}`);
  // Sin modelos no se añade ni el CSS ni el JS del visor.
  delete d.multimedia;
  const sin = leerHtml(await generar("prueba-3d", negocio("prueba-3d", d)));
  assert.doesNotMatch(sin, /m3d-grid|meshoptDecoderLocation|id="modelos"/);
  assert.ok(!fs.existsSync(path.join(r.dir, "media")));
});

test("modelos 3D: un GLB con Draco se pasa a meshopt; un archivo que no es GLB no se genera", async () => {
  const d = base();
  d.multimedia = { modelos: [PIEZA()] };
  const opts = conMedia("prueba-3d-draco", d);
  const f = path.join(opts.dirNegocios, "prueba-3d-draco", "media", "jarron.glb");
  await crearGlb(f, { anillos: 40, gajos: 80, lado: 256, draco: true });
  assert.ok(leerGlb(f).requeridas.includes("KHR_draco_mesh_compression"));
  const r = await generar("prueba-3d-draco", opts);
  const g = leerGlb(path.join(r.dir, "media", "jarron.glb"));
  assert.ok(!g.requeridas.includes("KHR_draco_mesh_compression"), "el visor no tiene que bajar el decodificador de Draco de fuera");
  assert.ok(g.requeridas.includes("EXT_meshopt_compression"));
  assert.ok(g.triangulos <= 40 * 80 * 2 && g.triangulos >= 40 * 80 * 2 * 0.9, `geometría conservada (${g.triangulos})`);
  fs.writeFileSync(f, "no soy un modelo");
  await assert.rejects(generar("prueba-3d-draco", opts), /jarron\.glb: no es un archivo GLB/);
  assert.ok(fs.existsSync(path.join(r.dir, "media", "jarron.glb")), "si falla, el GLB publicado no se toca");
});

test("modelos 3D: el validador pide GLB, póster, nombre y origen, y como mucho 3", () => {
  const d = base();
  d.multimedia = { modelos: [PIEZA({ archivo: "jarron.obj", poster: undefined, ar: "si", color: "rojo" }), PIEZA(), PIEZA({ id: "b" }), PIEZA({ id: "c", nombre: { en: "C", ms: "" }, origen: undefined })] };
  const err = validar(d, SLUG).join("\n");
  assert.match(err, /multimedia\.modelos: como mucho 3/);
  assert.match(err, /modelos\[0\]\.archivo: formato no admitido \(\.glb\)/);
  assert.match(err, /modelos\[0\]\.poster: obligatorio/);
  assert.match(err, /modelos\[0\]\.ar: true o false/);
  assert.match(err, /modelos\[0\]\.color: no existe/);
  assert.match(err, /modelos\[1\]\.id: "jarron" repetido/);
  assert.match(err, /modelos\[3\]\.origen: obligatorio/);
  assert.match(err, /modelos\[3\]\.nombre: falta el texto en "ms"/);
  d.multimedia = { modelos: [] };
  assert.match(validar(d, SLUG).join("\n"), /multimedia\.modelos: si se pone, lista con al menos un modelo/);
});

// ---------- escena 3D (Three.js) ----------
const ESCENA_OK = () => ({
  archivo: "local.glb", poster: "portada.jpg", origen: { herramienta: "cliente", ia: false, marca_agua: false },
  vistas: [{ nombre: { en: "Overview", ms: "Gambaran", zh: "全景" }, camara: [6, 4, 6], objetivo: [0, 0, 0] }, { nombre: { en: "Bar", ms: "Bar", zh: "吧台" }, camara: [1, 2, 1], objetivo: [-2, 1, -2] }],
  puntos: [{ posicion: [-2, 1.5, -2], texto: { en: "Bar", ms: "Bar", zh: "吧台" } }]
});

test("escena 3D: GLB optimizado, sección tras el recorrido y Three.js solo al pulsar", async () => {
  const d = base();
  d.multimedia = { escena: ESCENA_OK() };
  const opts = conMedia("prueba-escena", d);
  await crearGlb(path.join(opts.dirNegocios, "prueba-escena", "media", "local.glb"), { anillos: 60, gajos: 120, lado: 512 });
  const r = await generar("prueba-escena", opts);
  const g = leerGlb(path.join(r.dir, "media", "escena.glb"));
  assert.ok(g.requeridas.includes("EXT_meshopt_compression"));
  assert.ok(fs.statSync(path.join(r.dir, "media", "escena.glb")).size <= MODELO.maxBytes);
  assert.equal(r.media.find((x) => x.src === "media/escena.glb").triangulos, g.triangulos);
  const full = leerHtml(r), html = marcado(full);
  const ids = [...html.matchAll(/<section class="section[^"]*" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.equal(ids[ids.indexOf("galeria") + 1], "escena", "sin recorrido, va tras la galería");
  assert.doesNotMatch(html, /href="#escena"/, "no ocupa sitio en el menú");
  assert.match(html, /data-escena[\s\S]*?<img src="img\/[^"]+\.webp"[^>]*loading="lazy"/, "foto de la escena, diferida");
  assert.match(html, /data-escena-vista="0" aria-pressed="false">[^]*?Overview/);
  assert.match(html, /data-escena-vista="1"/);
  assert.doesNotMatch(full, /<canvas|<script[^>]+three/, "Three.js no se carga de entrada");
  const cfg = JSON.parse(full.match(/window\.WPM_CONFIG = (\{.*?\});\n/)[1]);
  assert.equal(cfg.escena.vendor, "/vendor/three-0.187.0/escena.min.js");
  assert.equal(cfg.escena.src, "media/escena.glb");
  assert.deepEqual(cfg.escena.vistas[1], { camara: [1, 2, 1], objetivo: [-2, 1, -2] });
  assert.match(cfg.escena.puntos[0].texto, /^p\.\d+$/, "el texto del punto se traduce");
  assert.match(full, /import\(C\.vendor \+/, "Three.js se importa al pulsar");
  assert.match(full, /\.esc-box/);
  assert.match(full, /box\.addEventListener\("wheel", function \(e\) \{ if \(!e\.ctrlKey\) e\.stopPropagation\(\); \}, \{ capture: true \}\)/, "la rueda sola no llega a la escena; con Ctrl, sí");
  assert.ok(fs.existsSync(path.join(import.meta.dirname, "..", "public", "vendor", "three-0.187.0", "escena.min.js")), "falta el paquete de Three.js (npm run vendor:three)");
  // Con recorrido 360°, la escena va justo después.
  assert.deepEqual(ordenSecciones({}).slice(-5), ["recorrido", "escena", "spline", "reserva", "visita"]);
  // Sin escena, no se añade ni el CSS ni el JS.
  delete d.multimedia;
  const sin = leerHtml(await generar("prueba-escena", negocio("prueba-escena", d)));
  assert.doesNotMatch(sin, /esc-box|import\(C\.vendor|id="escena"/);
});

test("escena 3D: el validador pide GLB, póster, vistas y puntos con coordenadas", () => {
  const d = base();
  const s = ESCENA_OK();
  s.archivo = "local.fbx"; delete s.poster; s.luz = true;
  s.vistas.push({ nombre: { en: "X", ms: "X", zh: "X" }, camara: [1, 2], objetivo: [0, "a", 0] });
  s.puntos = Array.from({ length: 9 }, () => ({ posicion: [0, 0, 0], texto: { en: "P", ms: "P", zh: "P" } }));
  s.puntos[0] = { posicion: [0, 0, Infinity] };
  d.multimedia = { escena: s, modelos: [PIEZA({ id: "escena" })] };
  const err = validar(d, SLUG).join("\n");
  assert.match(err, /multimedia\.escena\.archivo: formato no admitido \(\.glb\)/);
  assert.match(err, /multimedia\.escena\.poster: obligatorio/);
  assert.match(err, /multimedia\.escena\.luz: no existe/);
  assert.match(err, /escena\.vistas\[2\]\.camara: obligatoria: \[x, y, z\]/);
  assert.match(err, /escena\.vistas\[2\]\.objetivo: obligatorio/);
  assert.match(err, /multimedia\.escena\.puntos: como mucho 8/);
  assert.match(err, /escena\.puntos\[0\]\.posicion: obligatoria/);
  assert.match(err, /escena\.puntos\[0\]\.texto: obligatorio/);
  assert.match(err, /modelos\[0\]\.id: "escena" está reservado/);
});

// ---------- escena de Spline ----------
const { SPLINE_VIEWER } = await import("../scripts/demo.mjs");
const SPL_URL = "https://prod.spline.design/AbC123-xyz/scene.splinecode";
const SPLINE_OK = (extra = {}) => ({ url: SPL_URL, poster: "portada.jpg", origen: { herramienta: "spline", ia: false, marca_agua: true }, ...extra });

test("Spline (visor): sección tras la escena, nada de Spline en el HTML y el visor fijado a una versión", async () => {
  const d = base();
  d.multimedia = { spline: SPLINE_OK({ titulo: { en: "Our terrace", ms: "Teres kami", zh: "露台" } }) };
  const r = await generar("prueba-spline", negocio("prueba-spline", d));
  const full = leerHtml(r), html = marcado(full);
  const ids = [...html.matchAll(/<section class="section[^"]*" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.equal(ids[ids.indexOf("galeria") + 1], "spline", "sin recorrido ni escena, va tras la galería");
  assert.doesNotMatch(html, /href="#spline"/, "no ocupa sitio en el menú");
  assert.match(html, /data-spline[\s\S]*?<img src="img\/[^"]+\.webp"[^>]*loading="lazy"/, "foto de la escena, diferida");
  assert.match(html, /Our terrace/);
  assert.doesNotMatch(html, /<spline-viewer|<iframe[^>]+spline|<script[^>]+spline/, "Spline no se carga de entrada");
  const cfg = JSON.parse(full.match(/window\.WPM_CONFIG = (\{.*?\});\n/)[1]);
  assert.deepEqual(cfg.spline, { modo: "visor", vendor: SPLINE_VIEWER, src: SPL_URL });
  assert.match(SPLINE_VIEWER, /^https:\/\/cdn\.spline\.design\/@splinetool\/viewer@\d+\.\d+\.\d+\/build\/spline-viewer\.webgl\.js$/);
  assert.match(full, /import\(C\.vendor \+/, "el visor se importa al pulsar");
  assert.match(full, /method: "HEAD"/, "se comprueba que la escena existe");
  assert.match(full, /\.spl-box/);
  assert.ok(r.avisos.some((a) => /logo de Spline/.test(a)), "avisa del logo del plan gratuito");
  assert.ok(!fs.existsSync(path.join(r.dir, "media")), "con URL no se copia nada a media/");
  // Sin Spline, ni el CSS ni el JS.
  delete d.multimedia;
  const sin = leerHtml(await generar("prueba-spline", negocio("prueba-spline", d)));
  assert.doesNotMatch(sin, /spl-box|data-spline|id="spline"/);
});

test("Spline (Public URL): iframe al pulsar, con aviso", async () => {
  const d = base();
  d.multimedia = { spline: SPLINE_OK({ url: "https://my.spline.design/terraza-0123abc/", origen: { herramienta: "spline", ia: false, marca_agua: false } }) };
  const r = await generar("prueba-spline-iframe", negocio("prueba-spline-iframe", d));
  const full = leerHtml(r);
  const cfg = JSON.parse(full.match(/window\.WPM_CONFIG = (\{.*?\});\n/)[1]);
  assert.deepEqual(cfg.spline, { modo: "iframe", src: "https://my.spline.design/terraza-0123abc/" });
  assert.doesNotMatch(marcado(full), /<iframe[^>]+spline/);
  assert.ok(r.avisos.some((a) => /iframe/.test(a)));
  assert.ok(!r.avisos.some((a) => /logo de Spline/.test(a)), "sin logo, sin aviso de logo");
});

test("Spline (.splinecode en media/): se copia y se mira el peso", async () => {
  const d = base();
  d.multimedia = { spline: SPLINE_OK({ url: undefined, archivo: "terraza.splinecode" }) };
  delete d.multimedia.spline.url;
  const opts = conMedia("prueba-spline-local", d);
  const f = path.join(opts.dirNegocios, "prueba-spline-local", "media", "terraza.splinecode");
  fs.writeFileSync(f, Buffer.alloc(4096, 7));
  const r = await generar("prueba-spline-local", opts);
  assert.equal(fs.statSync(path.join(r.dir, "media", "escena.splinecode")).size, 4096);
  const cfg = JSON.parse(leerHtml(r).match(/window\.WPM_CONFIG = (\{.*?\});\n/)[1]);
  assert.equal(cfg.spline.src, "media/escena.splinecode");
  assert.ok(r.media.some((x) => x.src === "media/escena.splinecode" && x.kb === 4));
  fs.writeFileSync(f, Buffer.alloc(3.1 * 1024 * 1024, 7));
  await assert.rejects(generar("prueba-spline-local", opts), /terraza\.splinecode: pesa \d+ KB \(máximo 3072 KB/);
  assert.equal(fs.statSync(path.join(r.dir, "media", "escena.splinecode")).size, 4096, "si falla, la media/ publicada no se toca");
});

test("Spline: el validador pide una URL de Spline o un .splinecode, póster y origen", () => {
  const d = base();
  const mal = (spline) => { d.multimedia = { spline }; return validar(d, SLUG).join("\n"); };
  assert.match(mal(SPLINE_OK({ archivo: "x.splinecode" })), /multimedia\.spline: hace falta "url" .* o "archivo"/);
  assert.match(mal({ poster: "portada.jpg", origen: SPLINE_OK().origen }), /multimedia\.spline: hace falta "url"/);
  for (const url of ["http://prod.spline.design/AbC/scene.splinecode", "https://evil.example/scene.splinecode", "https://prod.spline.design/AbC/scene.splinecode?x=1", "https://my.spline.design/a/b/"])
    assert.match(mal(SPLINE_OK({ url })), /multimedia\.spline\.url: tiene que ser https:\/\/prod\.spline\.design/, url);
  assert.match(mal(SPLINE_OK({ url: undefined, archivo: "../x.splinecode" })), /multimedia\.spline\.archivo: solo el nombre/);
  assert.match(mal(SPLINE_OK({ url: undefined, archivo: "x.glb" })), /multimedia\.spline\.archivo: formato no admitido \(\.splinecode\)/);
  let err = mal(SPLINE_OK({ poster: undefined, color: 1, origen: { herramienta: "spline", ia: false } }));
  assert.match(err, /multimedia\.spline\.poster: obligatorio/);
  assert.match(err, /multimedia\.spline\.color: no existe/);
  assert.match(err, /multimedia\.spline\.origen\.marca_agua: obligatorio: true si la escena lleva el logo/);
  assert.equal(mal(SPLINE_OK()), "", "el logo del plan gratuito se admite");
  assert.equal(mal(SPLINE_OK({ url: "https://my.spline.design/terraza-0123abc" })), "");
});
