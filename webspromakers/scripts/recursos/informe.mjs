// Informe del selector (fase 2E): el plan en texto para leerlo en la terminal y el bloque "multimedia" para datos.json.
import { NOMBRE_NIVEL } from "./reglas.mjs";
import { panoUsable } from "./selector.mjs";

const DECISION = { incluir: "✅ incluir", pendiente: "⏳ cuando haya material", otro_nivel: "⬆️ otro nivel", descartar: "— descartar" };
const FUENTE = { material: "material listo", generable: "se hace aquí gratis", pago: "de pago", intervencion: "trabajo a mano", falta: "falta material", bloqueado: "no se puede usar" };
const RELLENAR = "RELLENAR";

const fila = (c) => `| ${c.map((x) => String(x).replace(/\|/g, "/")).join(" | ")} |`;

/** Bloque "multimedia" sugerido para datos.json: solo con lo incluido; lo que no se sabe va como RELLENAR (el generador lo rechaza hasta completarlo). */
export function bloque(plan, inv) {
  const m = inv.multimedia || {};
  const out = {};
  const r = Object.fromEntries(plan.recursos.map((x) => [x.id, x]));
  const notas = [];
  if (r.movimiento.decision === "incluir") out.portada = { tipo: "movimiento" };
  if (r.video.decision === "incluir") {
    if (m.portada?.tipo === "video") out.portada = m.portada;
    else if (r.video.fuente.tipo === "material") {
      const v = inv.videos.find((x) => x.archivo === r.video.fuente.archivo);
      out.portada = { tipo: "video", archivo: v.archivo, origen: v.origen || RELLENAR };
    } else {
      out.portada = { tipo: "video", archivo: "portada-fotos.mp4", origen: { herramienta: "ffmpeg (zoom lento sobre fotos reales del negocio)", ia: false, marca_agua: false } };
      notas.push("Crea antes media/portada-fotos.mp4 con 3-4 fotos reales del negocio (receta de FFmpeg de la Skill, sección vídeo).");
    }
  }
  if (r.recorrido.decision === "incluir") {
    out.recorrido = m.recorrido || {
      escenas: inv.panoramas.filter(panoUsable).slice(0, 6).map((p, i) => ({
        id: p.archivo.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `escena-${i + 1}`,
        archivo: p.archivo, titulo: RELLENAR, origen: p.origen || RELLENAR
      }))
    };
  }
  if (r.modelos.decision === "incluir") {
    if (m.modelos?.length) out.modelos = m.modelos;
    else if (r.modelos.fuente.tipo === "pago") notas.push("Modelos: primero npm run meshy -- imagen <slug> <id> --fotos … (simula); con vuestra autorización, --ejecutar --max-creditos N. El comando imprime el bloque.");
    else out.modelos = inv.glb.filter((g) => r.modelos.opciones.some((f) => f.tipo === "material" && f.archivo === g.archivo)).slice(0, 3).map((g) => ({ id: g.archivo.replace(/\.glb$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "-"), archivo: g.archivo, poster: RELLENAR, nombre: RELLENAR, origen: g.origen || RELLENAR }));
  }
  if (r.escena.decision === "incluir") {
    const g = inv.glb.find((x) => x.archivo === r.escena.fuente.archivo);
    out.escena = m.escena || { archivo: g.archivo, poster: RELLENAR, origen: g.origen || RELLENAR };
  }
  if (r.spline.decision === "incluir") out.spline = m.spline || { archivo: inv.spline.archivo, poster: RELLENAR, origen: RELLENAR };
  return { multimedia: out, notas };
}

export function texto(slug, plan, { de = {}, inv } = {}) {
  const p = plan.perfil;
  const L = [];
  L.push(`# Recursos multimedia: ${slug}`, "");
  L.push("## Perfil", "", fila(["Dato", "Valor", "De dónde sale"]), fila(["---", "---", "---"]));
  L.push(fila(["Sector", `${p.sector}${p.tipo && p.tipo !== p.sector ? ` (${p.tipo})` : ""}${p.online ? ", online" : ""}`, de.sector || "indicado"]));
  L.push(fila(["Objetivo de la web", p.objetivo, "según el sector"]));
  L.push(fila(["Público", [p.publico.turistas === true ? "turistas" : p.publico.turistas === false ? "local" : "desconocido", p.publico.chino ? "chino" : null, p.publico.datos_limitados ? "datos limitados" : null].filter(Boolean).join(", "), de.turistas || "indicado"]));
  L.push(fila(["Estilo", p.estilo, de.estilo || "indicado"]));
  L.push(fila(["Gama", p.gama, de.gama || "indicada"]));
  L.push(fila(["Presupuesto", `${p.presupuesto}${p.en_frio ? " · propuesta en frío" : ""}${plan.pago ? " · pago autorizado" : " · sin pagos"}`, de.presupuesto || "indicado"]));
  L.push("");
  L.push(`**Nivel: ${NOMBRE_NIVEL[plan.nivel]}** (techo por presupuesto: ${NOMBRE_NIVEL[plan.techo]}). Antes de cargar la página: ${plan.peso.antesLoadKB} KB extra. Después o al pulsar: ~${plan.peso.diferidoKB} KB (tope del nivel ${plan.peso.topeDiferidoKB} KB).`, "");
  L.push("## Decisión por recurso", "", fila(["Recurso", "Decisión", "Valor", "Por qué", "De dónde sale", "Peso diferido"]), fila(["---", "---", "---", "---", "---", "---"]));
  for (const r of plan.recursos) {
    const f = r.fuente || r.pendiente[0] || r.bloqueado[0];
    L.push(fila([r.nombre, DECISION[r.decision], `${r.valor}/5`, `${r.porque}. ${r.motivos.join("; ")}`, f ? `${FUENTE[f.tipo]}: ${f.texto}` : "—", r.decision === "descartar" ? "—" : `${r.pesoKB.diferido} KB`]));
  }
  L.push("");
  const nombre = (id) => plan.recursos.find((r) => r.id === id).nombre;
  L.push("## Qué se hace solo y qué necesita a alguien", "");
  L.push(`- Se hace aquí, gratis: ${plan.automatico.map(nombre).join(", ") || "nada"}.`);
  L.push(`- Con material que ya está: ${plan.listos.map(nombre).join(", ") || "nada"}.`);
  if (plan.conPago.length) L.push(`- Con pago autorizado: ${plan.conPago.map(nombre).join(", ")}.`);
  for (const r of plan.recursos.filter((x) => x.decision === "pendiente" || x.decision === "otro_nivel")) {
    const que = r.pendiente.map((f) => `${FUENTE[f.tipo]}: ${f.texto}`).join(" · ");
    L.push(`- ${r.nombre} (${DECISION[r.decision]}): ${r.porque}.${que ? ` Opciones: ${que}.` : ""}`);
  }
  L.push("- Mientras falte algo, se queda la foto de portada" + (plan.incluidos.includes("movimiento") ? " con movimiento CSS" : "") + " y las fotos optimizadas.", "");
  if (plan.avisos.length) { L.push("## Avisos", ""); for (const a of plan.avisos) L.push(`- ${a}`); L.push(""); }
  L.push("## Rendimiento que se mantiene", "");
  for (const c of plan.comprobaciones) L.push(`- ${c}`);
  for (const r of plan.recursos.filter((x) => x.decision === "incluir")) L.push(`- ${r.nombre}: ${r.carga}`);
  L.push("");
  if (inv) {
    const b = bloque(plan, inv);
    L.push("## Bloque para datos.json", "", "Revísalo antes de copiarlo. \"RELLENAR\" es lo que no se puede saber solo (origen, títulos, póster): el generador no acepta la propuesta hasta completarlo.", "", "```json", JSON.stringify({ multimedia: b.multimedia }, null, 2), "```");
    for (const n of b.notas) L.push(`- ${n}`);
  }
  return L.join("\n");
}
