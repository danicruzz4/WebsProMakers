// Meshy: modelos 3D generados con IA a partir de texto o de fotos del producto, para usarlos en la propuesta
// (multimedia.modelos → visor model-viewer, o multimedia.escena → Three.js). El generador los optimiza para web.
//
//   npm run meshy -- saldo                                         créditos que quedan (gratis)
//   npm run meshy -- imagen <slug> <id> --fotos bolso.jpg           1 foto → image-to-3d; 2-4 fotos → multi-image-to-3d
//   npm run meshy -- texto  <slug> <id> --prompt "rattan chair"     texto → text-to-3d (en inglés funciona mejor)
//   npm run meshy -- estado <slug> <id>                             retoma una tarea (si se cortó) y descarga el GLB
//
// POR DEFECTO SOLO SIMULA: enseña la petición y los créditos que costaría, sin llamar a Meshy.
// Para generar de verdad: --ejecutar --max-creditos <n> (si la estimación pasa de n, no se envía nada).
// Otras opciones: --calidad rapida|alta (por defecto rapida), --sin-textura, --nuevo (repetir aunque ya haya una tarea).
//
// La clave va en la variable de entorno MESHY_API_KEY (o en webspromakers/.env.local, que git ignora). Nunca en el código,
// en datos.json ni en la propuesta. La API de Meshy solo existe en los planes de pago (Pro o superior).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)+$/, ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FOTO_EXT = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const MAX_FOTO = 20 * 1024 * 1024;   // límite de Meshy por imagen

// Calidad → modelo de Meshy y créditos (docs.meshy.ai/api/pricing, 4-12-2026). Es una estimación: lo que cobra Meshy
// sale en consumed_credits de la tarea y se apunta en <id>.meshy.json.
// - rapida: meshy-6-lite, ya remallado a ~30.000 caras (ligero para web).
// - alta: el modelo más nuevo ("latest", meshy-7.1). Saca cientos de miles de caras; el generador lo baja a ≤ 100.000.
export const CALIDADES = {
  rapida: { ai_model: "meshy-6-lite", textura: "meshy-6-lite", texturaMulti: "meshy-7", creditos: { textura: 15, malla: 5 } },
  alta: { ai_model: "latest", textura: "meshy-7", texturaMulti: "meshy-7", creditos: { textura: 30, malla: 20 } }
};

export class ErrorMeshy extends Error { constructor(m, status = null) { super(m); this.status = status; } }

// ---------- petición (sin red) ----------
export function prepararPeticion({ modo, prompt, fotos = [], calidad = "rapida", textura = true }) {
  const c = CALIDADES[calidad];
  if (!c) throw new ErrorMeshy(`--calidad tiene que ser ${Object.keys(CALIDADES).join(" o ")}`);
  const base = { ai_model: c.ai_model, should_texture: textura, enable_pbr: false, target_formats: ["glb"] };
  let ruta, cuerpo;
  if (modo === "texto") {
    if (typeof prompt !== "string" || !prompt.trim()) throw new ErrorMeshy('falta --prompt "descripción del objeto" (mejor en inglés)');
    if (prompt.length > 800) throw new ErrorMeshy(`el prompt tiene ${prompt.length} caracteres (Meshy acepta 800)`);
    ruta = "/text-to-3d";
    cuerpo = { prompt: prompt.trim(), ...base, origin_at: "bottom", ...(textura ? { texture_model: c.textura } : {}) };
  } else if (modo === "imagen") {
    if (!fotos.length || fotos.length > 4) throw new ErrorMeshy("--fotos: de 1 a 4 fotos del producto (la primera, de frente), separadas por comas");
    const multi = fotos.length > 1;
    ruta = multi ? "/multi-image-to-3d" : "/image-to-3d";
    cuerpo = { ...(multi ? { image_urls: fotos.map((f) => f.dataUri) } : { image_url: fotos[0].dataUri }), ...base, ...(textura ? { texture_model: multi ? c.texturaMulti : c.textura } : {}) };
  } else throw new ErrorMeshy(`modo desconocido: ${modo}`);
  return { ruta, cuerpo, creditos: textura ? c.creditos.textura : c.creditos.malla };
}

// Fotos de negocios/<slug>/fotos/ como data URI (Meshy no necesita que estén publicadas en ninguna web).
export function leerFotos(dirNegocio, nombres) {
  return nombres.map((n) => {
    if (/[\\/]|\.\./.test(n)) throw new ErrorMeshy(`--fotos: solo el nombre del archivo de fotos/ (${n})`);
    const tipo = FOTO_EXT[path.extname(n).toLowerCase()];
    if (!tipo) throw new ErrorMeshy(`--fotos: ${n} tiene que ser JPG, PNG o WebP`);
    const f = path.join(dirNegocio, "fotos", n);
    if (!fs.existsSync(f)) throw new ErrorMeshy(`no existe fotos/${n}`);
    const buf = fs.readFileSync(f);
    if (buf.length > MAX_FOTO) throw new ErrorMeshy(`fotos/${n} pesa más de 20 MB (límite de Meshy)`);
    return { nombre: n, bytes: buf.length, dataUri: `data:${tipo};base64,${buf.toString("base64")}` };
  });
}

// ---------- cliente HTTP ----------
// esperaFijaMs: solo para los tests (Meshy de mentira); en uso real manda Retry-After, con 3 s como mínimo.
export function crearCliente({ clave, base = "https://api.meshy.ai/openapi/v2", esperaFijaMs = null, log = () => {} }) {
  const u = new URL(base);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  if (u.protocol !== "https:" && !(local && u.protocol === "http:")) throw new ErrorMeshy("MESHY_API_BASE tiene que ser https (o http://localhost para pruebas)");
  const raiz = base.replace(/\/+$/, "");
  async function pedir(metodo, ruta, cuerpo) {
    if (!clave) throw new ErrorMeshy("falta MESHY_API_KEY (ver cómo configurarla en negocios/LEEME.md, sección Meshy)");
    let r;
    try {
      r = await fetch(raiz + ruta, { method: metodo, headers: { Authorization: `Bearer ${clave}`, ...(cuerpo ? { "Content-Type": "application/json" } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    } catch (e) { throw new ErrorMeshy(`no se puede conectar con Meshy (${e.cause?.code || e.message})`); }
    const texto = await r.text();
    let json = null;
    try { json = texto ? JSON.parse(texto) : null; } catch { /* respuesta que no es JSON */ }
    if (!r.ok) throw new ErrorMeshy(explicarError(r.status, json), r.status);
    return { json, reintentar: Number(r.headers.get("retry-after")) };
  }
  return {
    saldo: async () => (await pedir("GET", "/balance")).json,
    crear: async (ruta, cuerpo) => (await pedir("POST", ruta, cuerpo)).json,
    tarea: async (id) => pedir("GET", `/tasks/${encodeURIComponent(id)}`),
    // Pregunta hasta que acaba, respetando Retry-After (5 s si no viene). Devuelve la tarea o null si se acaba el tiempo.
    async esperar(id, { maxMs = 15 * 60 * 1000 } = {}) {
      const fin = Date.now() + maxMs;
      for (;;) {
        let t, reintentar;
        try { ({ json: t, reintentar } = await this.tarea(id)); }
        catch (e) {
          // Demasiadas peticiones o Meshy caído un momento: se espera y se vuelve a preguntar (la tarea sigue en Meshy).
          if (!(e instanceof ErrorMeshy) || ![429, 500, 503].includes(e.status) || Date.now() + 10000 > fin) throw e;
          log(`  ${e.message}; reintento en 10 s`);
          await new Promise((ok) => setTimeout(ok, esperaFijaMs != null ? esperaFijaMs : 10000));
          continue;
        }
        if (["SUCCEEDED", "FAILED", "CANCELED"].includes(t.status)) return t;
        log(`  ${t.status === "PENDING" ? "en cola" : "generando"}… ${t.progress || 0} %`);
        const ms = esperaFijaMs != null ? esperaFijaMs : Math.max(3000, (Number.isFinite(reintentar) && reintentar > 0 ? reintentar : 5) * 1000);
        if (Date.now() + ms > fin) return null;
        await new Promise((ok) => setTimeout(ok, ms));
      }
    }
  };
}

// Errores de Meshy explicados (docs.meshy.ai/api/v2/errors). Nunca incluye la clave.
export function explicarError(status, j) {
  const code = j && j.code, msg = j && j.message ? `: ${String(j.message).slice(0, 200)}` : "";
  if (status === 401) return "Meshy no acepta la clave (MESHY_API_KEY falta, está mal o se ha revocado)";
  if (status === 402 && code === "plan_upgrade_required") return "la API de Meshy necesita un plan de pago (Pro o superior)";
  if (status === 402) return `no hay créditos suficientes en Meshy (${code || "402"})`;
  if (status === 403 && /^moderation/.test(code || "")) return `Meshy ha bloqueado el contenido (moderación)${msg}`;
  if (status === 429) return `Meshy pide esperar (${code || "demasiadas peticiones"}); vuelve a intentarlo en un rato`;
  if (status === 404 && code === "task_not_found") return `Meshy no encuentra la tarea (se borran a los 3 días después de terminar)${msg}`;
  if (status === 400) return `petición no válida para Meshy${msg}`;
  return `Meshy ha respondido ${status}${code ? ` (${code})` : ""}${msg}`;
}

// ---------- archivos ----------
const rutaFicha = (dirNegocio, id) => path.join(dirNegocio, "media", `${id}.meshy.json`);
const leerFicha = (dirNegocio, id) => { const f = rutaFicha(dirNegocio, id); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; };
function guardarFicha(dirNegocio, id, ficha) {
  fs.mkdirSync(path.join(dirNegocio, "media"), { recursive: true });
  fs.writeFileSync(rutaFicha(dirNegocio, id), JSON.stringify(ficha, null, 2) + "\n");
}
// Copia de la petición para la ficha: sin las fotos en base64 (pesan mucho), solo sus nombres.
function peticionLegible(cuerpo, fotos) {
  const c = { ...cuerpo };
  if (c.image_url) c.image_url = `fotos/${fotos[0].nombre}`;
  if (c.image_urls) c.image_urls = fotos.map((f) => `fotos/${f.nombre}`);
  return c;
}

async function descargar(url, que) {
  let r;
  try { r = await fetch(url); } catch (e) { throw new ErrorMeshy(`no se puede descargar ${que} (${e.cause?.code || e.message})`); }
  if (!r.ok) throw new ErrorMeshy(`no se puede descargar ${que}: ${r.status}${r.status === 403 ? " (el enlace de Meshy ha caducado: duran 3 días)" : ""}`);
  return Buffer.from(await r.arrayBuffer());
}

// Descarga el GLB (y la miniatura) de una tarea terminada y comprueba cómo queda tras el optimizador del generador.
async function guardarResultado(dirNegocio, id, t, log) {
  const out = t.output || {};
  const url = out.model_urls && out.model_urls.glb;
  if (!url) throw new ErrorMeshy("la tarea terminó sin GLB (pide target_formats con glb)");
  const glb = await descargar(url, "el GLB");
  if (glb.length < 20 || glb.toString("ascii", 0, 4) !== "glTF") throw new ErrorMeshy("lo descargado no es un GLB");
  const archivo = `${id}.glb`;
  fs.writeFileSync(path.join(dirNegocio, "media", archivo), glb);
  let miniatura = null;
  if (out.thumbnail_url) {
    try {
      const png = await descargar(out.thumbnail_url, "la miniatura");
      fs.mkdirSync(path.join(dirNegocio, "fotos"), { recursive: true });
      miniatura = `${id}-meshy.png`;
      fs.writeFileSync(path.join(dirNegocio, "fotos", miniatura), png);
    } catch (e) { log(`  aviso: ${e.message}`); }
  }
  const { optimizarModelo } = await import("./demo/modelos.mjs");
  const tmp = path.join(dirNegocio, "media", `.${id}.prueba.glb`);
  let web;
  try { web = await optimizarModelo(path.join(dirNegocio, "media", archivo), tmp); }
  catch (e) { web = { error: e.message }; }
  finally { fs.rmSync(tmp, { force: true }); }
  return { archivo, kb: Math.ceil(glb.length / 1024), miniatura, web };
}

function fragmento(id, ficha, res) {
  const origen = { herramienta: "meshy", ia: true, marca_agua: false };
  const poster = ficha.fotos ? ficha.fotos[0] : res.miniatura || "<foto real de la pieza>";
  return [
    "Para el visor 3D (multimedia.modelos[]):",
    JSON.stringify({ id, archivo: res.archivo, poster, ar: true, nombre: { en: "…", ms: "…" }, origen }, null, 2),
    "o como escena Three.js (multimedia.escena):",
    JSON.stringify({ archivo: res.archivo, poster, origen }, null, 2),
    ficha.fotos ? "" : "Póster: mejor una foto real del producto; la miniatura de Meshy es una vista del modelo generado."
  ].join("\n");
}

// ---------- órdenes ----------
export async function ejecutar(argv, { env = process.env, log = console.log } = {}) {
  const { pos, op } = leerArgs(argv);
  const [orden, slug, id] = pos;
  const dirNegocios = op["dir-negocios"] ? path.resolve(op["dir-negocios"]) : path.join(ROOT, "negocios");
  const clave = env.MESHY_API_KEY || "";
  const cliente = () => crearCliente({ clave, base: env.MESHY_API_BASE || undefined, esperaFijaMs: env.MESHY_ESPERA_MS ? Number(env.MESHY_ESPERA_MS) : null, log });

  if (orden === "saldo") {
    const s = await cliente().saldo();
    log(`Créditos en Meshy: ${s.balance} (mensuales ${s.monthly_credits ?? "?"}, comprados ${s.permanent_credits ?? "?"}). Consultar el saldo no gasta créditos.`);
    return { saldo: s };
  }
  if (!["imagen", "texto", "estado"].includes(orden)) throw new ErrorMeshy("orden: saldo, imagen, texto o estado (ver la cabecera de scripts/meshy.mjs)");
  if (!SLUG.test(slug || "")) throw new ErrorMeshy("falta el slug del negocio (zona-nombre)");
  if (!ID.test(id || "")) throw new ErrorMeshy("falta el id del modelo: minúsculas, números y guiones (ej. silla-rattan)");
  if (id === "escena") throw new ErrorMeshy('"escena" está reservado: usa otro id');
  const dirNegocio = path.join(dirNegocios, slug);
  if (!fs.existsSync(path.join(dirNegocio, "datos.json"))) throw new ErrorMeshy(`no existe negocios/${slug}/datos.json`);
  const ficha0 = leerFicha(dirNegocio, id);

  if (orden === "estado") {
    if (!ficha0) throw new ErrorMeshy(`no hay tarea de Meshy para "${id}" (falta media/${id}.meshy.json)`);
    return terminar(dirNegocio, id, ficha0, cliente(), op, log);
  }

  const fotos = orden === "imagen" ? leerFotos(dirNegocio, String(op.fotos || "").split(",").map((s) => s.trim()).filter(Boolean)) : [];
  const { ruta, cuerpo, creditos } = prepararPeticion({ modo: orden, prompt: op.prompt, fotos, calidad: op.calidad || "rapida", textura: !op["sin-textura"] });
  log(`Meshy ${ruta.slice(1)} para ${slug}/${id}`);
  log(`  petición: ${JSON.stringify(peticionLegible(cuerpo, fotos))}`);
  if (fotos.length) log(`  fotos: ${fotos.map((f) => `${f.nombre} (${Math.ceil(f.bytes / 1024)} KB)`).join(", ")}: se envían a Meshy (pueden usarlas para entrenar su IA salvo plan Enterprise)`);
  log(`  coste estimado: ${creditos} créditos (si la tarea falla, Meshy los devuelve)`);

  if (!op.ejecutar) {
    log(`SIMULACIÓN: no se ha llamado a Meshy ni se ha gastado nada. Para generarlo: añade --ejecutar --max-creditos ${creditos} (con MESHY_API_KEY configurada).`);
    return { simulacion: true, ruta, cuerpo, creditos };
  }
  if (!clave) throw new ErrorMeshy("falta MESHY_API_KEY: sin clave no se envía nada (ver negocios/LEEME.md, sección Meshy)");
  const max = Number(op["max-creditos"]);
  if (!Number.isFinite(max) || max < creditos) throw new ErrorMeshy(`--max-creditos ${op["max-creditos"] ?? "(falta)"}: la estimación es ${creditos}; no se envía nada`);
  if (ficha0 && !op.nuevo) throw new ErrorMeshy(`ya hay una tarea de Meshy para "${id}" (${ficha0.tarea}, ${ficha0.estado}). Para retomarla: npm run meshy -- estado ${slug} ${id}. Para generar otra y gastar de nuevo: --nuevo`);
  if (!ficha0 && fs.existsSync(path.join(dirNegocio, "media", `${id}.glb`))) throw new ErrorMeshy(`ya existe media/${id}.glb (no es de Meshy): usa otro id para no sobrescribirlo`);

  const c = cliente();
  const t = await c.crear(ruta, cuerpo);
  const tarea = t && (t.id || t.result);
  if (!tarea) throw new ErrorMeshy("Meshy no ha devuelto el id de la tarea");
  // La ficha se guarda antes de esperar: si se corta, "estado" la retoma sin pagar otra.
  const ficha = { herramienta: "meshy", tarea, tipo: ruta.slice(1), estado: t.status || "PENDING", creada: new Date().toISOString(), calidad: op.calidad || "rapida", peticion: peticionLegible(cuerpo, fotos), ...(fotos.length ? { fotos: fotos.map((f) => f.nombre) } : {}), creditosEstimados: creditos, licencia: "plan de pago de Meshy: el modelo es de quien lo genera (términos de Meshy, 3.2)" };
  guardarFicha(dirNegocio, id, ficha);
  log(`  tarea ${tarea} creada; esperando a Meshy (suele tardar unos minutos)…`);
  return terminar(dirNegocio, id, ficha, c, op, log);
}

async function terminar(dirNegocio, id, ficha, c, op, log) {
  if (ficha.estado === "SUCCEEDED" && ficha.archivo && fs.existsSync(path.join(dirNegocio, "media", ficha.archivo))) {
    log(`Ya descargado: media/${ficha.archivo}`);
    return { ficha };
  }
  const t = await c.esperar(ficha.tarea, { maxMs: (Number(op["esperar-min"]) || 15) * 60 * 1000 });
  if (!t) {
    log(`Meshy sigue trabajando. Vuelve más tarde con: npm run meshy -- estado ${path.basename(dirNegocio)} ${id} (la tarea se borra 3 días después de terminar)`);
    return { ficha, pendiente: true };
  }
  ficha.estado = t.status;
  ficha.creditos = t.consumed_credits ?? null;
  if (t.status !== "SUCCEEDED") {
    ficha.error = t.task_error ? `${t.task_error.type || ""} ${t.task_error.message || ""}`.trim() : t.status;
    guardarFicha(dirNegocio, id, ficha);
    throw new ErrorMeshy(`Meshy no ha podido generarlo: ${ficha.error} (créditos cobrados: ${ficha.creditos ?? 0})`);
  }
  const res = await guardarResultado(dirNegocio, id, t, log);
  Object.assign(ficha, { archivo: res.archivo, miniatura: res.miniatura, kb: res.kb, web: res.web, terminada: t.finished_at ? new Date(t.finished_at).toISOString() : null });
  guardarFicha(dirNegocio, id, ficha);
  log(`Listo: media/${res.archivo} (${res.kb} KB, ${ficha.creditos ?? "?"} créditos)${res.miniatura ? ` y fotos/${res.miniatura}` : ""}.`);
  log(res.web.error ? `  OJO: el optimizador no lo acepta: ${res.web.error}` : `  Para web quedará en ${res.web.kb} KB y ${res.web.triangulos} triángulos (de ${res.web.triangulosOriginal}).`);
  log("Revísalo antes de usarlo (que se parezca al producto real) y añádelo a datos.json:");
  log(fragmento(id, ficha, res));
  return { ficha, resultado: res };
}

function leerArgs(argv) {
  const pos = [], op = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { pos.push(a); continue; }
    const [k, v] = a.slice(2).split(/=(.*)/s);
    if (v !== undefined) op[k] = v;
    else if (["prompt", "fotos", "calidad", "max-creditos", "esperar-min", "dir-negocios"].includes(k)) op[k] = argv[++i];
    else op[k] = true;
  }
  return { pos, op };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Clave desde webspromakers/.env.local si existe (git la ignora). La del entorno manda.
  const envLocal = path.join(ROOT, ".env.local");
  if (!process.env.MESHY_API_KEY && fs.existsSync(envLocal) && typeof process.loadEnvFile === "function") process.loadEnvFile(envLocal);
  ejecutar(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof ErrorMeshy ? `✗ ${e.message}` : e);
    process.exit(1);
  });
}
