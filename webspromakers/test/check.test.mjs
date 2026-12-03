// Tests de npm run check (scripts/check.mjs) sobre una carpeta public/ de prueba.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
import { generar } from "../scripts/demo.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const SLUG = "prueba-cafe-ejemplo";
let pub, html0;

function check() {
  const r = spawnSync(process.execPath, [path.join(RAIZ, "scripts", "check.mjs")], { env: { ...process.env, CHECK_ROOT: pub }, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}
const pagina = () => path.join(pub, "propuestas", SLUG, "index.html");
function conCambio(fn, esperado) {
  fs.writeFileSync(pagina(), fn(html0));
  const r = check();
  fs.writeFileSync(pagina(), html0);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, esperado);
}

before(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wpm-check-"));
  pub = path.join(tmp, "public");
  fs.mkdirSync(path.join(pub, "assets", "js"), { recursive: true });
  fs.copyFileSync(path.join(RAIZ, "public", "assets", "js", "photos.js"), path.join(pub, "assets", "js", "photos.js"));
  const neg = path.join(tmp, "negocios");
  fs.cpSync(path.join(RAIZ, "test", "fixtures", "negocios", SLUG), path.join(neg, SLUG), { recursive: true });
  fs.mkdirSync(path.join(neg, SLUG, "fotos"), { recursive: true });
  for (const n of ["portada", "a", "b", "c", "taza"]) await sharp({ create: { width: 1600, height: 1000, channels: 3, background: { r: 180, g: 120, b: 80 } } }).jpeg().toFile(path.join(neg, SLUG, "fotos", n + ".jpg"));
  await generar(SLUG, { dirNegocios: neg, dirSalida: path.join(pub, "propuestas") });
  html0 = fs.readFileSync(pagina(), "utf8");
});

test("una propuesta generada pasa el check", () => {
  const r = check();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Todo correcto/);
});

test("falla sin noindex", () => conCambio((h) => h.replace(/<meta name="robots"[^>]*>/, ""), /sin meta robots noindex/));

test("falla sin etiquetas Open Graph o con og:image relativa", () => {
  conCambio((h) => h.replace(/<meta property="og:title"[^>]*>/, ""), /sin og:title/);
  conCambio((h) => h.replace(/<meta property="og:description"[^>]*>/, ""), /sin og:description/);
  conCambio((h) => h.replace(/<meta property="og:image" [^>]*>/, ""), /sin og:image/);
  conCambio((h) => h.replace(/(<meta property="og:image" content=")[^"]+/, "$1og.jpg"), /og:image tiene que ser una URL completa/);
});

test("falla sin banner de propuesta", () => conCambio((h) => h.replace('class="demo-banner"', 'class="otro"'), /sin banner/));

test("falla con fotos que no son WebP locales de menos de 200 KB", () => {
  conCambio((h) => h.replace("</main>", '<img src="img/foto.jpg" alt="" loading="lazy"></main>'), /foto que no es WebP: img\/foto\.jpg/);
  conCambio((h) => h.replace("</main>", '<img src="https://images.unsplash.com/photo-1?w=900" alt="" loading="lazy"></main>'), /foto externa/);
  conCambio((h) => h.replace("</main>", '<img data-photo="cafe-hero" alt=""></main>'), /fotos cargadas desde fuera/);
  const grande = path.join(pub, "propuestas", SLUG, "img", "grande.webp");
  fs.writeFileSync(grande, Buffer.alloc(210 * 1024));
  conCambio((h) => h.replace("</main>", '<img src="img/grande.webp" alt="" loading="lazy"></main>'), /foto de más de 200 KB: img\/grande\.webp/);
  fs.rmSync(grande);
});

test("falla con enlaces de WhatsApp que no funcionan", () => {
  conCambio((h) => h.replace("</main>", '<a href="https://wa.me/012345">x</a></main>'), /enlace de WhatsApp sin número válido/);
  conCambio((h) => h.replace("</main>", '<a href="https://wa.me/+60 12-345 6789">x</a></main>'), /enlace de WhatsApp sin número válido/);
  conCambio((h) => h.replace("</main>", '<a href="https://wa.me/60123456789?text=%E0%A4%A">x</a></main>'), /texto mal codificado/);
  conCambio((h) => h.replace("</main>", '<button data-demo="wa">x</button></main>'), /botón de WhatsApp de demo/);
  conCambio((h) => h.replace('"whatsapp":"60120000000"', '"whatsapp":""'), /botones de WhatsApp sin número válido/);
});
