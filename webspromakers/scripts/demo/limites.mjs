// Límites de peso de la multimedia de las propuestas. Los usan el generador (media.mjs) y npm run check.
// Sin dependencias: check tiene que poder cargarlo sin sharp ni ffmpeg.
export const VIDEO = {
  maxSegundos: 12,
  movil: { ancho: 720, maxBytes: 1.2 * 1024 * 1024 },
  grande: { ancho: 1280, maxBytes: 2.5 * 1024 * 1024 }
};
export const PANO = { maxAncho: 4096, maxBytes: 1.5 * 1024 * 1024 };
// Modelos 3D (GLB) para el visor: peso tras comprimir, triángulos y lado máximo de las texturas.
export const MODELO = { maxBytes: 2 * 1024 * 1024, maxTriangulos: 100000, texturas: [2048, 1024, 512], maxModelos: 3 };
// Escena 3D (Three.js): el GLB pasa por el mismo optimizador y límites que MODELO. Vistas de cámara y puntos con texto.
export const ESCENA = { maxVistas: 6, maxPuntos: 8 };
// Escena de Spline: el .splinecode autoalojado (opcional) y las URL que se aceptan (solo las de Spline, con https).
export const SPLINE = {
  maxBytes: 3 * 1024 * 1024,
  visor: /^https:\/\/prod\.spline\.design\/[\w-]+\/scene\.splinecode$/,
  iframe: /^https:\/\/my\.spline\.design\/[\w-]+\/?$/
};
