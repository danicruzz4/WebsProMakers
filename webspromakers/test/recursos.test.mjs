// Tests del selector de recursos multimedia (fase 2E): cinco sectores ficticios, variaciones del mismo sector,
// presupuesto y pagos, honestidad (IA, fotos de banco, material de prueba) y la orden npm run recursos.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
import { ESCENARIOS, crearEscenarios } from "./fixtures/recursos/escenarios.mjs";
import { ejecutar, analizar, args } from "../scripts/recursos.mjs";
import { seleccionar, techo } from "../scripts/recursos/selector.mjs";
import { perfilDe, inventario, medidas } from "../scripts/recursos/analizar.mjs";
import { bloque } from "../scripts/recursos/informe.mjs";
import { BANCOS, TOPE_NIVEL, SECTORES } from "../scripts/recursos/reglas.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const SIN_CLAVE = { PATH: process.env.PATH };
let tmp, neg;
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wpm-recursos-"));
  neg = path.join(tmp, "negocios");
  await crearEscenarios(neg);
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const plan = (slug, extra = [], env = SIN_CLAVE) => analizar(args([slug, "--dir-negocios", neg, ...extra]), { raiz: RAIZ, env }).plan;
const decision = (p, id) => p.recursos.find((r) => r.id === id).decision;
const HERR = { ffmpeg: true, pannellum: true, modelViewer: true, three: true, meshyClave: false };
const INV = (o = {}) => ({ fotos: { total: 6, horizontales: 5, de_banco: false }, videos: [], panoramas: [], glb: [], spline: null, productos: 0, multimedia: {}, ...o });
const PERFIL = (o = {}) => ({ sector: "restaurante", tipo: "restaurante", online: false, objetivo: "reservas", publico: { turistas: false, chino: false, datos_limitados: false }, estilo: "casual", gama: "media", presupuesto: "ninguno", en_frio: true, autorizado_pago: false, ...o });
const PANO = (archivo, origen = { herramienta: "insta360", ia: false, marca_agua: false }) => ({ archivo, ancho: 4096, alto: 2048, origen });

test("cinco sectores: cada uno con su combinación, su nivel y sus motivos", () => {
  const r = Object.fromEntries(Object.keys(ESCENARIOS).map((s) => [ESCENARIOS[s].sector, plan(s)]));
  for (const [sector, p] of Object.entries(r)) assert.equal(p.perfil.sector, sector, `sector deducido de ${sector}`);

  assert.deepEqual(r.restaurante.incluidos, ["video"], "restaurante: vídeo desde sus fotos reales");
  assert.equal(r.restaurante.nivel, "avanzado");
  assert.deepEqual(r.restaurante.automatico, ["video"], "el vídeo desde fotos se hace aquí gratis");
  assert.equal(decision(r.restaurante, "recorrido"), "pendiente", "360° útil para turistas, pero sin fotos 360°");
  assert.equal(decision(r.restaurante, "modelos"), "descartar", "platos en 3D, no");

  assert.deepEqual(r.hotel.incluidos.sort(), ["recorrido", "video"]);
  assert.equal(r.hotel.nivel, "premium");
  assert.equal(r.hotel.recursos.find((x) => x.id === "recorrido").valor, 5);

  assert.deepEqual(r.inmobiliaria.incluidos.sort(), ["escena", "recorrido", "video"]);
  assert.equal(r.inmobiliaria.perfil.estilo, "sobrio");
  assert.ok(r.inmobiliaria.avisos.some((a) => /confirma que es una foto 360° real/.test(a)), "panorámicas sin origen: pide confirmar");

  assert.deepEqual(r.clinica.incluidos, ["movimiento"], "clínica: solo movimiento discreto");
  assert.equal(r.clinica.nivel, "basico", "aunque el presupuesto llegue a avanzado, no se mete nada que no aporte");
  for (const id of ["video", "modelos", "escena", "spline"]) assert.equal(decision(r.clinica, id), "descartar", `clínica sin ${id}`);

  assert.ok(r.tienda.perfil.online, "tienda online deducida del texto");
  assert.deepEqual(r.tienda.incluidos, ["video"]);
  assert.equal(decision(r.tienda, "modelos"), "pendiente", "el 3D del producto aporta, pero necesita Meshy de pago o trabajo a mano");
  assert.equal(decision(r.tienda, "recorrido"), "descartar", "sin local que visitar");
  assert.ok(r.tienda.recursos.find((x) => x.id === "modelos").pendiente.some((f) => f.tipo === "intervencion" && /CC BY/.test(f.texto)), "alternativa gratis de Meshy web");

  // Lo recomendado = lo que entra ya + lo que entraría con el material o el servicio que falta.
  const combos = new Set(Object.values(r).map((p) => [...p.incluidos, ...p.pendientes.map((x) => x + "?")].sort().join("+")));
  assert.equal(combos.size, 5, "cinco sectores, cinco recomendaciones distintas");
  for (const p of Object.values(r)) {
    assert.equal(p.peso.antesLoadKB, 0, "nada pesado antes de load");
    assert.ok(p.peso.diferidoKB <= TOPE_NIVEL[p.techo].diferidoKB, "dentro del tope de su nivel");
    for (const x of p.recursos) { assert.ok(x.porque && x.motivos.length, `${x.id} justificado`); assert.ok(x.decision); }
  }
});

test("el mismo sector cambia según el material, el público y el presupuesto", () => {
  const conPanos = INV({ panoramas: [PANO("comedor.jpg")] });
  const frio = seleccionar(PERFIL({ publico: { turistas: true } }), conPanos, HERR);
  assert.deepEqual(frio.incluidos, ["video"], "en frío: un solo recurso pesado, el de más valor");
  assert.equal(frio.recursos.find((x) => x.id === "recorrido").decision, "otro_nivel");

  const pagado = seleccionar(PERFIL({ publico: { turistas: true }, presupuesto: "medio", en_frio: false }), conPanos, HERR);
  assert.deepEqual(pagado.incluidos.sort(), ["recorrido", "video"], "con presupuesto: vídeo y 360°");

  const sinFotos = seleccionar(PERFIL(), INV({ fotos: { total: 2, horizontales: 1, de_banco: false } }), HERR);
  assert.deepEqual(sinFotos.incluidos, ["movimiento"], "sin fotos para un vídeo: movimiento CSS y se pide el vídeo");
  assert.equal(sinFotos.recursos.find((x) => x.id === "video").decision, "pendiente");

  const limitado = seleccionar(PERFIL({ publico: { turistas: false, datos_limitados: true } }), INV(), HERR);
  assert.deepEqual(limitado.incluidos, ["movimiento"], "datos limitados: el vídeo baja de valor y se queda el CSS");

  const forzado = seleccionar(PERFIL(), INV(), HERR, { nivel: "basico" });
  assert.deepEqual(forzado.incluidos, ["movimiento"], "--nivel basico");
});

test("presupuesto y pagos: nunca se paga sin autorización expresa", () => {
  const conClave = { ...HERR, meshyClave: true };
  const tienda = (o) => PERFIL({ sector: "tienda", online: true, estilo: "moderno", presupuesto: "medio", en_frio: false, ...o });
  const inv = INV({ productos: 3 });
  const sinAut = seleccionar(tienda(), inv, conClave);
  assert.equal(sinAut.recursos.find((x) => x.id === "modelos").decision, "pendiente", "clave sí, autorización no: no se gasta");
  assert.deepEqual(sinAut.conPago, []);

  const aut = seleccionar(tienda({ autorizado_pago: true }), inv, conClave);
  assert.deepEqual(aut.conPago, ["modelos"], "autorizado y con presupuesto: Meshy entra con su coste");
  assert.match(aut.recursos.find((x) => x.id === "modelos").fuente.texto, /15-30 créditos/);
  assert.ok(bloque(aut, inv).notas.some((n) => /npm run meshy .*simula/.test(n)), "el bloque manda simular primero");

  const sinClaveAut = seleccionar(tienda({ autorizado_pago: true }), inv, HERR);
  assert.deepEqual(sinClaveAut.conPago, [], "autorizado pero sin MESHY_API_KEY: no se da por hecho");
  assert.equal(sinClaveAut.recursos.find((x) => x.id === "modelos").decision, "pendiente");

  const frioAut = seleccionar(tienda({ autorizado_pago: true, en_frio: true }), inv, conClave);
  assert.deepEqual(frioAut.conPago, [], "en frío no se paga aunque lo diga el perfil");
  const { techo: t, avisos } = techo(PERFIL({ en_frio: true }), "premium");
  assert.equal(t, "avanzado");
  assert.match(avisos[0], /propuesta en frío/);
  for (const s of Object.values(seleccionar(tienda({ autorizado_pago: true }), inv, conClave).recursos))
    for (const f of s.opciones) if (f.noIntegrado) assert.notEqual(s.fuente, f, "Hailuo no está integrado: nunca es la fuente");
});

test("honestidad: nada de IA en 360°, ni vídeos de fotos de banco, ni material de prueba como si fuera el local", () => {
  const ia = seleccionar(PERFIL({ sector: "hotel", presupuesto: "medio", en_frio: false }), INV({ panoramas: [PANO("ia.jpg", { herramienta: "skybox", ia: true })] }), HERR);
  assert.equal(ia.recursos.find((x) => x.id === "recorrido").decision, "pendiente", "panorámica con IA: no cuenta");
  assert.ok(ia.avisos.some((a) => /hecha con IA/.test(a)));

  const prueba = seleccionar(PERFIL({ sector: "hotel", presupuesto: "medio", en_frio: false }), INV({ panoramas: [PANO("t.jpg", { herramienta: "sintética (SVG)", ia: false })] }), HERR);
  assert.ok(!prueba.incluidos.includes("recorrido"), "panorámica de prueba: no es el local");

  const banco = seleccionar(PERFIL(), INV({ fotos: { total: 6, horizontales: 6, de_banco: true } }), HERR, { bancos: BANCOS });
  assert.ok(!banco.incluidos.includes("video"), "con fotos de banco no se hace un vídeo que parezca el local");
  assert.ok(banco.avisos.some((a) => /fotos son de banco/.test(a)));
  const videoBanco = seleccionar(PERFIL(), INV({ videos: [{ archivo: "v.mp4", origen: { herramienta: "ffmpeg sobre fotos de Unsplash", ia: false } }] }), HERR, { bancos: BANCOS });
  assert.ok(videoBanco.avisos.some((a) => /fotos de banco: no enseña el negocio real/.test(a)));

  const videoIA = seleccionar(PERFIL(), INV({ videos: [{ archivo: "v.mp4", origen: { herramienta: "hailuo", ia: true } }] }), HERR);
  assert.ok(videoIA.avisos.some((a) => /IA: el dueño tiene que aprobarlo/.test(a)), "vídeo con IA: aviso de aprobación");

  const vPrueba = seleccionar(PERFIL(), INV({ videos: [{ archivo: "t.mp4", origen: { herramienta: "sintética", ia: false } }], fotos: { total: 1, horizontales: 1, de_banco: false } }), HERR);
  assert.ok(!vPrueba.incluidos.includes("video"), "vídeo de prueba: no cuenta como material");
  const gPrueba = seleccionar(PERFIL({ sector: "tienda", presupuesto: "medio", en_frio: false }), INV({ glb: [{ archivo: "t.glb", bytes: 1, uso: "modelo", origen: { herramienta: "TEST sintético", ia: false } }] }), HERR);
  assert.ok(!gPrueba.incluidos.includes("modelos"), "modelo de prueba: no cuenta");
  const suelto = INV({ glb: [{ archivo: "x.glb", bytes: 1, uso: null, origen: null }] });
  const enTienda = seleccionar(PERFIL({ sector: "tienda", presupuesto: "medio", en_frio: false }), suelto, HERR);
  assert.ok(enTienda.recursos.find((x) => x.id === "escena").opciones.every((f) => f.tipo !== "material"), "en una tienda, un GLB suelto es un producto, no un espacio");
  assert.ok(enTienda.incluidos.includes("modelos"));

  const sobra = seleccionar(PERFIL(), INV({ multimedia: { modelos: [{ archivo: "plato.glb" }] }, glb: [{ archivo: "plato.glb", bytes: 1, uso: "modelo", origen: null }] }), HERR);
  assert.ok(sobra.avisos.some((a) => /Visor 3D con AR.*mejor quitarlo/.test(a)), "avisa de un recurso que no aporta");
});

test("herramientas: sin FFmpeg o sin visor, el recurso queda pendiente", () => {
  const sinFf = seleccionar(PERFIL(), INV(), { ...HERR, ffmpeg: false });
  assert.equal(sinFf.recursos.find((x) => x.id === "video").decision, "pendiente");
  assert.ok(sinFf.recursos.find((x) => x.id === "video").pendiente.some((f) => /falta FFmpeg/.test(f.texto)));
  const sinVisor = seleccionar(PERFIL({ sector: "hotel", presupuesto: "medio", en_frio: false }), INV({ panoramas: [PANO("p.jpg")] }), { ...HERR, pannellum: false });
  assert.equal(sinVisor.recursos.find((x) => x.id === "recorrido").decision, "pendiente");
});

test("perfil deducido: sector por palabras enteras, público, gama y estilo", () => {
  const p = (d, e) => perfilDe({ idiomas: ["en", "ms"], ...d }, e);
  assert.equal(p({ nombre: "Dinner Space", nicho: "restaurant" }).perfil.sector, "restaurante", "«inn» en «dinner» y «spa» en «space» no cuentan");
  assert.equal(p({ nombre: "Laguna Inn" }).perfil.sector, "hotel");
  assert.equal(p({ nombre: "海鲜餐厅" }).perfil.sector, "restaurante", "palabras en chino");
  assert.equal(p({ nombre: "X" }).perfil.sector, "otro");
  assert.equal(p({ nombre: "X", idiomas: ["en", "ms", "zh"] }).perfil.publico.turistas, true, "página en chino: turistas");
  assert.equal(p({ nombre: "X", zona: "Padang Matsirat" }).perfil.publico.turistas, null, "sin pistas: desconocido, no «local» (H6)");
  assert.equal(p({ nombre: "X", zona: "Padang Matsirat" }, { publico: { turistas: false } }).perfil.publico.turistas, false, "indicado: local");
  const gama = p({ nombre: "Resort", nicho: "hotel", oferta: { categorias: [{ items: [{ precio: "900" }, { precio: "700" }] }] } });
  assert.equal(gama.perfil.gama, "alta");
  assert.equal(gama.perfil.estilo, "elegante", "gama alta: estilo elegante");
  assert.equal(p({ nombre: "X", nicho: "cafe", fuentes: { titulos: "Cormorant Garamond" } }).perfil.estilo, "elegante");
  assert.equal(p({ nombre: "X" }, { sector: "clinica" }).perfil.estilo, "sobrio");
  assert.equal(p({ nombre: "X" }).perfil.presupuesto, "ninguno", "sin presupuesto: no se gasta");
  assert.equal(p({ nombre: "X" }).perfil.en_frio, true);
  assert.match(p({ nombre: "X" }, { sector: "barco" }).errores[0], /no existe/);
});

test("auditoría H2-H7: 3D sin Three.js doble, vídeo inmobiliario, estilo, fotos de terceros, público y 360° económico", async () => {
  const val = (p, id) => p.recursos.find((r) => r.id === id).valor;
  // H2: visor 3D y escena no se combinan solos (cada uno trae su Three.js); si ya están los dos en datos.json, se respetan con aviso.
  const glbs = [{ archivo: "bolso.glb", bytes: 5e5, uso: "modelo", origen: { herramienta: "cliente", ia: false } }, { archivo: "tienda.glb", bytes: 5e5, uso: "escena", origen: { herramienta: "cliente", ia: false } }];
  const previo = SECTORES.tienda.valor.escena;
  SECTORES.tienda.valor.escena = 5;
  try {
    const tienda = PERFIL({ sector: "tienda", presupuesto: "alto", en_frio: false });
    const solo = seleccionar(tienda, INV({ glb: glbs }), HERR);
    assert.equal(solo.incluidos.filter((id) => id === "modelos" || id === "escena").length, 1, "solo uno de los dos");
    assert.match(solo.recursos.find((r) => r.decision === "descartar" && (r.id === "modelos" || r.id === "escena")).porque, /dos veces/);
    const pedidos = seleccionar(tienda, INV({ glb: glbs, multimedia: { modelos: [{ archivo: "bolso.glb" }], escena: { archivo: "tienda.glb" } } }), HERR);
    assert.ok(pedidos.incluidos.includes("modelos") && pedidos.incluidos.includes("escena"), "pedidos en datos.json: se dejan los dos");
    assert.ok(pedidos.avisos.some((a) => /dos veces/.test(a)));
  } finally { SECTORES.tienda.valor.escena = previo; }
  // H3: en inmobiliaria el estilo sobrio no resta al vídeo; en clínica sí.
  const inmo = seleccionar(PERFIL({ sector: "inmobiliaria", estilo: "sobrio", gama: "desconocida" }), INV(), HERR);
  assert.equal(val(inmo, "video"), 4);
  assert.equal(decision(inmo, "video"), "incluir", "vídeo desde las fotos de la propiedad");
  assert.equal(val(seleccionar(PERFIL({ sector: "clinica", estilo: "sobrio" }), INV(), HERR), "video"), 1);
  // H4: en gama económica, las fuentes con serifa (elegidas por nosotros) no hacen el estilo "elegante".
  const barato = perfilDe({ nombre: "Warung", nicho: "restaurant", idiomas: ["en", "ms"], fuentes: { titulos: "DM Serif Display" }, oferta: { categorias: [{ items: [{ precio: "5" }, { precio: "6" }] }] } });
  assert.equal(barato.perfil.gama, "economica");
  assert.equal(barato.perfil.estilo, "casual");
  assert.match(barato.de.estilo, /gama económica/);
  // H5: fotos de Google Maps o notas que piden permiso: valen para la demo, pero el vídeo desde fotos queda pendiente.
  const d = path.join(tmp, "terceros");
  fs.mkdirSync(path.join(d, "fotos"), { recursive: true });
  for (const n of ["a", "b", "c"]) await sharp({ create: { width: 1800, height: 1200, channels: 3, background: "#777" } }).jpeg().toFile(path.join(d, "fotos", `${n}.jpg`));
  const invG = inventario(d, { fotos: { portada: "https://lh3.googleusercontent.com/gps-cs-s/abc=w1600" } });
  assert.match(invG.fotos.terceros, /googleusercontent\.com/);
  assert.match(inventario(d, { notas_internas: "Fotos de la ficha de Google Maps: pedir permiso antes de la web definitiva." }).fotos.terceros, /permiso/);
  assert.equal(inventario(d, { fotos: { portada: "a.jpg" } }).fotos.terceros, null, "fotos propias");
  assert.equal(inventario(d, { notas_internas: "Pedir permiso para usar el logo." }).fotos.terceros, null, "permiso que no es de fotos");
  const conTerceros = seleccionar(PERFIL({ sector: "hotel" }), invG, HERR);
  assert.equal(decision(conTerceros, "video"), "pendiente");
  assert.ok(conTerceros.recursos.find((r) => r.id === "video").pendiente.some((f) => /terceros/.test(f.texto)));
  assert.ok(conTerceros.avisos.some((a) => /Fotos de terceros/.test(a)));
  // H6: sin pistas, el público es desconocido (con aviso), no "local".
  const desconocido = seleccionar(PERFIL({ publico: { turistas: null, chino: false, datos_limitados: false } }), INV(), HERR);
  assert.ok(desconocido.avisos.some((a) => /Público desconocido/.test(a)));
  assert.ok(!seleccionar(PERFIL({ sector: "clinica", publico: { turistas: null } }), INV(), HERR).avisos.some((a) => /Público desconocido/.test(a)), "en clínicas no cambia nada");
  // H7: gama económica resta 1 al 360°.
  assert.equal(val(seleccionar(PERFIL({ publico: { turistas: true }, gama: "economica" }), INV(), HERR), "recorrido"), 3);
  assert.equal(val(seleccionar(PERFIL({ publico: { turistas: true }, gama: "media" }), INV(), HERR), "recorrido"), 4);
});

test("inventario: medidas, panorámicas, fotos de banco y lo que ya está en datos.json", async () => {
  const d = path.join(tmp, "inv");
  fs.mkdirSync(path.join(d, "fotos"), { recursive: true });
  fs.mkdirSync(path.join(d, "media"), { recursive: true });
  await sharp({ create: { width: 1800, height: 1000, channels: 3, background: "#888" } }).png().toFile(path.join(d, "fotos", "a.png"));
  await sharp({ create: { width: 1700, height: 900, channels: 3, background: "#888" } }).webp().toFile(path.join(d, "fotos", "b.webp"));
  await sharp({ create: { width: 2048, height: 1024, channels: 3, background: "#888" } }).jpeg().toFile(path.join(d, "fotos", "pano.jpg"));
  await sharp({ create: { width: 1000, height: 1600, channels: 3, background: "#888" } }).jpeg().toFile(path.join(d, "fotos", "c.jpg"));
  assert.deepEqual(medidas(path.join(d, "fotos", "a.png")), { ancho: 1800, alto: 1000 });
  assert.deepEqual(medidas(path.join(d, "fotos", "b.webp")), { ancho: 1700, alto: 900 });
  assert.deepEqual(medidas(path.join(d, "fotos", "c.jpg")), { ancho: 1000, alto: 1600 });
  fs.writeFileSync(path.join(d, "media", "v.mp4"), "x");
  fs.writeFileSync(path.join(d, "media", "s.splinecode"), "x");
  const inv = inventario(d, { fotos: { portada: "https://images.unsplash.com/photo-1" }, multimedia: { portada: { tipo: "video", archivo: "v.mp4", origen: { herramienta: "cliente", ia: false } } } });
  assert.equal(inv.fotos.total, 3);
  assert.equal(inv.fotos.horizontales, 2);
  assert.equal(inv.fotos.de_banco, true, "foto de Unsplash");
  assert.deepEqual(inv.panoramas.map((x) => x.archivo), ["pano.jpg"]);
  assert.equal(inv.videos[0].origen.herramienta, "cliente");
  assert.equal(inv.spline.archivo, "s.splinecode");
});

test("npm run recursos: informe, JSON, bloque para datos.json y errores de uso", () => {
  const lineas = [];
  ejecutar(["prueba-hotel-recursos", "--dir-negocios", neg], { log: (s) => lineas.push(s), raiz: RAIZ, env: SIN_CLAVE });
  const txt = lineas.join("\n");
  for (const t of ["## Perfil", "**Nivel: premium**", "## Decisión por recurso", "## Rendimiento que se mantiene", "## Bloque para datos.json", "RELLENAR"]) assert.ok(txt.includes(t), t);

  const out = [];
  ejecutar(["prueba-hotel-recursos", "--dir-negocios", neg, "--json"], { log: (s) => out.push(s), raiz: RAIZ, env: SIN_CLAVE });
  const j = JSON.parse(out.join(""));
  assert.equal(j.bloque.multimedia.recorrido.escenas.length, 3);
  assert.equal(j.bloque.multimedia.recorrido.escenas[0].origen, "RELLENAR", "el origen no se inventa");
  assert.equal(j.bloque.multimedia.portada.archivo, "portada-fotos.mp4");
  assert.equal(j.herramientas.meshyClave, false);
  assert.ok(!JSON.stringify(j).includes("msy_"), "nunca una clave en la salida");

  const perfil = path.join(tmp, "perfil.json");
  fs.writeFileSync(perfil, JSON.stringify({ presupuesto: "ninguno", color: "rojo" }));
  assert.throws(() => plan("prueba-hotel-recursos", ["--perfil", perfil]), /color no existe/);
  fs.writeFileSync(perfil, JSON.stringify({ presupuesto: "bajo" }));
  assert.equal(plan("prueba-hotel-recursos", ["--perfil", perfil]).techo, "avanzado", "--perfil manda sobre datos.json");
  assert.throws(() => args([]), /Uso/);
  assert.throws(() => args(["x", "--nivel", "oro"]), /no existe/);
  assert.throws(() => args(["../x"]), /slug no válido/);
  assert.throws(() => plan("no-existe"), /no existe/);

  const r = spawnSync(process.execPath, [path.join(RAIZ, "scripts", "recursos.mjs"), "prueba-clinica-recursos", "--dir-negocios", neg], { encoding: "utf8", env: SIN_CLAVE });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\*\*Nivel: básico\*\*/);
  const mal = spawnSync(process.execPath, [path.join(RAIZ, "scripts", "recursos.mjs"), "--nivel"], { encoding: "utf8" });
  assert.equal(mal.status, 1);
});
