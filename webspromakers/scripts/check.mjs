// Comprobación rápida antes de publicar:  npm run check
// - Cada texto con data-i18n tiene traducción en los idiomas de esa página
//   (data-langs o WPM_CONFIG.languages; la web principal y las demos: ms, es, zh)
// - Lee tanto los scripts enlazados como los incrustados en la página
// - Los archivos enlazados (src/href locales) existen
// - Las fotos usadas (data-photo) existen en photos.js o en las fotos de la propia página
// - Propuestas: noindex, banner de propuesta y, en las generadas (propuestas/<slug>/),
//   vista previa de WhatsApp (og:*), viewport de móvil, fotos WebP < 200 KB, barra de acciones y mapa al pulsar
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const LANGS_WEB = ["ms", "es", "zh"];
const MAX_FOTO = 200 * 1024;
let problems = 0;
const warn = (m) => { problems++; console.log("  ✗ " + m); };

function walk(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]); }
const pages = walk(ROOT).filter((f) => f.endsWith(".html") && !f.endsWith("404.html"));
const photosSrc = fs.readFileSync(path.join(ROOT, "assets/js/photos.js"), "utf8");
const photoKeys = new Set([...photosSrc.matchAll(/"([a-z0-9-]+)":\s*"/g)].map((m) => m[1]));
const SKIP = ["core.js", "site.js", "qr.js", "config.js", "photos.js"];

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
  if (rel.startsWith("propuestas" + path.sep)) {
    if (!/<meta name="robots" content="noindex/.test(html)) warn("propuesta sin meta robots noindex");
    if (path.basename(rel) !== "qr.html" && !/class="demo-banner"/.test(html)) warn("propuesta sin banner de 'no es la web oficial'");
    if (/^propuestas\/[^/]+\/index\.html$/.test(rel.split(path.sep).join("/"))) {
      for (const p of ["og:title", "og:description", "og:image"]) if (!new RegExp(`<meta property="${p}" content="[^"]+">`).test(html)) warn(`propuesta sin ${p} (vista previa de WhatsApp)`);
      if (!/<meta name="viewport" content="width=device-width/.test(html)) warn("propuesta sin viewport de móvil (width=device-width)");
      const imgs = [...markup.matchAll(/<img [^>]*src="([^"]+)"[^>]*>/g)];
      imgs.forEach((m, i) => {
        if (i > 0 && !/loading="lazy"/.test(m[0])) warn(`foto sin loading="lazy": ${m[1]}`);
        if (/^https?:/.test(m[1])) return;
        if (!/\.webp$/.test(m[1])) warn(`foto que no es WebP: ${m[1]}`);
        const f = resolve(m[1]);
        if (fs.existsSync(f) && fs.statSync(f).size > MAX_FOTO) warn(`foto de más de 200 KB: ${m[1]} (${Math.round(fs.statSync(f).size / 1024)} KB)`);
      });
      if (!/^<!DOCTYPE html>\n<!-- Generado con: npm run demo /.test(html)) warn("propuesta hecha a mano: se crean siempre con npm run demo <slug>");
      else {
        // Solo en las generadas: las propuestas antiguas no se tocan.
        if (!/<meta property="og:image:alt" content="[^"]+">/.test(html)) warn("propuesta sin og:image:alt (vista previa de WhatsApp): vuelve a generarla");
        if (!/<nav class="acciones/.test(markup)) warn("propuesta sin barra de WhatsApp/llamar/cómo llegar: vuelve a generarla");
        if (/<iframe/.test(markup)) warn("mapa cargado de entrada: debe cargarse al pulsar (vuelve a generarla)");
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
