// Selector de recursos multimedia (fase 2E). Función pura: recibe el perfil del negocio, el material que hay y las
// herramientas disponibles, y devuelve qué recursos usar, por qué, de dónde sale cada uno y qué falta.
// No toca archivos, no llama a servicios y no gasta nada: el plan se aplica a mano en datos.json y se genera con npm run demo.
import { NIVELES, TOPE_NIVEL, UMBRAL, RECURSOS, ORDEN, SECTORES, AJUSTES, COMPROBACIONES, NOMBRE_NIVEL } from "./reglas.mjs";

const idx = (n) => NIVELES.indexOf(n);
const minNivel = (a, b) => (idx(a) <= idx(b) ? a : b);

// Hasta qué nivel se puede llegar: lo pide el usuario (--nivel) o sale del presupuesto. Una propuesta en frío no pasa de avanzado.
export function techo(perfil, pedido) {
  const avisos = [];
  let t = pedido || { ninguno: "avanzado", bajo: "avanzado", medio: "premium", alto: "premium" }[perfil.presupuesto] || "avanzado";
  if (perfil.en_frio && idx(t) > idx("avanzado")) {
    if (pedido) avisos.push(`Nivel ${NOMBRE_NIVEL[pedido]} pedido en una propuesta en frío: se deja en avanzado (solo material propio y gratis hasta que el cliente diga que sí).`);
    t = "avanzado";
  }
  return { techo: t, avisos };
}

// Pagar solo si el perfil lo autoriza expresamente, hay presupuesto y no es una propuesta en frío.
export const pagoPermitido = (p) => p.autorizado_pago === true && ["medio", "alto"].includes(p.presupuesto) && !p.en_frio;

const esIA = (o) => o && o.ia === true;
const deBanco = (o, bancos) => o && typeof o.herramienta === "string" && bancos.some((b) => o.herramienta.toLowerCase().includes(b));
// Material de prueba (sintético, rotulado TEST): vale para probar la web, nunca para enseñar el negocio.
const dePrueba = (o) => o && typeof o.herramienta === "string" && /sint[eé]tic|prueba|\btest\b|ficticio/i.test(o.herramienta);
// Sectores que venden un espacio: un GLB sin usar se toma como el espacio (escena); en los demás, como un producto.
const ESPACIOS = ["hotel", "inmobiliaria", "eventos", "restaurante", "cafe", "belleza", "gimnasio", "clinica", "servicios"];
export const panoUsable = (p) => !esIA(p.origen) && !dePrueba(p.origen);

// De dónde puede salir cada recurso con lo que hay. tipo: material (listo) · generable (gratis, aquí) · pago · intervencion
// (trabajo a mano o cuenta gratuita) · falta (hacen falta archivos) · bloqueado (sería inventar).
export function fuentes(id, perfil, inv, herr, { bancos = [] } = {}) {
  const pago = pagoPermitido(perfil);
  const o = [];
  if (id === "movimiento") {
    o.push({ tipo: "generable", texto: "la foto de portada que ya hay, con CSS (0 KB)" });
  } else if (id === "video") {
    for (const v of inv.videos) {
      if (deBanco(v.origen, bancos)) o.push({ tipo: "bloqueado", texto: `vídeo ${v.archivo} hecho con fotos de banco: no enseña el negocio real` });
      else if (dePrueba(v.origen)) o.push({ tipo: "bloqueado", texto: `vídeo ${v.archivo}: material de prueba (${v.origen.herramienta}), no es el negocio` });
      else if (esIA(v.origen)) o.push({ tipo: "material", archivo: v.archivo, texto: `vídeo ${v.archivo} (hecho con IA: el dueño tiene que aprobarlo)`, aviso: true });
      else o.push({ tipo: "material", archivo: v.archivo, texto: `vídeo ${v.archivo}${v.origen ? "" : " (sin origen: confirma que es del negocio)"}`, aviso: !v.origen });
    }
    if (inv.fotos.horizontales >= 3) {
      if (inv.fotos.de_banco) o.push({ tipo: "bloqueado", texto: "vídeo desde fotos: las fotos son de banco, el vídeo parecería el local sin serlo" });
      else if (inv.fotos.terceros) o.push({ tipo: "intervencion", texto: `vídeo desde fotos: son de terceros (${inv.fotos.terceros}); pedir permiso al negocio o fotos propias antes de hacerlo` });
      else if (herr.ffmpeg) o.push({ tipo: "generable", texto: `vídeo con zoom lento sobre 3-4 fotos reales del negocio (${inv.fotos.horizontales} horizontales ≥ 1600 px), FFmpeg, gratis` });
      else o.push({ tipo: "falta", texto: "vídeo desde fotos: falta FFmpeg (npm install instala ffmpeg-static)" });
    }
    o.push({ tipo: "falta", texto: "pedir al negocio 6-12 s de vídeo estable, horizontal y vertical, sin texto quemado" });
    o.push({ tipo: "pago", texto: "vídeo con IA desde una foto real (Hailuo): sin integrar, de pago y sin uso comercial en el plan gratis", noIntegrado: true });
  } else if (id === "recorrido") {
    for (const pnr of inv.panoramas) {
      if (esIA(pnr.origen)) o.push({ tipo: "bloqueado", texto: `${pnr.archivo}: panorámica hecha con IA; un 360° tiene que enseñar el local real` });
      else if (dePrueba(pnr.origen)) o.push({ tipo: "bloqueado", texto: `${pnr.archivo}: panorámica de prueba (${pnr.origen.herramienta}), no es el local` });
      else o.push({ tipo: "material", texto: `${pnr.archivo} (${pnr.ancho}×${pnr.alto})${pnr.origen ? "" : " (sin origen: confirma que es una foto 360° real del local)"}`, aviso: !pnr.origen });
    }
    o.push({ tipo: "falta", texto: "fotos 360° reales: equirectangulares 2:1 de ≥ 2048 px (cámara 360° o móvil), una por espacio, con luz de día" });
  } else if (id === "modelos") {
    for (const g of inv.glb.filter((x) => x.uso === "modelo" || (x.uso == null && !ESPACIOS.includes(perfil.sector)))) {
      if (dePrueba(g.origen)) o.push({ tipo: "bloqueado", texto: `${g.archivo}: modelo de prueba (${g.origen.herramienta})` });
      else o.push({ tipo: "material", archivo: g.archivo, texto: `modelo ${g.archivo}${esIA(g.origen) ? " (IA: el dueño lo aprueba)" : g.uso == null ? " (sin usar: confirma que es el producto)" : ""}`, aviso: esIA(g.origen) || g.uso == null });
    }
    if (inv.productos > 0) {
      const fotosProd = "fotos del producto real con fondo limpio";
      if (herr.meshyClave && pago) o.push({ tipo: "pago", listo: true, texto: `Meshy desde ${fotosProd} (npm run meshy, ~15-30 créditos por modelo, pago autorizado)`, creditos: [15, 30] });
      else o.push({ tipo: "pago", texto: `Meshy desde ${fotosProd} (npm run meshy): ~15-30 créditos por modelo, necesita plan Pro, MESHY_API_KEY y vuestra autorización`, creditos: [15, 30] });
      o.push({ tipo: "intervencion", texto: "Meshy web con cuenta gratis: generar a mano y bajar el GLB (licencia CC BY 4.0, el crédito sale solo)" });
    }
    o.push({ tipo: "falta", texto: "el GLB del producto si lo tiene, o 20-40 fotos alrededor del producto con fondo neutro" });
  } else if (id === "escena") {
    for (const g of inv.glb.filter((x) => x.uso === "escena" || (x.uso == null && ESPACIOS.includes(perfil.sector)))) {
      if (dePrueba(g.origen)) o.push({ tipo: "bloqueado", texto: `${g.archivo}: escena de prueba (${g.origen.herramienta})` });
      else o.push({ tipo: "material", archivo: g.archivo, texto: `modelo del espacio ${g.archivo}${g.uso == null ? " (sin usar: confirma que es un espacio y no un objeto)" : ""}`, aviso: g.uso == null });
    }
    o.push({ tipo: "falta", texto: "el modelo 3D del espacio (del arquitecto o del promotor; GLB, o FBX/OBJ y se pasa con Blender). Meshy no sirve para espacios" });
  } else if (id === "spline") {
    if (inv.spline) o.push({ tipo: "material", texto: `escena de Spline ya exportada${inv.spline.marca_agua ? " (con logo del plan gratis: solo para la demo)" : ""}`, aviso: !!inv.spline.marca_agua });
    o.push({ tipo: "intervencion", texto: "diseñarla en Spline (cuenta gratis, con logo; el plan Hobby de pago lo quita para la web definitiva)" });
  }
  return o;
}

// Mejor fuente disponible ahora (material > generable > pago autorizado). Si no hay, la primera que haría falta.
function elegirFuente(op, perfil) {
  const pago = pagoPermitido(perfil);
  // Un servicio de pago solo cuenta si está listo de verdad: clave puesta, presupuesto y autorización (f.listo).
  const disp = op.find((f) => f.tipo === "material") || op.find((f) => f.tipo === "generable") || (pago && op.find((f) => f.tipo === "pago" && f.listo));
  const bloqueado = op.filter((f) => f.tipo === "bloqueado");
  return { disponible: disp || null, bloqueado, pendiente: op.filter((f) => ["falta", "intervencion", "pago"].includes(f.tipo)) };
}

function pesoDiferido(id, inv) {
  const r = RECURSOS[id];
  if (id === "video") return r.diferidoKB;
  if (id === "recorrido") return r.libreriaKB + r.porUnidadKB * Math.max(1, Math.min(inv.panoramas.filter(panoUsable).length, 6));
  if (id === "modelos") return r.libreriaKB + r.porUnidadKB * Math.max(1, Math.min(inv.glb.filter((g) => g.uso !== "escena").length, r.max));
  if (r.libreriaKB) return r.libreriaKB + r.porUnidadKB;
  return 0;
}

/**
 * @param {object} perfil   sector, tipo, online, objetivo, publico{turistas,chino,datos_limitados}, estilo, gama, presupuesto, en_frio, autorizado_pago
 * @param {object} inv      fotos{total,horizontales,de_banco,terceros}, videos[], panoramas[], glb[], spline, productos, multimedia
 * @param {object} herr     ffmpeg, pannellum, modelViewer, three, meshyClave
 * @param {object} opciones nivel (forzado), bancos (palabras de fotos de banco)
 */
export function seleccionar(perfil, inv, herr, opciones = {}) {
  const sector = SECTORES[perfil.sector] || SECTORES.otro;
  const { techo: t, avisos } = techo(perfil, opciones.nivel);
  const tope = TOPE_NIVEL[t];
  const libreria = { recorrido: "pannellum", modelos: "modelViewer", escena: "three" };

  // 1. Puntuar cada recurso: valor del sector + ajustes del perfil.
  const rec = ORDEN.map((id) => {
    const motivos = [`${perfil.sector in SECTORES ? perfil.sector : "otro sector"}: ${sector.por[id]}`];
    let valor = sector.valor[id];
    for (const [cond, r, delta, motivo] of AJUSTES) if (r === id && cond(perfil)) { valor += delta; motivos.push(`${delta > 0 ? "+" : ""}${delta}: ${motivo}`); }
    valor = Math.max(0, Math.min(5, valor));
    const op = fuentes(id, perfil, inv, herr, opciones);
    const f = elegirFuente(op, perfil);
    const sinLibreria = libreria[id] && herr[libreria[id]] === false;
    return { id, ...RECURSOS[id], valor, motivos, opciones: op, fuente: f.disponible, bloqueado: f.bloqueado, pendiente: f.pendiente, sinLibreria, pesoKB: { antesLoad: 0, diferido: pesoDiferido(id, inv) } };
  });
  const por = Object.fromEntries(rec.map((r) => [r.id, r]));

  // 2. Elegir los pesados: más valor primero; a igual valor, el que ya tiene material y el más ligero.
  const prioridad = (r) => [r.valor, r.fuente?.tipo === "material" ? 2 : r.fuente?.tipo === "generable" ? 1 : 0, -r.pesoKB.diferido];
  const cmp = (a, b) => { const x = prioridad(a), y = prioridad(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };
  const pesados = rec.filter((r) => r.pesado).sort(cmp);
  let usados = 0, diferido = 0;
  // Visor 3D (model-viewer) y escena (Three.js) llevan cada uno su Three.js: juntos se cargaría dos veces. Solo si ya
  // están los dos en datos.json (los habéis pedido) se dejan juntos.
  const puestos = puestosEnDatos(inv.multimedia);
  const ambos3D = puestos.includes("modelos") && puestos.includes("escena");
  for (const r of pesados) {
    if (r.valor < UMBRAL.pesado) { r.decision = "descartar"; r.porque = r.valor <= 1 ? "no aporta en este negocio" : "aporta poco para lo que pesa"; continue; }
    if (idx(r.nivel) > idx(t)) { r.decision = "otro_nivel"; r.porque = `aporta, pero es de nivel ${NOMBRE_NIVEL[r.nivel]} (el techo es ${NOMBRE_NIVEL[t]})`; continue; }
    if (r.id === "spline" && por.escena.decision === "incluir") { r.decision = "descartar"; r.porque = "ya hay escena 3D (Three.js): dos escenas 3D sobran"; continue; }
    if (r.id === "escena" && por.spline.decision === "incluir") { r.decision = "descartar"; r.porque = "ya hay escena de Spline"; continue; }
    const otro3D = { modelos: "escena", escena: "modelos" }[r.id];
    if (otro3D && !ambos3D && por[otro3D].decision === "incluir") { r.decision = "descartar"; r.porque = `ya hay ${por[otro3D].nombre}: con los dos, Three.js se cargaría dos veces (~455 KB comprimidos). Si los queréis juntos, ponedlos en datos.json`; continue; }
    if (r.sinLibreria) { r.decision = "pendiente"; r.porque = "falta el visor en public/vendor/ (vuelve a generarlo o instálalo)"; continue; }
    if (!r.fuente) {
      r.decision = "pendiente";
      r.porque = r.bloqueado.length && !r.pendiente.length ? "solo hay material que no se puede usar" : "aporta, pero falta material o un servicio";
      continue;
    }
    if (usados >= tope.pesados) { r.decision = "otro_nivel"; r.porque = `aporta, pero el nivel ${NOMBRE_NIVEL[t]} admite ${tope.pesados} recurso(s) pesado(s)`; continue; }
    if (diferido + r.pesoKB.diferido > tope.diferidoKB) { r.decision = "otro_nivel"; r.porque = `pasaría de ${tope.diferidoKB} KB diferidos del nivel ${NOMBRE_NIVEL[t]}`; continue; }
    r.decision = "incluir"; usados++; diferido += r.pesoKB.diferido;
    r.porque = r.fuente.tipo === "pago" ? "aporta y el pago está autorizado" : r.fuente.tipo === "generable" ? "aporta y se puede hacer gratis aquí" : "aporta y el material ya está";
  }
  // 3. Movimiento CSS: siempre que la portada no sea un vídeo y aporte. Es el recurso del nivel básico.
  const mov = por.movimiento;
  if (por.video.decision === "incluir") { mov.decision = "descartar"; mov.porque = "la portada ya es un vídeo"; }
  else if (mov.valor >= UMBRAL.movimiento) { mov.decision = "incluir"; mov.porque = "aporta, no pesa nada y no necesita material nuevo"; }
  else { mov.decision = "descartar"; mov.porque = "no aporta lo suficiente"; }

  // 4. Nivel resultante: el de lo que de verdad se usa (no se sube de nivel por subir).
  const incl = rec.filter((r) => r.decision === "incluir");
  const nPes = incl.filter((r) => r.pesado).length;
  const nivel = nPes === 0 ? "basico" : nPes === 1 && incl.every((r) => idx(r.nivel) <= idx("avanzado")) ? "avanzado" : "premium";

  // 5. Qué se hace solo, qué necesita a alguien, y avisos de honestidad.
  for (const r of rec) for (const b of r.bloqueado) avisos.push(`${r.nombre}: ${b.texto}.`);
  for (const r of incl) if (r.fuente.aviso) avisos.push(`${r.nombre}: ${r.fuente.texto}.`);
  if (inv.fotos.terceros && !inv.fotos.de_banco) avisos.push(`Fotos de terceros (${inv.fotos.terceros}): valen para enseñar la demo, pero la web definitiva y cualquier vídeo con ellas necesitan permiso del negocio o fotos propias.`);
  if (perfil.publico.turistas == null && ["hotel", "inmobiliaria", "restaurante", "cafe", "tours", "eventos"].includes(perfil.sector)) avisos.push("Público desconocido (no hay idioma chino ni zona turística concreta): si vende sobre todo a turistas, indica perfil.publico.turistas: true (sube el 360° y el vídeo).");
  if (inv.fotos.de_banco) avisos.push("Las fotos son de banco (no del negocio): sirven para una demo, pero la web real necesita fotos del negocio. No se presentan como el local.");
  if (ambos3D) avisos.push("datos.json tiene visor 3D y escena 3D: si el visitante abre los dos, Three.js se carga dos veces (~455 KB comprimidos de más).");
  // Recursos ya puestos en datos.json que no aportan para este negocio.
  for (const id of puestos) if (por[id].valor < (id === "movimiento" ? UMBRAL.movimiento : UMBRAL.pesado)) avisos.push(`datos.json ya tiene «${por[id].nombre}», que aquí vale ${por[id].valor}/5 (${sector.por[id]}): mejor quitarlo salvo que el dueño lo pida.`);

  return {
    perfil, techo: t, nivel, pago: pagoPermitido(perfil), recursos: rec,
    incluidos: incl.map((r) => r.id),
    automatico: incl.filter((r) => r.fuente.tipo === "generable").map((r) => r.id),
    listos: incl.filter((r) => r.fuente.tipo === "material").map((r) => r.id),
    conPago: incl.filter((r) => r.fuente.tipo === "pago").map((r) => r.id),
    pendientes: rec.filter((r) => r.decision === "pendiente").map((r) => r.id),
    peso: { antesLoadKB: 0, diferidoKB: diferido, topeDiferidoKB: tope.diferidoKB },
    comprobaciones: COMPROBACIONES,
    avisos,
    puestos
  };
}

export function puestosEnDatos(m = {}) {
  const r = [];
  if (m.portada?.tipo === "movimiento") r.push("movimiento");
  if (m.portada?.tipo === "video") r.push("video");
  if (m.recorrido) r.push("recorrido");
  if (m.modelos?.length) r.push("modelos");
  if (m.escena) r.push("escena");
  if (m.spline) r.push("spline");
  return r;
}
