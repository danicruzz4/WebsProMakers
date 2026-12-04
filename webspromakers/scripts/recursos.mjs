#!/usr/bin/env node
// Selector de recursos multimedia (fase 2E): decide qué vídeo, 360°, 3D o Spline conviene a un negocio y por qué.
// Solo lee negocios/<slug>/ y escribe el informe en la terminal. No toca datos.json ni gasta nada.
//
//   npm run recursos -- <slug> [--nivel basico|avanzado|premium] [--perfil archivo.json] [--json]
//
// El perfil (sector, público, estilo, presupuesto…) se deduce de datos.json. Lo que venga en "perfil" de datos.json
// o en --perfil manda. Campos en negocios/LEEME.md, sección "Selección automática de recursos".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { perfilDe, inventario, herramientas } from "./recursos/analizar.mjs";
import { seleccionar } from "./recursos/selector.mjs";
import { texto, bloque } from "./recursos/informe.mjs";
import { NIVELES, BANCOS } from "./recursos/reglas.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AYUDA = `Uso: npm run recursos -- <slug> [--nivel basico|avanzado|premium] [--perfil archivo.json] [--json]`;
const CAMPOS_PERFIL = ["sector", "tipo", "online", "objetivo", "publico", "estilo", "gama", "presupuesto", "en_frio", "autorizado_pago"];

export class ErrorUso extends Error {}

export function args(argv) {
  const o = { slug: null, nivel: null, perfil: null, json: false, dirNegocios: path.join(RAIZ, "negocios") };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const valor = () => { const v = argv[++i]; if (v == null || v.startsWith("--")) throw new ErrorUso(`${a} necesita un valor\n${AYUDA}`); return v; };
    if (a === "--nivel") o.nivel = valor();
    else if (a === "--perfil") o.perfil = valor();
    else if (a === "--dir-negocios") o.dirNegocios = path.resolve(valor());
    else if (a === "--json") o.json = true;
    else if (a === "--ayuda" || a === "-h") throw new ErrorUso(AYUDA);
    else if (a.startsWith("--")) throw new ErrorUso(`opción desconocida: ${a}\n${AYUDA}`);
    else if (!o.slug) o.slug = a;
    else throw new ErrorUso(`sobra "${a}"\n${AYUDA}`);
  }
  if (!o.slug) throw new ErrorUso(AYUDA);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(o.slug)) throw new ErrorUso(`slug no válido: ${o.slug}`);
  if (o.nivel && !NIVELES.includes(o.nivel)) throw new ErrorUso(`--nivel: ${o.nivel} no existe (valen: ${NIVELES.join(", ")})`);
  return o;
}

export function analizar(o, { raiz = RAIZ, env = process.env } = {}) {
  const dir = path.join(o.dirNegocios, o.slug);
  const fDatos = path.join(dir, "datos.json");
  if (!fs.existsSync(fDatos)) throw new ErrorUso(`no existe ${path.relative(process.cwd(), fDatos)}`);
  const d = JSON.parse(fs.readFileSync(fDatos, "utf8"));
  let extra = d.perfil || {};
  if (o.perfil) extra = { ...extra, ...JSON.parse(fs.readFileSync(o.perfil, "utf8")) };
  const raros = Object.keys(extra).filter((k) => !CAMPOS_PERFIL.includes(k));
  if (raros.length) throw new ErrorUso(`perfil: ${raros.join(", ")} no existe (valen: ${CAMPOS_PERFIL.join(", ")})`);
  const { perfil, de, errores } = perfilDe(d, extra);
  if (errores.length) throw new ErrorUso("perfil: " + errores.join("; "));
  const inv = inventario(dir, d);
  const herr = herramientas(raiz, env);
  const plan = seleccionar(perfil, inv, herr, { nivel: o.nivel, bancos: BANCOS });
  return { plan, de, inv, herr };
}

export function ejecutar(argv, { log = console.log, raiz, env } = {}) {
  const o = args(argv);
  const { plan, de, inv, herr } = analizar(o, { raiz, env });
  if (o.json) {
    log(JSON.stringify({ slug: o.slug, de, herramientas: herr, ...plan, bloque: bloque(plan, inv) }, null, 2));
  } else log(texto(o.slug, plan, { de, inv }));
  return plan;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { ejecutar(process.argv.slice(2)); }
  catch (e) {
    if (e instanceof ErrorUso || e instanceof SyntaxError) { console.error(e.message); process.exit(1); }
    throw e;
  }
}
