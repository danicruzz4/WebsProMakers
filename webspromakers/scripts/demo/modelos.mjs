// Modelos 3D de la propuesta: negocios/<slug>/media/<archivo>.glb → public/propuestas/<slug>/media/<id>.glb
// Limpia y une la geometría, simplifica si pasa de MODELO.maxTriangulos, pasa las texturas a WebP
// (2048 px; si no cabe, 1024 y 512) y comprime la geometría con meshopt (el visor lleva su decodificador).
// Lee GLB normales, con Draco o con meshopt. No admite texturas KTX2.
import fs from "node:fs";
import sharp from "sharp";
import { NodeIO, Logger } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, simplify, textureCompress, meshopt } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import draco3d from "draco3dgltf";
import { MODELO } from "./limites.mjs";

let io;
async function crearIO() {
  if (io) return io;
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  return (io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder
  }));
}

// Triángulos que pinta el visor (solo primitivas de triángulos).
export function contarTriangulos(doc) {
  let n = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    if (p.getMode() !== 4) continue;
    const idx = p.getIndices(), pos = p.getAttribute("POSITION");
    n += Math.floor((idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3);
  }
  return n;
}

const usaExtension = (doc, nombre) => doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === nombre);

async function intento(buf, lado) {
  const doc = await (await crearIO()).readBinary(buf);
  if (usaExtension(doc, "KHR_texture_basisu")) throw new Error("tiene texturas KTX2 (Basis): expórtalo con texturas PNG o JPEG");
  const triOriginal = contarTriangulos(doc);
  if (!triOriginal) throw new Error("no tiene geometría que mostrar");
  await doc.transform(dedup(), prune(), weld());
  let tri = contarTriangulos(doc);
  if (tri > MODELO.maxTriangulos) {
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: (MODELO.maxTriangulos / tri) * 0.95, error: 0.01 }), prune());
    tri = contarTriangulos(doc);
    if (tri > MODELO.maxTriangulos) throw new Error(`tiene ${triOriginal} triángulos y no baja de ${MODELO.maxTriangulos} sin estropearlo: simplifícalo antes (Blender: Decimate)`);
  }
  // Draco se cambia por meshopt: el visor solo lleva el decodificador de meshopt (~8 KB con gzip).
  for (const ext of doc.getRoot().listExtensionsUsed()) if (ext.extensionName === "KHR_draco_mesh_compression") ext.dispose();
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [lado, lado], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: "medium" })
  );
  const texturas = doc.getRoot().listTextures().map((t) => t.getSize()).filter(Boolean);
  return { glb: Buffer.from(await io.writeBinary(doc)), triOriginal, tri, texturas: texturas.length, lado: Math.max(0, ...texturas.map(([w, h]) => Math.max(w, h))) };
}

// Optimiza un GLB y lo escribe en salida. Devuelve { kb, kbOriginal, triangulos, triangulosOriginal, texturas, lado }.
export async function optimizarModelo(entrada, salida) {
  const buf = fs.readFileSync(entrada);
  if (buf.length < 12 || buf.toString("ascii", 0, 4) !== "glTF") throw new Error("no es un archivo GLB (glTF binario)");
  let r;
  for (const lado of MODELO.texturas) {
    r = await intento(buf, lado);
    if (r.glb.length <= MODELO.maxBytes) break;
  }
  if (r.glb.length > MODELO.maxBytes) throw new Error(`pesa ${Math.ceil(r.glb.length / 1024)} KB incluso con texturas de ${MODELO.texturas.at(-1)} px (máximo ${MODELO.maxBytes / 1024} KB): simplifícalo o reduce texturas antes`);
  fs.writeFileSync(salida, r.glb);
  return { kb: Math.ceil(r.glb.length / 1024), kbOriginal: Math.ceil(buf.length / 1024), triangulos: r.tri, triangulosOriginal: r.triOriginal, texturas: r.texturas, lado: r.lado };
}
