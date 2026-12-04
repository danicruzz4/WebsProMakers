// Escenarios de prueba del selector de recursos (fase 2E): negocios FICTICIOS de cinco sectores, con su material.
// crearEscenarios(dir) los escribe en dir/<slug>/ (datos.json, fotos/ y media/) con imágenes sintéticas y archivos de relleno:
// solo sirven para el inventario (medidas y extensiones), nunca para una propuesta real.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const T = (en, ms) => ({ en, ms });
const item = (nombre, precio, foto = null) => ({ nombre: T(nombre, nombre), precio, foto });
const base = (o) => ({
  idiomas: ["en", "ms"], colores: { fondo: "#ffffff", fondo2: "#f4f1ea", texto: "#1d1d1d", acento: "#8a3b12", acento2: "#2f5d50" },
  contacto: { direccion: "Langkawi", mapa: "Langkawi", telefono: "+60 4-000 0000" },
  notas_internas: "Negocio ficticio para probar el selector de recursos.",
  ...o
});

// fotos: [[ancho, alto], …] → fotos/f1.jpg…; panos: n → media/<nombre>-360.jpg (4096×2048); otros: { "archivo": bytes }.
export const ESCENARIOS = {
  "prueba-restaurante-recursos": {
    sector: "restaurante",
    datos: base({
      nicho: "restaurant", nombre: "Restoran Senja (ficticio)", zona: "Pantai Cenang", idiomas: ["en", "ms", "zh"],
      fuentes: { titulos: "Playfair Display", texto: "Inter" },
      textos: { eslogan: T("Seafood by the beach", "Makanan laut tepi pantai"), titulo: T("Grilled seafood at sunset", "Makanan laut bakar"), intro: T("Family seafood restaurant", "Restoran keluarga"), meta_descripcion: T("Seafood restaurant", "Restoran makanan laut") },
      oferta: { titulo: T("Menu", "Menu"), categorias: [{ nombre: T("Grill", "Bakar"), items: [item("Grilled fish", "38"), item("Tiger prawns", "45"), item("Squid", "28"), item("Fried rice", "18")] }] },
      perfil: { presupuesto: "ninguno" }
    }),
    fotos: [[1920, 1280], [1920, 1280], [1920, 1280], [1920, 1280], [1600, 1066], [1200, 1600]]
  },
  "prueba-hotel-recursos": {
    sector: "hotel",
    datos: base({
      nicho: "hotel", nombre: "Villa Laguna (ficticia)", zona: "Datai", idiomas: ["en", "ms", "zh"],
      textos: { eslogan: T("Private pool villas", "Vila kolam peribadi"), titulo: T("Your villa in the rainforest", "Vila anda"), intro: T("Five villas", "Lima vila"), meta_descripcion: T("Villa resort", "Resort vila") },
      oferta: { titulo: T("Villas", "Vila"), categorias: [{ nombre: T("Villas", "Vila"), items: [item("Garden villa", "650"), item("Pool villa", "890")] }] },
      perfil: { presupuesto: "medio", en_frio: false }
    }),
    fotos: [[2400, 1600], [2400, 1600], [2400, 1600], [1920, 1080], [1920, 1080]],
    panos: ["piscina", "villa", "jardin"]
  },
  "prueba-inmobiliaria-recursos": {
    sector: "inmobiliaria",
    datos: base({
      nombre: "Langkawi Prime Properties (ficticia)", zona: "Kuah", idiomas: ["en", "ms", "zh"],
      textos: { eslogan: T("Villas and land for sale", "Vila dan tanah dijual"), titulo: T("New villas for sale in Langkawi", "Vila baharu dijual"), intro: T("Real estate agency", "Agensi hartanah"), meta_descripcion: T("Property for sale", "Hartanah dijual") },
      oferta: { titulo: T("Properties", "Hartanah"), categorias: [{ nombre: T("Villas", "Vila"), items: [item("Villa Seri", "1850000"), item("Villa Aman", "2300000")] }] },
      perfil: { presupuesto: "alto", en_frio: false }
    }),
    fotos: [[2400, 1600], [2400, 1600], [2400, 1600]],
    panos: ["salon", "dormitorio"],
    otros: { "villa-seri-maqueta.glb": 1500000, "paseo-villa.mp4": 9000000 }
  },
  "prueba-clinica-recursos": {
    sector: "clinica",
    datos: base({
      nombre: "Klinik Pergigian Senyum (ficticia)", zona: "Kuah",
      textos: { eslogan: T("Family dental clinic", "Klinik pergigian keluarga"), titulo: T("Your dentist in Kuah", "Doktor gigi anda"), intro: T("Dental care", "Rawatan gigi"), meta_descripcion: T("Dental clinic in Kuah", "Klinik gigi di Kuah") },
      oferta: { titulo: T("Treatments", "Rawatan"), categorias: [{ nombre: T("Treatments", "Rawatan"), items: [item("Check-up", null), item("Cleaning", null)] }] },
      perfil: { presupuesto: "bajo" }
    }),
    fotos: [[1920, 1280], [1920, 1280], [1920, 1280], [1920, 1280]]
  },
  "prueba-tienda-online-recursos": {
    sector: "tienda",
    datos: base({
      nicho: "shop", nombre: "Batik Craft (ficticia)", zona: "Kuah", idiomas: ["en", "ms", "zh"],
      textos: { eslogan: T("Hand-made batik, shipped nationwide", "Batik buatan tangan"), titulo: T("Batik online shop", "Kedai batik dalam talian"), intro: T("We ship online across Malaysia", "Penghantaran"), meta_descripcion: T("Batik online", "Batik") },
      oferta: { titulo: T("Products", "Produk"), categorias: [{ nombre: T("Bags", "Beg"), items: [item("Batik bag", "120", "f1.jpg"), item("Batik scarf", "85", "f2.jpg"), item("Sarong", "150", "f3.jpg")] }] },
      perfil: { presupuesto: "medio", en_frio: false, estilo: "moderno" }
    }),
    fotos: [[2000, 1500], [2000, 1500], [2000, 1500], [1920, 1280], [1600, 1600]]
  }
};

export async function crearEscenarios(dir, slugs = Object.keys(ESCENARIOS)) {
  for (const slug of slugs) {
    const e = ESCENARIOS[slug];
    const d = path.join(dir, slug);
    fs.mkdirSync(path.join(d, "fotos"), { recursive: true });
    fs.mkdirSync(path.join(d, "media"), { recursive: true });
    fs.writeFileSync(path.join(d, "datos.json"), JSON.stringify(e.datos, null, 2));
    let i = 0;
    for (const [w, h] of e.fotos || []) {
      i++;
      await sharp({ create: { width: w, height: h, channels: 3, background: { r: 40 * i % 255, g: 120, b: 90 } } }).jpeg({ quality: 40 }).toFile(path.join(d, "fotos", `f${i}.jpg`));
    }
    for (const n of e.panos || []) await sharp({ create: { width: 4096, height: 2048, channels: 3, background: "#557799" } }).jpeg({ quality: 30 }).toFile(path.join(d, "media", `${n}-360.jpg`));
    for (const [f, bytes] of Object.entries(e.otros || {})) fs.writeFileSync(path.join(d, "media", f), Buffer.alloc(bytes));
  }
}
