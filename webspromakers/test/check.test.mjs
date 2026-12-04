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

test("multimedia: pasa con vídeo y 360° correctos; falla sin visor o con vídeo pesado", async () => {
  const { spawnSync: run } = await import("node:child_process");
  const FFMPEG = (await import("ffmpeg-static")).default;
  const neg = path.join(path.dirname(pub), "negocios"), slug = "prueba-multimedia";
  fs.cpSync(path.join(neg, SLUG), path.join(neg, slug), { recursive: true });
  const d = JSON.parse(fs.readFileSync(path.join(neg, slug, "datos.json"), "utf8"));
  const origen = { herramienta: "cliente", ia: false, marca_agua: false };
  d.multimedia = { portada: { tipo: "video", archivo: "p.mp4", origen }, recorrido: { escenas: [{ id: "sala", archivo: "sala.jpg", titulo: { en: "Room", ms: "Bilik", zh: "房间" }, origen }] } };
  fs.writeFileSync(path.join(neg, slug, "datos.json"), JSON.stringify(d));
  fs.mkdirSync(path.join(neg, slug, "media"), { recursive: true });
  assert.equal(run(FFMPEG, ["-y", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30", "-t", "3", "-pix_fmt", "yuv420p", path.join(neg, slug, "media", "p.mp4")]).status, 0);
  await sharp({ create: { width: 4096, height: 2048, channels: 3, background: { r: 90, g: 140, b: 180 } } }).jpeg().toFile(path.join(neg, slug, "media", "sala.jpg"));
  await generar(slug, { dirNegocios: neg, dirSalida: path.join(pub, "propuestas") });
  const vendor = path.join(pub, "vendor");
  fs.cpSync(path.join(RAIZ, "public", "vendor"), vendor, { recursive: true });
  try {
    let r = check();
    assert.equal(r.code, 0, r.out);
    fs.rmSync(vendor, { recursive: true });
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /falta \/vendor\/pannellum-2\.5\.7\/pannellum\.js/);
    fs.cpSync(path.join(RAIZ, "public", "vendor"), vendor, { recursive: true });
    const vid = path.join(pub, "propuestas", slug, "media", "portada-movil.mp4");
    fs.writeFileSync(vid, Buffer.alloc(1.3 * 1024 * 1024));
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /vídeo de portada \(movil\) de más de 1229 KB/);
  } finally {
    fs.rmSync(path.join(pub, "propuestas", slug), { recursive: true, force: true });
    fs.rmSync(vendor, { recursive: true, force: true });
  }
});

test("modelos 3D: pasa con el GLB del generador; falla sin visor, con GLB pesado o con Draco", async () => {
  const { crearGlb } = await import("./fixtures/glb.mjs");
  const neg = path.join(path.dirname(pub), "negocios"), slug = "prueba-3d";
  fs.cpSync(path.join(neg, SLUG), path.join(neg, slug), { recursive: true });
  const d = JSON.parse(fs.readFileSync(path.join(neg, slug, "datos.json"), "utf8"));
  d.multimedia = { modelos: [{ id: "jarron", archivo: "jarron.glb", poster: "taza.jpg", nombre: { en: "Vase", ms: "Pasu", zh: "花瓶" }, origen: { herramienta: "cliente", ia: false, marca_agua: false } }] };
  fs.writeFileSync(path.join(neg, slug, "datos.json"), JSON.stringify(d));
  fs.mkdirSync(path.join(neg, slug, "media"), { recursive: true });
  await crearGlb(path.join(neg, slug, "media", "jarron.glb"), { anillos: 30, gajos: 60, lado: 256 });
  await generar(slug, { dirNegocios: neg, dirSalida: path.join(pub, "propuestas") });
  const vendor = path.join(pub, "vendor"), glb = path.join(pub, "propuestas", slug, "media", "jarron.glb"), bueno = fs.readFileSync(glb);
  const html = path.join(pub, "propuestas", slug, "index.html"), html1 = fs.readFileSync(html, "utf8");
  fs.cpSync(path.join(RAIZ, "public", "vendor"), vendor, { recursive: true });
  try {
    let r = check();
    assert.equal(r.code, 0, r.out);
    fs.rmSync(path.join(vendor, "meshopt-1.3.0"), { recursive: true });
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /falta \/vendor\/meshopt-1\.3\.0\/meshopt_decoder\.js/);
    fs.cpSync(path.join(RAIZ, "public", "vendor"), vendor, { recursive: true });
    fs.writeFileSync(glb, Buffer.concat([bueno, Buffer.alloc(2.1 * 1024 * 1024)]));
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /modelo 3D de más de 2048 KB/);
    // GLB que exige Draco: el visor tendría que bajar el decodificador de gstatic.com
    const j = Buffer.from(JSON.stringify({ asset: { version: "2.0" }, extensionsUsed: ["KHR_draco_mesh_compression"], extensionsRequired: ["KHR_draco_mesh_compression"] }).padEnd(120, " "));
    const cab = Buffer.alloc(20); cab.write("glTF", 0, "ascii"); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(20 + j.length, 8); cab.writeUInt32LE(j.length, 12); cab.writeUInt32LE(0x4e4f534a, 16);
    fs.writeFileSync(glb, Buffer.concat([cab, j]));
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /modelo 3D con KHR_draco_mesh_compression/);
    fs.writeFileSync(glb, bueno);
    fs.writeFileSync(html, html1.replace("</main>", '<model-viewer src="media/jarron.glb"></model-viewer></main>'));
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /visor 3D en el HTML/);
  } finally {
    fs.rmSync(path.join(pub, "propuestas", slug), { recursive: true, force: true });
    fs.rmSync(vendor, { recursive: true, force: true });
  }
});

test("escena 3D: pasa con la escena del generador; falla sin Three.js o con el lienzo en el HTML", async () => {
  const { crearGlb } = await import("./fixtures/glb.mjs");
  const neg = path.join(path.dirname(pub), "negocios"), slug = "prueba-escena";
  fs.cpSync(path.join(neg, SLUG), path.join(neg, slug), { recursive: true });
  const d = JSON.parse(fs.readFileSync(path.join(neg, slug, "datos.json"), "utf8"));
  d.multimedia = { escena: { archivo: "local.glb", poster: "portada.jpg", origen: { herramienta: "cliente", ia: false, marca_agua: false } } };
  fs.writeFileSync(path.join(neg, slug, "datos.json"), JSON.stringify(d));
  fs.mkdirSync(path.join(neg, slug, "media"), { recursive: true });
  await crearGlb(path.join(neg, slug, "media", "local.glb"), { anillos: 30, gajos: 60, lado: 256 });
  await generar(slug, { dirNegocios: neg, dirSalida: path.join(pub, "propuestas") });
  const vendor = path.join(pub, "vendor"), html = path.join(pub, "propuestas", slug, "index.html"), html1 = fs.readFileSync(html, "utf8");
  const glb = path.join(pub, "propuestas", slug, "media", "escena.glb");
  fs.cpSync(path.join(RAIZ, "public", "vendor"), vendor, { recursive: true });
  try {
    let r = check();
    assert.equal(r.code, 0, r.out);
    fs.rmSync(path.join(vendor, "three-0.187.0"), { recursive: true });
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /falta \/vendor\/three-0\.187\.0\/escena\.min\.js/);
    fs.cpSync(path.join(RAIZ, "public", "vendor"), vendor, { recursive: true });
    fs.writeFileSync(glb, Buffer.alloc(2.1 * 1024 * 1024));
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /escena 3D de más de 2048 KB/);
    fs.rmSync(glb);
    r = check();
    assert.match(r.out, /falta escena 3D: media\/escena\.glb/);
    fs.writeFileSync(html, html1.replace("</main>", "<canvas></canvas></main>"));
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /escena 3D en el HTML/);
  } finally {
    fs.rmSync(path.join(pub, "propuestas", slug), { recursive: true, force: true });
    fs.rmSync(vendor, { recursive: true, force: true });
  }
});

test("Spline: pasa con la escena del generador; falla con el visor en el HTML, otra URL o sin versión fija", async () => {
  const neg = path.join(path.dirname(pub), "negocios"), slug = "prueba-spline";
  fs.cpSync(path.join(neg, SLUG), path.join(neg, slug), { recursive: true });
  const d = JSON.parse(fs.readFileSync(path.join(neg, slug, "datos.json"), "utf8"));
  d.multimedia = { spline: { archivo: "terraza.splinecode", poster: "portada.jpg", origen: { herramienta: "spline", ia: false, marca_agua: true } } };
  fs.writeFileSync(path.join(neg, slug, "datos.json"), JSON.stringify(d));
  fs.mkdirSync(path.join(neg, slug, "media"), { recursive: true });
  fs.writeFileSync(path.join(neg, slug, "media", "terraza.splinecode"), Buffer.alloc(2048, 1));
  await generar(slug, { dirNegocios: neg, dirSalida: path.join(pub, "propuestas") });
  const html = path.join(pub, "propuestas", slug, "index.html"), html1 = fs.readFileSync(html, "utf8");
  const escena = path.join(pub, "propuestas", slug, "media", "escena.splinecode");
  const conHtml = (fn, esperado) => { fs.writeFileSync(html, fn(html1)); const r = check(); fs.writeFileSync(html, html1); assert.equal(r.code, 1, r.out); assert.match(r.out, esperado); };
  try {
    let r = check();
    assert.equal(r.code, 0, r.out);
    conHtml((h) => h.replace("</main>", '<spline-viewer url="https://prod.spline.design/a/scene.splinecode"></spline-viewer></main>'), /escena de Spline en el HTML/);
    conHtml((h) => h.replace("</main>", '<iframe src="https://my.spline.design/a/"></iframe></main>'), /escena de Spline en el HTML/);
    conHtml((h) => h.replace('"src":"media/escena.splinecode"', '"src":"https://evil.example/scene.splinecode"'), /escena de Spline con una URL que no es de Spline/);
    conHtml((h) => h.replace(/viewer@\d+\.\d+\.\d+/, "viewer"), /visor de Spline sin versión fija/);
    conHtml((h) => h.replace('"modo":"visor"', '"modo":"otro"'), /escena de Spline con un modo desconocido/);
    fs.writeFileSync(escena, Buffer.alloc(3.1 * 1024 * 1024));
    r = check();
    assert.equal(r.code, 1);
    assert.match(r.out, /escena de Spline de más de 3072 KB/);
    fs.rmSync(escena);
    r = check();
    assert.match(r.out, /falta escena de Spline: media\/escena\.splinecode/);
  } finally {
    fs.rmSync(path.join(pub, "propuestas", slug), { recursive: true, force: true });
  }
});

test("check: una clave de Meshy en la página es un error (también dentro de un script)", () => {
  conCambio((h) => h.replace("</body>", '<script>var k = "msy_AbCdEf0123456789xyzQ";</script></body>'), /posible clave de Meshy \(msy_…\) en la página/);
});
