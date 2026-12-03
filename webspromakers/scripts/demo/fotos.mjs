// Fotos de la propuesta: de negocios/<slug>/fotos/ (o una URL https) a WebP < 200 KB.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

export const MAX_BYTES = 200 * 1024;
const OG_MAX = 300 * 1024; // WhatsApp no muestra la vista previa si la imagen pesa mucho

async function leer(origen, dirFotos) {
  if (/^https:\/\//.test(origen)) {
    const res = await fetch(origen, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`no se pudo descargar ${origen} (HTTP ${res.status})`);
    return Buffer.from(await res.arrayBuffer());
  }
  if (/^[a-z]+:/i.test(origen) || origen.includes("..") || path.isAbsolute(origen)) throw new Error(`ruta de foto no válida: ${origen} (usa un archivo de fotos/ o una URL https)`);
  const f = path.join(dirFotos, origen);
  if (!fs.existsSync(f)) throw new Error(`falta la foto fotos/${origen}`);
  return fs.readFileSync(f);
}

// Convierte a WebP bajando calidad y luego tamaño hasta quedar por debajo de MAX_BYTES.
export async function aWebp(buf, ancho) {
  let w = ancho;
  for (let intento = 0; intento < 6; intento++) {
    for (const q of [80, 70, 60, 50]) {
      const { data, info } = await sharp(buf).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: q }).toBuffer({ resolveWithObject: true });
      if (data.length <= MAX_BYTES) return { data, w: info.width, h: info.height };
    }
    w = Math.round(w * 0.8);
  }
  throw new Error("no se consigue bajar la foto de 200 KB");
}

export async function og(buf) {
  for (const q of [82, 72, 62, 52]) {
    const data = await sharp(buf).rotate().resize(1200, 630, { fit: "cover" }).jpeg({ quality: q, mozjpeg: true }).toBuffer();
    if (data.length <= OG_MAX) return data;
  }
  throw new Error("no se consigue bajar la imagen de vista previa de 300 KB");
}

// Procesa todas las fotos pedidas.
// pedidas: Map(clave -> { origen, ancho, sufijo }). Una misma foto puede pedirse en varios tamaños (sufijo).
// Devuelve Map(clave -> { src, w, h, bytes, buf }).
export async function procesar(pedidas, dirFotos, dirImg) {
  fs.mkdirSync(dirImg, { recursive: true });
  const out = new Map(), errores = [], usados = new Set(), leidas = new Map(), nombres = new Map();
  for (const [clave, { origen, ancho, sufijo }] of pedidas) {
    try {
      if (!leidas.has(origen)) leidas.set(origen, await leer(origen, dirFotos));
      const buf = leidas.get(origen);
      const r = await aWebp(buf, ancho);
      if (!nombres.has(origen)) {
        const base = path.basename(origen.split("?")[0]).replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "foto";
        let nombre = base, n = 2;
        while ([...nombres.values()].includes(nombre)) nombre = `${base}-${n++}`;
        nombres.set(origen, nombre);
      }
      const nombre = nombres.get(origen) + (sufijo ? "-" + sufijo : "");
      usados.add(nombre);
      fs.writeFileSync(path.join(dirImg, nombre + ".webp"), r.data);
      out.set(clave, { src: `img/${nombre}.webp`, w: r.w, h: r.h, bytes: r.data.length, buf });
    } catch (e) {
      if (!errores.includes(e.message)) errores.push(e.message);
    }
  }
  // Quita fotos de generaciones anteriores que ya no se usan (la carpeta img/ es solo del generador).
  for (const f of fs.readdirSync(dirImg)) if (!usados.has(f.replace(/\.webp$/, ""))) fs.rmSync(path.join(dirImg, f));
  return { fotos: out, errores };
}
