// Recursos multimedia de la propuesta: de negocios/<slug>/media/ a public/propuestas/<slug>/media/.
// - Vídeo de portada → MP4 (H.264) sin audio, en dos tamaños: móvil y ordenador. El de móvil se
//   recorta al formato que tiene la portada en el móvil (vertical si ocupa toda la pantalla): un vídeo
//   horizontal en una pantalla vertical se amplía unas 5 veces y se ve borroso.
// - Panorámicas 360° → JPEG equirectangular de 4096 px como máximo + vista previa WebP.
// - Modelos 3D y escena 3D → GLB optimizado (modelos.mjs; se carga solo si hay alguno).
// - Escena de Spline autoalojada (.splinecode) → se copia tal cual, con límite de peso.
// La carpeta media/ de la propuesta es solo del generador: se vacía y se vuelve a llenar.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
import { aWebp } from "./fotos.mjs";

import { VIDEO, PANO, SPLINE } from "./limites.mjs";
export { VIDEO, PANO };

let rutaFfmpeg;
async function ffmpeg() {
  if (rutaFfmpeg) return rutaFfmpeg;
  let ruta;
  try { ruta = (await import("ffmpeg-static")).default; } catch { ruta = null; }
  if (!ruta || !fs.existsSync(ruta)) throw new Error("falta ffmpeg para procesar el vídeo: ejecuta npm install (instala ffmpeg-static)");
  return (rutaFfmpeg = ruta);
}

function correr(bin, args) {
  const r = spawnSync(bin, args, { encoding: "utf8", maxBuffer: 1 << 26 });
  return { ok: r.status === 0, log: (r.stderr || "") + (r.stdout || "") };
}

// Duración en segundos y si hay pista de vídeo (lo que dice ffmpeg al leer el archivo).
function info(bin, f) {
  const { log } = correr(bin, ["-hide_banner", "-i", f]);
  const m = log.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  // Una carátula de un archivo de audio también sale como "Video" (attached pic): no cuenta.
  return { segundos: m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null, video: /Stream #[^\n]*Video:(?![^\n]*attached pic)/.test(log) };
}

// Codifica bajando la calidad (CRF más alto) hasta quedar por debajo del límite.
// proporcion (ancho/alto, opcional): recorta el centro a ese formato antes de escalar.
function codificar(bin, entrada, salida, { ancho, maxBytes }, segundos, proporcion) {
  const recorte = proporcion ? `crop='min(iw,ih*${proporcion})':'min(ih,iw/${proporcion})',` : "";
  for (const crf of [26, 29, 32, 35]) {
    const args = ["-hide_banner", "-y", "-i", entrada, "-t", String(segundos), "-an",
      "-vf", `${recorte}scale='trunc(min(${ancho},iw)/2)*2':-2,fps=30`, "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-preset", "slow", "-crf", String(crf), "-movflags", "+faststart", salida];
    const r = correr(bin, args);
    if (!r.ok) throw new Error(`ffmpeg no ha podido convertir el vídeo: ${r.log.trim().split("\n").slice(-2).join(" ")}`);
    if (fs.statSync(salida).size <= maxBytes) return fs.statSync(salida).size;
  }
  throw new Error(`no se consigue bajar el vídeo de ${Math.round(maxBytes / 1024)} KB a ${ancho} px: recórtalo o usa un clip con menos movimiento`);
}

async function video(p, dirMedia, dirOut, avisos, proporcionMovil) {
  const bin = await ffmpeg();
  const entrada = path.join(dirMedia, p.archivo);
  if (!fs.existsSync(entrada)) throw new Error(`falta el vídeo media/${p.archivo}`);
  const { segundos, video: hayVideo } = info(bin, entrada);
  if (!hayVideo) throw new Error(`media/${p.archivo} no es un vídeo que ffmpeg sepa leer`);
  if (segundos == null) throw new Error(`no se puede leer la duración de media/${p.archivo}`);
  if (segundos > VIDEO.maxSegundos) avisos.push(`vídeo de portada recortado a ${VIDEO.maxSegundos} s (dura ${Math.round(segundos)} s)`);
  const t = Math.min(segundos, VIDEO.maxSegundos);
  const out = {};
  for (const [tam, cfg] of Object.entries({ movil: VIDEO.movil, grande: VIDEO.grande })) {
    const nombre = `portada-${tam}.mp4`;
    const bytes = codificar(bin, entrada, path.join(dirOut, nombre), cfg, t, tam === "movil" ? proporcionMovil : null);
    out[tam] = { src: `media/${nombre}`, kb: Math.ceil(bytes / 1024) };
  }
  return out;
}

async function panorama(s, dirMedia, dirOut) {
  const entrada = path.join(dirMedia, s.archivo);
  if (!fs.existsSync(entrada)) throw new Error(`falta la panorámica media/${s.archivo}`);
  const buf = fs.readFileSync(entrada);
  const meta = await sharp(buf).metadata();
  const w = meta.autoOrient?.width ?? meta.width, h = meta.autoOrient?.height ?? meta.height;
  if (!w || !h || Math.abs(w / h - 2) > 0.02) throw new Error(`media/${s.archivo} no es una panorámica 360° equirectangular: tiene que medir el doble de ancho que de alto (mide ${w}×${h})`);
  if (w < 2048) throw new Error(`media/${s.archivo} es demasiado pequeña para 360° (${w} px de ancho, mínimo 2048)`);
  let data, ancho = Math.min(w, PANO.maxAncho);
  for (let intento = 0; intento < 3 && !data; intento++, ancho = Math.round(ancho * 0.8)) {
    for (const q of [82, 74, 66, 58]) {
      const d = await sharp(buf).rotate().resize({ width: ancho }).jpeg({ quality: q, mozjpeg: true, progressive: true }).toBuffer();
      if (d.length <= PANO.maxBytes) { data = d; break; }
    }
  }
  if (!data) throw new Error(`no se consigue bajar media/${s.archivo} de ${Math.round(PANO.maxBytes / 1024)} KB`);
  fs.writeFileSync(path.join(dirOut, `${s.id}.jpg`), data);
  // Vista previa: el centro de la panorámica (hacia donde mira al abrir con yaw 0), en 16:9.
  const pw = Math.round(w * 0.3), ph = Math.min(h, Math.round(pw * 9 / 16));
  const recorte = await sharp(buf).rotate().extract({ left: Math.round((w - pw) / 2), top: Math.round((h - ph) / 2), width: pw, height: ph }).toBuffer();
  const prev = await aWebp(recorte, 1000);
  fs.writeFileSync(path.join(dirOut, `${s.id}-vista.webp`), prev.data);
  return { src: `media/${s.id}.jpg`, kb: Math.ceil(data.length / 1024), vista: { src: `media/${s.id}-vista.webp`, w: prev.w, h: prev.h } };
}

// Procesa todo el bloque multimedia. Devuelve { video, panoramas: Map(id -> …), modelos: Map(id -> …), escena, spline, errores, avisos }.
// opciones.proporcionMovil: ancho/alto de la portada en el móvil (para recortar el vídeo de móvil).
export async function procesarMedia(m, dirMedia, dirOut, { proporcionMovil = null } = {}) {
  const errores = [], avisos = [], panoramas = new Map(), modelos = new Map();
  let vid = null, escena = null, spline = null;
  const hayModelos = !!(m && Array.isArray(m.modelos) && m.modelos.length);
  const hayEscena = !!(m && m.escena);
  const haySplineLocal = !!(m && m.spline && m.spline.archivo);
  const hayAlgo = m && ((m.portada && m.portada.tipo === "video") || (m.recorrido && m.recorrido.escenas) || hayModelos || hayEscena || haySplineLocal);
  if (!hayAlgo) { fs.rmSync(dirOut, { recursive: true, force: true }); return { video: null, panoramas, modelos, escena, spline, errores, avisos }; }
  // Se genera en una carpeta aparte: si algo falla, la media/ anterior (la que usa el index.html publicado) no se toca.
  const tmp = dirOut + ".nuevo";
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  if (m.portada && m.portada.tipo === "video") {
    try { vid = await video(m.portada, dirMedia, tmp, avisos, proporcionMovil); } catch (e) { errores.push(e.message); }
  }
  for (const s of (m.recorrido && m.recorrido.escenas) || []) {
    try { panoramas.set(s.id, await panorama(s, dirMedia, tmp)); } catch (e) { errores.push(e.message); }
  }
  if (hayModelos) {
    const { optimizarModelo } = await import("./modelos.mjs");
    for (const mo of m.modelos) {
      const entrada = path.join(dirMedia, mo.archivo);
      if (!fs.existsSync(entrada)) { errores.push(`falta el modelo 3D media/${mo.archivo}`); continue; }
      try { modelos.set(mo.id, { src: `media/${mo.id}.glb`, ...(await optimizarModelo(entrada, path.join(tmp, `${mo.id}.glb`))) }); }
      catch (e) { errores.push(`media/${mo.archivo}: ${e.message}`); }
    }
  }
  if (hayEscena) {
    const { optimizarModelo } = await import("./modelos.mjs");
    const entrada = path.join(dirMedia, m.escena.archivo);
    if (!fs.existsSync(entrada)) errores.push(`falta la escena 3D media/${m.escena.archivo}`);
    else {
      try { escena = { src: "media/escena.glb", ...(await optimizarModelo(entrada, path.join(tmp, "escena.glb"))) }; }
      catch (e) { errores.push(`media/${m.escena.archivo}: ${e.message}`); }
    }
  }
  if (haySplineLocal) {
    // El .splinecode no se puede optimizar desde aquí (formato de Spline): se copia tal cual y se mira el peso.
    // Para que pese menos: en Spline, Export → Performance → Geometry Quality "Performance" y compresión de imágenes.
    const entrada = path.join(dirMedia, m.spline.archivo);
    if (!fs.existsSync(entrada)) errores.push(`falta la escena de Spline media/${m.spline.archivo}`);
    else {
      const bytes = fs.statSync(entrada).size;
      if (!bytes) errores.push(`media/${m.spline.archivo}: está vacío`);
      else if (bytes > SPLINE.maxBytes) errores.push(`media/${m.spline.archivo}: pesa ${Math.round(bytes / 1024)} KB (máximo ${SPLINE.maxBytes / 1024} KB; en Spline baja la calidad de geometría e imágenes al exportar)`);
      else { fs.copyFileSync(entrada, path.join(tmp, "escena.splinecode")); spline = { src: "media/escena.splinecode", kb: Math.ceil(bytes / 1024) }; }
    }
  }
  if (errores.length) fs.rmSync(tmp, { recursive: true, force: true });
  else { fs.rmSync(dirOut, { recursive: true, force: true }); fs.renameSync(tmp, dirOut); }
  return { video: vid, panoramas, modelos, escena, spline, errores, avisos };
}
