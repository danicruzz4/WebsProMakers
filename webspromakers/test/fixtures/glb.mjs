// GLB de prueba para los tests: esfera con muchos triángulos y textura PNG grande (obliga a simplificar y comprimir).
// Sin tests dentro: solo exporta la función.
import fs from "node:fs";
import sharp from "sharp";
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco3d from "draco3dgltf";

export async function crearGlb(f, { anillos = 200, gajos = 400, lado = 2048, draco = false } = {}) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= anillos; j++) for (let i = 0; i <= gajos; i++) {
    const u = i / gajos, v = j / anillos, th = u * 2 * Math.PI, ph = v * Math.PI;
    pos.push(Math.sin(ph) * Math.cos(th) * 0.5, Math.cos(ph) * 0.5, Math.sin(ph) * Math.sin(th) * 0.5);
    uv.push(u, v);
  }
  for (let j = 0; j < anillos; j++) for (let i = 0; i < gajos; i++) { const a = j * (gajos + 1) + i, b = a + gajos + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const raw = Buffer.alloc(lado * lado * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = (Math.random() * 255) | 0;
  const png = await sharp(raw, { raw: { width: lado, height: lado, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
  const doc = new Document(), buf = doc.createBuffer();
  const mat = doc.createMaterial("m").setBaseColorTexture(doc.createTexture("t").setImage(png).setMimeType("image/png"));
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(pos)).setBuffer(buf))
    .setAttribute("TEXCOORD_0", doc.createAccessor().setType("VEC2").setArray(new Float32Array(uv)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(idx)).setBuffer(buf));
  doc.createScene().addChild(doc.createNode("n").setMesh(doc.createMesh().addPrimitive(prim)));
  const io = new NodeIO();
  if (draco) {
    doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER });
    io.registerExtensions([KHRDracoMeshCompression]).registerDependencies({ "draco3d.encoder": await draco3d.createEncoderModule() });
  }
  fs.writeFileSync(f, await io.writeBinary(doc));
}

// Extensiones obligatorias y nº de triángulos (sin decodificar: lee la cabecera JSON).
export function leerGlb(f) {
  const b = fs.readFileSync(f), j = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  return { requeridas: j.extensionsRequired || [], triangulos: j.meshes.flatMap((m) => m.primitives).reduce((s, p) => s + j.accessors[p.indices].count / 3, 0), imagenes: (j.images || []).map((i) => i.mimeType) };
}
