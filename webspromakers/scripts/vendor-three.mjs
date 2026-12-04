// Empaqueta en un solo archivo lo que usa la escena 3D (plantillas/_comun/motor-escena.js): el núcleo de Three.js
// que hace falta, GLTFLoader, OrbitControls y el decodificador de meshopt. Solo lo necesario (tree-shaking) y minificado.
// Uso: npm run vendor:three  → public/vendor/three-<versión>/escena.min.js (+ LICENSE). Se sube al repo:
// las propuestas no dependen de que alguien vuelva a ejecutarlo. Una versión publicada no se sobrescribe nunca.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const ROOT = path.resolve(import.meta.dirname, "..");
const version = JSON.parse(fs.readFileSync(path.join(ROOT, "node_modules", "three", "package.json"), "utf8")).version;
const dir = path.join(ROOT, "public", "vendor", `three-${version}`);
const salida = path.join(dir, "escena.min.js");
if (fs.existsSync(salida) && !process.argv.includes("--forzar")) {
  console.log(`Ya existe ${path.relative(ROOT, salida)}: no se toca (las propuestas publicadas lo usan). Para una versión nueva de three, sube la versión.`);
  process.exit(0);
}
const entrada = `
export { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Box3, Vector3, Raycaster, SRGBColorSpace, NeutralToneMapping } from "three";
export { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
export { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
`;
fs.mkdirSync(dir, { recursive: true });
const r = await build({
  stdin: { contents: entrada, resolveDir: ROOT, sourcefile: "escena-entrada.js", loader: "js" },
  bundle: true, format: "esm", minify: true, target: ["es2020", "safari15"], legalComments: "eof",
  banner: { js: `/* Three.js r${version.split(".")[1]} (MIT, mrdoob y colaboradores): núcleo + GLTFLoader + OrbitControls + MeshoptDecoder. Generado con npm run vendor:three */` },
  outfile: salida, metafile: true, logLevel: "warning"
});
fs.copyFileSync(path.join(ROOT, "node_modules", "three", "LICENSE"), path.join(dir, "LICENSE"));
console.log(`${path.relative(ROOT, salida)}: ${Math.round(fs.statSync(salida).size / 1024)} KB`);
