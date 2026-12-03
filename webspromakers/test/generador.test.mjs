// Tests del generador de propuestas:  npm test
// Usa un negocio ficticio (test/fixtures/negocios/prueba-cafe-ejemplo) y fotos creadas al vuelo.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import sharp from "sharp";
import { generar } from "../scripts/demo.mjs";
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
  assert.match(html, /data-map="Pantai Tengah, Langkawi"/);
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
