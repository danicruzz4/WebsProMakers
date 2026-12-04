// Tests de scripts/meshy.mjs contra un Meshy de mentira en 127.0.0.1: nunca se llama a la API real ni se gastan créditos.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
import { ejecutar, prepararPeticion, CALIDADES } from "../scripts/meshy.mjs";
import { generar } from "../scripts/demo.mjs";
import { validar } from "../scripts/demo/validar.mjs";
import { crearGlb } from "./fixtures/glb.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const FIX = path.join(RAIZ, "test", "fixtures", "negocios", "prueba-cafe-ejemplo");
const CLAVE = "msy_prueba_local_no_es_real_0123456789";
let tmp, neg, servidor, base, glbBuf, peticiones = [], guion = {};

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wpm-meshy-"));
  neg = path.join(tmp, "negocios");
  const f = path.join(tmp, "modelo.glb");
  await crearGlb(f, { anillos: 40, gajos: 80, lado: 256 });
  glbBuf = fs.readFileSync(f);
  servidor = http.createServer((req, res) => {
    let cuerpo = "";
    req.on("data", (c) => (cuerpo += c));
    req.on("end", () => {
      peticiones.push({ metodo: req.method, url: req.url, auth: req.headers.authorization, cuerpo: cuerpo ? JSON.parse(cuerpo) : null });
      const json = (st, o, h = {}) => { res.writeHead(st, { "Content-Type": "application/json", ...h }); res.end(JSON.stringify(o)); };
      const ruta = req.url.split("?")[0];
      if (ruta.startsWith("/files/")) {
        if (ruta === "/files/model.glb") { res.writeHead(200); return res.end(guion.glbMalo ? Buffer.from("<html>no</html>") : glbBuf); }
        if (ruta === "/files/preview.png") { res.writeHead(200); return res.end(Buffer.from("\x89PNG\r\n\x1a\nfalso")); }
      }
      if (req.headers.authorization !== `Bearer ${CLAVE}`) return json(401, { type: "authentication_error", code: "api_key_invalid", message: "Invalid API key" });
      if (req.url === "/openapi/v2/balance") return json(200, { balance: 985, monthly_credits: 985, permanent_credits: 0, monthly_resets_at: null });
      if (req.method === "POST") {
        if (guion.sinCreditos) return json(402, { type: "payment_required", code: "insufficient_credits", message: "Not enough credits" });
        return json(202, { id: "tarea-1", type: req.url.split("/").pop(), status: "PENDING", progress: 0, input: {}, output: null }, { "Retry-After": "0" });
      }
      if (req.url === "/openapi/v2/tasks/tarea-1") {
        guion.lecturas = (guion.lecturas || 0) + 1;
        if (guion.lecturas === 2) return json(429, { code: "rate_limit_exceeded", message: "slow down" }, { "Retry-After": "1" });
        if (guion.lecturas < 3) return json(200, { id: "tarea-1", status: "IN_PROGRESS", progress: guion.lecturas * 40 }, { "Retry-After": "0" });
        if (guion.falla) return json(200, { id: "tarea-1", status: "FAILED", progress: 0, consumed_credits: 0, task_error: { type: "invalid_input", message: "image has no object" } });
        return json(200, { id: "tarea-1", status: "SUCCEEDED", progress: 100, consumed_credits: 15, finished_at: 1791846334536, expires_at: 1792105534536,
          output: { model_urls: { glb: `${base}/files/model.glb?Expires=1` }, thumbnail_url: `${base}/files/preview.png?Expires=1`, texture_urls: [] } });
      }
      json(404, { code: "route_not_found" });
    });
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

// Negocio de prueba con fotos (una de producto) y sin media/.
async function negocio(slug) {
  const dir = path.join(neg, slug);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(FIX, dir, { recursive: true });
  fs.mkdirSync(path.join(dir, "fotos"), { recursive: true });
  for (const n of ["portada", "a", "b", "c", "taza", "jarron", "jarron-lado"]) await sharp({ create: { width: 1200, height: 900, channels: 3, background: { r: 170, g: 110, b: 70 } } }).jpeg().toFile(path.join(dir, "fotos", n + ".jpg"));
  return dir;
}
const correr = (args, env = {}) => {
  const log = [];
  return ejecutar([...args, "--dir-negocios", neg], { env: { MESHY_API_BASE: `${base}/openapi/v2`, MESHY_ESPERA_MS: "1", ...env }, log: (s) => log.push(s) }).then((r) => ({ r, out: log.join("\n") }));
};
const reiniciar = (g = {}) => { peticiones = []; guion = g; };

test("Meshy: sin --ejecutar solo simula, sin red ni archivos", async () => {
  const dir = await negocio("prueba-meshy-sim");
  reiniciar();
  const { r, out } = await correr(["imagen", "prueba-meshy-sim", "jarron", "--fotos", "jarron.jpg"], { MESHY_API_KEY: CLAVE });
  assert.equal(r.simulacion, true);
  assert.equal(r.ruta, "/image-to-3d");
  assert.equal(r.creditos, 15);
  assert.match(out, /SIMULACIÓN: no se ha llamado a Meshy/);
  assert.match(out, /"image_url":"fotos\/jarron\.jpg"/, "la petición se enseña sin la foto en base64");
  assert.ok(!out.includes(CLAVE), "la clave no sale nunca");
  assert.equal(peticiones.length, 0);
  assert.ok(!fs.existsSync(path.join(dir, "media")));
});

test("Meshy: --ejecutar sin clave, sin límite o con límite bajo no envía nada", async () => {
  await negocio("prueba-meshy-freno");
  reiniciar();
  const args = ["texto", "prueba-meshy-freno", "silla", "--prompt", "rattan chair"];
  await assert.rejects(correr([...args, "--ejecutar", "--max-creditos", "50"]), /falta MESHY_API_KEY/);
  await assert.rejects(correr([...args, "--ejecutar"], { MESHY_API_KEY: CLAVE }), /--max-creditos \(falta\): la estimación es 15/);
  await assert.rejects(correr([...args, "--ejecutar", "--max-creditos", "10"], { MESHY_API_KEY: CLAVE }), /la estimación es 15; no se envía nada/);
  await assert.rejects(correr([...args, "--calidad", "alta", "--ejecutar", "--max-creditos", "15"], { MESHY_API_KEY: CLAVE }), /la estimación es 30/);
  assert.equal(peticiones.length, 0);
});

test("Meshy: imagen → tarea, espera, GLB y miniatura descargados, ficha y comprobación para web", async () => {
  const dir = await negocio("prueba-meshy-ok");
  reiniciar();
  const { r, out } = await correr(["imagen", "prueba-meshy-ok", "jarron", "--fotos", "jarron.jpg,jarron-lado.jpg", "--ejecutar", "--max-creditos", "15"], { MESHY_API_KEY: CLAVE });
  const post = peticiones.find((p) => p.metodo === "POST");
  assert.equal(post.url, "/openapi/v2/multi-image-to-3d", "2 fotos → multi-image");
  assert.equal(post.auth, `Bearer ${CLAVE}`);
  assert.equal(post.cuerpo.image_urls.length, 2);
  assert.match(post.cuerpo.image_urls[0], /^data:image\/jpeg;base64,/);
  assert.deepEqual([post.cuerpo.ai_model, post.cuerpo.texture_model, post.cuerpo.enable_pbr], ["meshy-6-lite", "meshy-7", false]);
  assert.deepEqual(post.cuerpo.target_formats, ["glb"]);
  assert.ok(peticiones.filter((p) => p.url === "/openapi/v2/tasks/tarea-1").length >= 3, "pregunta hasta que termina (y sigue tras un 429)");
  assert.ok(fs.readFileSync(path.join(dir, "media", "jarron.glb")).equals(glbBuf));
  assert.ok(fs.existsSync(path.join(dir, "fotos", "jarron-meshy.png")));
  const ficha = JSON.parse(fs.readFileSync(path.join(dir, "media", "jarron.meshy.json"), "utf8"));
  assert.equal(ficha.tarea, "tarea-1");
  assert.equal(ficha.estado, "SUCCEEDED");
  assert.equal(ficha.creditos, 15);
  assert.deepEqual(ficha.peticion.image_urls, ["fotos/jarron.jpg", "fotos/jarron-lado.jpg"], "la ficha no guarda las fotos en base64");
  assert.ok(ficha.web.kb > 0 && ficha.web.triangulos > 0, "dice cómo quedará para web");
  assert.ok(!JSON.stringify(ficha).includes(CLAVE) && !out.includes(CLAVE));
  assert.ok(!fs.readdirSync(path.join(dir, "media")).some((n) => n.startsWith(".")), "no deja archivos temporales");
  assert.match(out, /"herramienta": "meshy",\s*"ia": true/);
  assert.equal(r.resultado.archivo, "jarron.glb");

  // Otra vez sin --nuevo: no se paga otra tarea.
  reiniciar();
  await assert.rejects(correr(["imagen", "prueba-meshy-ok", "jarron", "--fotos", "jarron.jpg", "--ejecutar", "--max-creditos", "15"], { MESHY_API_KEY: CLAVE }), /ya hay una tarea de Meshy para "jarron"/);
  assert.equal(peticiones.length, 0);
  // "estado" con todo descargado no vuelve a llamar.
  const e = await correr(["estado", "prueba-meshy-ok", "jarron"], { MESHY_API_KEY: CLAVE });
  assert.match(e.out, /Ya descargado/);
  assert.equal(peticiones.length, 0);

  // El modelo entra en la propuesta como cualquier GLB: visor 3D (2A) y escena Three.js (2B), con aviso de IA.
  const d = JSON.parse(fs.readFileSync(path.join(dir, "datos.json"), "utf8"));
  const origen = { herramienta: "meshy", ia: true, marca_agua: false };
  d.multimedia = { modelos: [{ id: "jarron", archivo: "jarron.glb", poster: "jarron.jpg", ar: true, nombre: { en: "Vase", ms: "Pasu", zh: "花瓶" }, origen }], escena: { archivo: "jarron.glb", poster: "jarron.jpg", origen } };
  fs.writeFileSync(path.join(dir, "datos.json"), JSON.stringify(d));
  const g = await generar("prueba-meshy-ok", { dirNegocios: neg, dirSalida: path.join(tmp, "salida") });
  assert.ok(fs.existsSync(path.join(g.dir, "media", "jarron.glb")) && fs.existsSync(path.join(g.dir, "media", "escena.glb")));
  assert.ok(g.avisos.some((a) => /modelo 3D "jarron" hecho con IA/.test(a)));
  assert.ok(g.avisos.some((a) => /escena 3D hecha con IA/.test(a)));
  assert.ok(!fs.existsSync(path.join(g.dir, "media", "jarron.meshy.json")), "la ficha no se publica");
});

test("Meshy: tarea que falla, crédito insuficiente, clave mala y GLB que no lo es", async () => {
  const dir = await negocio("prueba-meshy-mal");
  reiniciar({ falla: true });
  await assert.rejects(correr(["imagen", "prueba-meshy-mal", "a", "--fotos", "jarron.jpg", "--ejecutar", "--max-creditos", "15"], { MESHY_API_KEY: CLAVE }), /no ha podido generarlo: invalid_input image has no object \(créditos cobrados: 0\)/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "media", "a.meshy.json"), "utf8")).estado, "FAILED");
  reiniciar({ sinCreditos: true });
  await assert.rejects(correr(["imagen", "prueba-meshy-mal", "b", "--fotos", "jarron.jpg", "--ejecutar", "--max-creditos", "15"], { MESHY_API_KEY: CLAVE }), /no hay créditos suficientes en Meshy \(insufficient_credits\)/);
  assert.ok(!fs.existsSync(path.join(dir, "media", "b.meshy.json")), "sin tarea creada, sin ficha");
  reiniciar();
  await assert.rejects(correr(["saldo"], { MESHY_API_KEY: "msy_otra_clave_que_no_vale_000000" }), (e) => /Meshy no acepta la clave/.test(e.message) && !e.message.includes("msy_"));
  reiniciar({ glbMalo: true });
  await assert.rejects(correr(["imagen", "prueba-meshy-mal", "c", "--fotos", "jarron.jpg", "--ejecutar", "--max-creditos", "15"], { MESHY_API_KEY: CLAVE }), /lo descargado no es un GLB/);
  assert.ok(!fs.existsSync(path.join(dir, "media", "c.glb")));
});

test("Meshy: saldo (gratis) y comprobaciones de la orden", async () => {
  await negocio("prueba-meshy-args");
  reiniciar();
  const { out } = await correr(["saldo"], { MESHY_API_KEY: CLAVE });
  assert.match(out, /Créditos en Meshy: 985/);
  await assert.rejects(correr(["imagen", "prueba-meshy-args", "x", "--fotos", "../datos.json"]), /solo el nombre del archivo/);
  await assert.rejects(correr(["imagen", "prueba-meshy-args", "x", "--fotos", "a.jpg,b.jpg,c.jpg,taza.jpg,portada.jpg"]), /de 1 a 4 fotos/);
  await assert.rejects(correr(["imagen", "prueba-meshy-args", "x", "--fotos", "no-existe.jpg"]), /no existe fotos\/no-existe\.jpg/);
  await assert.rejects(correr(["texto", "prueba-meshy-args", "escena", "--prompt", "x"]), /"escena" está reservado/);
  await assert.rejects(correr(["texto", "prueba-meshy-args", "x", "--prompt", "a".repeat(801)]), /801 caracteres/);
  await assert.rejects(correr(["texto", "prueba-meshy-args", "x"]), /falta --prompt/);
  await assert.rejects(correr(["texto", "Mal_Slug", "x", "--prompt", "x"]), /falta el slug/);
  await assert.rejects(ejecutar(["saldo"], { env: { MESHY_API_KEY: CLAVE, MESHY_API_BASE: "http://evil.example/openapi/v2" }, log() {} }), /tiene que ser https/);
  assert.equal(peticiones.filter((p) => p.url !== "/openapi/v2/balance").length, 0);
  // Calidades y modos (sin red).
  assert.equal(prepararPeticion({ modo: "texto", prompt: "x", calidad: "alta" }).cuerpo.ai_model, "latest");
  assert.equal(prepararPeticion({ modo: "texto", prompt: "x", textura: false }).creditos, CALIDADES.rapida.creditos.malla);
  assert.equal(prepararPeticion({ modo: "texto", prompt: "x", textura: false }).cuerpo.texture_model, undefined);
});

test("Meshy: la orden real simula sin clave y sin red (npm run meshy)", () => {
  const r = spawnSync(process.execPath, [path.join(RAIZ, "scripts", "meshy.mjs"), "texto", "prueba-meshy-sim", "silla", "--prompt", "chair", "--dir-negocios", neg], { encoding: "utf8", env: { ...process.env, MESHY_API_KEY: "", MESHY_API_BASE: "https://127.0.0.1:9/no" } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /SIMULACIÓN/);
});

test("Meshy: el validador exige ia: true y la licencia CC BY saca el crédito en la página", async () => {
  const dir = await negocio("prueba-meshy-cc");
  const d = JSON.parse(fs.readFileSync(path.join(dir, "datos.json"), "utf8"));
  const pieza = (origen) => ({ id: "jarron", archivo: "jarron.glb", poster: "jarron.jpg", nombre: { en: "Vase", ms: "Pasu", zh: "花瓶" }, origen });
  d.multimedia = { modelos: [pieza({ herramienta: "meshy", ia: false, marca_agua: false })] };
  assert.match(validar(d, "prueba-meshy-cc").join("\n"), /modelos\[0\]\.origen\.ia: un modelo de Meshy está generado con IA/);
  d.multimedia = { modelos: [pieza({ herramienta: "cliente", ia: false, marca_agua: false, licencia: "cc-by-4.0" })], portada: { tipo: "video", archivo: "p.mp4", origen: { herramienta: "cliente", ia: false, marca_agua: false, licencia: "propia" } } };
  let err = validar(d, "prueba-meshy-cc").join("\n");
  assert.match(err, /modelos\[0\]\.origen\.licencia: cc-by-4\.0 solo para modelos del plan gratuito de Meshy/);
  assert.match(err, /portada\.origen\.licencia: solo se usa en modelos 3D y en la escena 3D/);
  d.multimedia = { modelos: [pieza({ herramienta: "meshy", ia: true, marca_agua: false, licencia: "cc-by" })] };
  assert.match(validar(d, "prueba-meshy-cc").join("\n"), /licencia: propia o cc-by-4\.0/);
  // Plan gratuito de Meshy (descargado a mano de meshy.ai): CC BY 4.0, la página cita a Meshy junto al modelo y en la escena.
  const origen = { herramienta: "meshy", ia: true, marca_agua: false, licencia: "cc-by-4.0" };
  d.multimedia = { modelos: [pieza(origen)], escena: { archivo: "jarron.glb", poster: "jarron.jpg", origen } };
  fs.writeFileSync(path.join(dir, "datos.json"), JSON.stringify(d));
  fs.mkdirSync(path.join(dir, "media"), { recursive: true });
  fs.writeFileSync(path.join(dir, "media", "jarron.glb"), glbBuf);
  const g = await generar("prueba-meshy-cc", { dirNegocios: neg, dirSalida: path.join(tmp, "salida") });
  const html = fs.readFileSync(path.join(g.dir, "index.html"), "utf8");
  assert.equal((html.match(/<small><span data-i18n="ui\.modelos\.credito">3D model generated with Meshy AI \(CC BY 4\.0\)<\/span><\/small>/g) || []).length, 2);
  // Sin licencia CC BY no sale el crédito.
  d.multimedia.modelos[0].origen = { herramienta: "meshy", ia: true, marca_agua: false };
  delete d.multimedia.escena;
  fs.writeFileSync(path.join(dir, "datos.json"), JSON.stringify(d));
  const g2 = await generar("prueba-meshy-cc", { dirNegocios: neg, dirSalida: path.join(tmp, "salida") });
  assert.doesNotMatch(fs.readFileSync(path.join(g2.dir, "index.html"), "utf8"), /modelos\.credito/);
});
