// Comprobación rápida antes de publicar:  npm run check
// - Cada texto con data-i18n tiene traducción en los idiomas de esa página
//   (data-langs o WPM_CONFIG.languages; la web principal y las demos: ms, es, zh)
// - Lee tanto los scripts enlazados como los incrustados en la página
// - Los archivos enlazados (src/href locales) existen
// - Las fotos usadas (data-photo) existen en photos.js o en las fotos de la propia página
// - Propuestas (todas): noindex, banner de propuesta, Open Graph (og:title, og:description,
//   og:image con URL https), fotos WebP locales < 200 KB y enlaces de WhatsApp que funcionen
//   (wa.me/<número internacional>, sin botones de demo ni botones sin número).
//   En las generadas (propuestas/<slug>/), además: viewport, lazy, barra de acciones y mapa al pulsar,
//   y si llevan multimedia: vídeo de portada MP4 dentro del límite de peso y recorrido 360° con
//   Pannellum alojado en public/vendor/ y panorámicas JPEG dentro del límite.
// Si hay algún problema, termina con error (exit 1).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { VIDEO, PANO, MODELO, SPLINE } from "./demo/limites.mjs";

const ROOT = process.env.CHECK_ROOT ? path.resolve(process.env.CHECK_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const SITE = "https://webspromakers-site.pages.dev/";
const LANGS_WEB = ["ms", "es", "zh"];
const MAX_FOTO = 200 * 1024;
let problems = 0;
const warn = (m) => { problems++; console.log("  ✗ " + m); };

function walk(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]); }
const pages = walk(ROOT).filter((f) => f.endsWith(".html") && !f.endsWith("404.html"));
const photosSrc = fs.readFileSync(path.join(ROOT, "assets/js/photos.js"), "utf8");
const photoKeys = new Set([...photosSrc.matchAll(/"([a-z0-9-]+)":\s*"/g)].map((m) => m[1]));
const SKIP = ["core.js", "site.js", "qr.js", "config.js", "photos.js"];

// Número de WhatsApp válido para wa.me: solo cifras, con prefijo de país y sin 0 delante (ej. 60123456789).
const numeroWaValido = (n) => /^[1-9]\d{9,14}$/.test(String(n || ""));

// Comprueba los enlaces de WhatsApp de una propuesta. Devuelve la lista de problemas.
function problemasWhatsApp(markup, numeroConfig) {
  const out = [];
  for (const m of markup.matchAll(/href="(https?:\/\/(?:wa\.me|api\.whatsapp\.com)[^"]*)"/g)) {
    const u = m[1].replace(/&amp;/g, "&");
    const num = (u.match(/wa\.me\/([^?/#]*)/) || u.match(/[?&]phone=([^&#]*)/) || [])[1];
    if (!numeroWaValido(num)) out.push(`enlace de WhatsApp sin número válido: ${m[1]} (usa wa.me/<prefijo país + número>, solo cifras)`);
    const texto = (u.match(/[?&]text=([^&#]*)/) || [])[1];
    if (texto) { try { decodeURIComponent(texto); } catch { out.push(`enlace de WhatsApp con el texto mal codificado: ${m[1]}`); } }
  }
  if (/\sdata-demo="wa"/.test(markup)) out.push('botón de WhatsApp de demo (data-demo="wa"): abre un aviso, no WhatsApp');
  if (/\sdata-wa(?:-form)?[\s=>]/.test(markup) && !numeroWaValido(numeroConfig)) out.push(`botones de WhatsApp sin número válido en WPM_CONFIG.contact.whatsapp ("${numeroConfig || ""}"): no abren WhatsApp`);
  return out;
}

// Fotos de una propuesta: todas locales, en WebP y de menos de 200 KB. Devuelve la lista de problemas.
function problemasFotos(html, markup, resolve) {
  const out = new Set(), refs = new Set();
  for (const m of markup.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)) refs.add(m[1]);
  for (const m of markup.matchAll(/\s(?:srcset|imagesrcset)="([^"]+)"/g)) for (const c of m[1].split(",")) refs.add(c.trim().split(/\s+/)[0]);
  for (const m of html.matchAll(/url\(\s*['"]?([^'")]+\.(?:jpe?g|png|gif|webp|avif)(?:\?[^'")]*)?)['"]?\s*\)/gi)) refs.add(m[1]);
  if (/\sdata-photo="/.test(markup)) out.add("fotos cargadas desde fuera (data-photo → Unsplash): tienen que ser WebP locales");
  for (const r of refs) {
    if (!r || r.startsWith("data:")) continue;
    if (/^https?:/.test(r)) { out.add(`foto externa: ${r.slice(0, 80)} (tiene que ser un WebP local)`); continue; }
    if (!/\.webp$/i.test(r.split("?")[0])) out.add(`foto que no es WebP: ${r}`);
    const f = resolve(r.split("?")[0]);
    if (fs.existsSync(f) && fs.statSync(f).size > MAX_FOTO) out.add(`foto de más de 200 KB: ${r} (${Math.round(fs.statSync(f).size / 1024)} KB)`);
  }
  return [...out];
}

// Multimedia de una propuesta generada (vídeo de portada y recorrido 360°). Devuelve la lista de problemas.
function problemasMultimedia(markup, cfg, resolve) {
  const out = [];
  const kb = (n) => Math.round(n / 1024);
  const archivo = (ruta, ext, max, que) => {
    if (!new RegExp(`\\.(${ext})$`, "i").test(ruta)) return out.push(`${que} con formato no admitido: ${ruta} (${ext.replace("|", ", ")})`);
    const f = resolve(ruta);
    if (!fs.existsSync(f)) return out.push(`falta ${que}: ${ruta}`);
    if (fs.statSync(f).size > max) out.push(`${que} de más de ${kb(max)} KB: ${ruta} (${kb(fs.statSync(f).size)} KB)`);
  };
  for (const m of markup.matchAll(/\sdata-video-(movil|grande)="([^"]+)"/g)) archivo(m[2], "mp4", VIDEO[m[1]].maxBytes, `vídeo de portada (${m[1]})`);
  if (/<video\b/.test(markup)) out.push("vídeo en el HTML: el de portada lo pone el JavaScript después de cargar la página (vuelve a generarla)");
  const r = cfg && cfg.recorrido;
  if (r) {
    for (const f of ["pannellum.js", "pannellum.css"]) if (!fs.existsSync(resolve(r.vendor + f))) out.push(`falta ${r.vendor}${f} (visor 360°): tiene que estar en public/vendor/`);
    for (const e of r.escenas || []) archivo(e.src, "jpe?g", PANO.maxBytes, `panorámica 360° (${e.id})`);
  }
  if (/<script[^>]+three|<canvas\b/.test(markup)) out.push("escena 3D en el HTML: Three.js y el lienzo los pone el JavaScript al pulsar (vuelve a generarla)");
  const es = cfg && cfg.escena;
  if (es) {
    if (!fs.existsSync(resolve(es.vendor))) out.push(`falta ${es.vendor} (escena 3D): npm run vendor:three`);
    glb(es.src, "escena 3D");
  }
  if (/<spline-viewer\b|spline-viewer[\w.-]*\.js"|<iframe[^>]+spline\.design/.test(markup)) out.push("escena de Spline en el HTML: el visor o el iframe los pone el JavaScript al pulsar (vuelve a generarla)");
  const sp = cfg && cfg.spline;
  if (sp) {
    if (!["iframe", "visor"].includes(sp.modo)) out.push(`escena de Spline con un modo desconocido: ${String(sp.modo).slice(0, 20)} (vuelve a generarla)`);
    else if (sp.modo === "iframe" ? !SPLINE.iframe.test(sp.src) : !(SPLINE.visor.test(sp.src) || /^media\/[\w-]+\.splinecode$/.test(sp.src))) out.push(`escena de Spline con una URL que no es de Spline: ${String(sp.src).slice(0, 80)}`);
    if (sp.modo === "visor" && !/^https:\/\/cdn\.spline\.design\/@splinetool\/viewer@\d+\.\d+\.\d+\//.test(sp.vendor || "")) out.push("visor de Spline sin versión fija (una versión nueva podría romper la propuesta): vuelve a generarla");
    if (/^media\//.test(sp.src)) archivo(sp.src, "splinecode", SPLINE.maxBytes, "escena de Spline");
  }
  if (/<model-viewer\b|model-viewer[\w.-]*\.js"/.test(markup)) out.push("visor 3D en el HTML: model-viewer lo carga el JavaScript al pulsar (vuelve a generarla)");
  const mo = cfg && cfg.modelos;
  if (mo) {
    for (const f of [mo.vendor + "model-viewer.min.js", mo.meshopt]) if (!fs.existsSync(resolve(f))) out.push(`falta ${f} (visor 3D): tiene que estar en public/vendor/`);
    for (const it of mo.items || []) glb(it.src, "modelo 3D");
  }
  return out;
  // GLB: peso, que sea un GLB y que no exija decodificadores que el visor tendría que bajar de fuera.
  function glb(src, que) {
    archivo(src, "glb", MODELO.maxBytes, que);
    const f = resolve(src);
    if (!/\.glb$/i.test(src) || !fs.existsSync(f)) return;
    const ext = extensionesGlb(f);
    if (!ext) out.push(`${que} que no es un GLB válido: ${src}`);
    else for (const x of ["KHR_draco_mesh_compression", "KHR_texture_basisu"]) if (ext.includes(x)) out.push(`${que} con ${x}: el visor tendría que bajar su decodificador de fuera (vuelve a generarla)`);
  }
}

// Extensiones que exige un GLB (cabecera JSON). null si no es un GLB.
function extensionesGlb(f) {
  try {
    const b = fs.readFileSync(f);
    if (b.toString("ascii", 0, 4) !== "glTF" || b.readUInt32LE(16) !== 0x4e4f534a) return null;
    const j = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
    return j.extensionsRequired || [];
  } catch { return null; }
}

// Entorno mínimo para ejecutar los scripts de la página y recoger sus textos.
// window.WPM es fijo: si un script (core.js incrustado) intenta sustituirlo, se ignora.
function sandboxFor(dict) {
  const el = () => ({ addEventListener() {}, setAttribute() {}, getAttribute() { return ""; }, insertAdjacentHTML() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} }, style: {} });
  const sb = {
    document: { readyState: "loading", currentScript: null, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return el(); }, createElement: el, documentElement: el(), body: el(), dispatchEvent() {} },
    location: { search: "", href: "" }, localStorage: { getItem() { return null; }, setItem() {} }, URLSearchParams, CustomEvent: class {},
    matchMedia: () => ({ matches: false }), addEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, navigator: {}
  };
  sb.window = sb;
  const WPM = { addStrings: (l, o) => { dict[l] = Object.assign(dict[l] || {}, o); }, $all: () => [], t: (k) => k, lang: () => "en", boot() {}, apply() {}, loadPhotos() {}, liveValidate() {}, validateForm() { return true; }, formData() { return {}; }, waLink: () => "", toast() {}, config: {} };
  Object.defineProperty(sb, "WPM", { get: () => WPM, set() {}, enumerable: true });
  sb.DEMO = { onRender() {}, L: (o) => o, esc: (s) => s, modal() {}, rebindForms() {} };
  return sb;
}

for (const page of pages) {
  const rel = path.relative(ROOT, page);
  console.log("• " + rel);
  const html = fs.readFileSync(page, "utf8");
  const dir = path.dirname(page);
  const resolve = (u) => u.startsWith("/") ? path.join(ROOT, u) : path.join(dir, u);
  const dict = {};
  const sandbox = sandboxFor(dict);
  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    const src = (m[1].match(/\ssrc="([^"]+)"/) || [])[1];
    let code = m[2], name = "(en línea)";
    if (src) {
      if (/^https?:/.test(src)) continue;
      const f = resolve(src);
      if (!fs.existsSync(f)) { warn("falta el script " + src); continue; }
      if (SKIP.includes(path.basename(f))) continue;
      code = fs.readFileSync(f, "utf8"); name = src;
    }
    try { vm.runInNewContext(code, sandbox); } catch (e) { if (process.env.DEBUG) console.log("   (script " + name + ": " + e.message + ")"); }
  }
  const declared = (html.match(/data-langs="([^"]+)"/) || [])[1];
  const cfgLangs = (sandbox.WPM_CONFIG && Array.isArray(sandbox.WPM_CONFIG.languages) && sandbox.WPM_CONFIG.languages.map((l) => l.code)) || null;
  const langs = (declared ? declared.split(",").map((s) => s.trim()) : cfgLangs || LANGS_WEB).filter((l) => l !== "en");
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, "");
  // Una clave de API nunca va en la web (las de Meshy empiezan por msy_). Se mira el HTML entero, scripts incluidos.
  if (/\bmsy_[A-Za-z0-9_-]{16,}/.test(html)) warn("posible clave de Meshy (msy_…) en la página: quítala y revócala en meshy.ai");
  const keys = new Set([...markup.matchAll(/data-i18n(?:-html|-ph|-aria|-alt|-title|-content)?="([^"]+)"/g)].map((m) => m[1]));
  if (process.env.DEBUG) console.log("   idiomas:", langs.join(","), "claves:", keys.size);
  for (const k of keys) for (const l of langs) if (!(dict[l] && k in dict[l])) warn(`sin traducción [${l}] ${k}`);

  // archivos locales
  for (const m of markup.matchAll(/(?:src|href)="([^"#:]+)"/g)) {
    const u = m[1].split("?")[0];
    if (!u || u.startsWith("//")) continue;
    let f = resolve(u);
    if (u.endsWith("/")) f = path.join(f, "index.html");
    if (!fs.existsSync(f)) warn("enlace roto: " + m[1]);
  }

  // fotos por clave (photos.js + las fotos definidas en la propia página)
  const pageKeys = new Set([...photoKeys, ...Object.keys(sandbox.WPM_PHOTOS || {}), ...Object.keys(sandbox.PP_FOTOS || {})]);
  for (const m of markup.matchAll(/data-photo="([a-z0-9-]+)"/g)) if (!pageKeys.has(m[1])) warn("foto no definida: " + m[1]);

  // propuestas
  const relU = rel.split(path.sep).join("/");
  if (relU.startsWith("propuestas/")) {
    const generada = /^propuestas\/[^/]+\/index\.html$/.test(relU);
    const qrImpresion = /^propuestas\/[^/]+\/qr\.html$/.test(relU); // hoja con el QR para enseñar en persona: no se comparte por WhatsApp
    if (!/<meta name="robots" content="noindex/.test(html)) warn("propuesta sin meta robots noindex");
    if (!qrImpresion) {
      if (!/class="demo-banner"/.test(html)) warn("propuesta sin banner de 'no es la web oficial'");
      for (const p of ["og:title", "og:description", "og:image"]) if (!new RegExp(`<meta property="${p}" content="[^"]+">`).test(html)) warn(`propuesta sin ${p} (vista previa de WhatsApp)`);
      const ogImg = (html.match(/<meta property="og:image" content="([^"]+)">/) || [])[1];
      if (ogImg && !/^https:\/\//.test(ogImg)) warn(`og:image tiene que ser una URL completa https:// (WhatsApp no lee rutas relativas): ${ogImg}`);
      if (ogImg && ogImg.startsWith(SITE) && !fs.existsSync(path.join(ROOT, ogImg.slice(SITE.length).split("?")[0]))) warn(`falta la imagen de og:image: ${ogImg}`);
      problemasFotos(html, markup, resolve).forEach(warn);
      problemasWhatsApp(markup, ((sandbox.WPM_CONFIG || {}).contact || {}).whatsapp).forEach(warn);
    }
    if (generada) {
      if (!/<meta name="viewport" content="width=device-width/.test(html)) warn("propuesta sin viewport de móvil (width=device-width)");
      [...markup.matchAll(/<img [^>]*src="([^"]+)"[^>]*>/g)].forEach((m, i) => { if (i > 0 && !/loading="lazy"/.test(m[0])) warn(`foto sin loading="lazy": ${m[1]}`); });
      if (!/^<!DOCTYPE html>\n<!-- Generado con: npm run demo /.test(html)) warn("propuesta hecha a mano: se crean siempre con npm run demo <slug>");
      else {
        if (!/<meta property="og:image:alt" content="[^"]+">/.test(html)) warn("propuesta sin og:image:alt (vista previa de WhatsApp): vuelve a generarla");
        if (!/<nav class="acciones/.test(markup)) warn("propuesta sin barra de WhatsApp/llamar/cómo llegar: vuelve a generarla");
        if (/<iframe/.test(markup)) warn("mapa cargado de entrada: debe cargarse al pulsar (vuelve a generarla)");
        problemasMultimedia(markup, sandbox.WPM_CONFIG, resolve).forEach(warn);
      }
    }
  }
}
// fotos usadas dentro de los scripts de las demos
for (const f of walk(ROOT).filter((f) => f.endsWith(".js"))) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(/photo:\s*"([a-z0-9-]+)"/g)) if (!photoKeys.has(m[1])) warn(`${path.relative(ROOT, f)}: foto no definida ${m[1]}`);
}
console.log(problems ? `\n${problems} problema(s) encontrados.` : "\n✓ Todo correcto.");
process.exitCode = problems ? 1 : 0;
