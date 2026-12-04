// Reglas del selector de recursos multimedia (fase 2E): qué recursos hay, cuánto pesan, cuánto valen en cada sector
// y cómo se ajusta ese valor según el público, el estilo y el objetivo. Solo datos: la lógica está en selector.mjs.
// Si cambias un valor, cambia también la matriz de docs/RECURSOS_VISUALES.md y de la Skill webspromakers-multimedia.
import { VIDEO, PANO, MODELO, SPLINE } from "../demo/limites.mjs";

export const NIVELES = ["basico", "avanzado", "premium"];
export const NOMBRE_NIVEL = { basico: "básico", avanzado: "avanzado", premium: "premium" };
// Recursos pesados (todo menos el movimiento CSS) que caben en cada nivel, y peso máximo que se descarga después (KB).
export const TOPE_NIVEL = {
  basico: { pesados: 0, diferidoKB: 0 },
  avanzado: { pesados: 1, diferidoKB: 3000 },
  premium: { pesados: 3, diferidoKB: 7000 }
};
// Valor mínimo (0-5, con ajustes) para que un recurso merezca la pena. Por debajo, no aporta y se descarta.
export const UMBRAL = { pesado: 4, movimiento: 3 };

const kb = (b) => Math.round(b / 1024);
// Peso que se baja el visitante, medido en las fases 1-2D (gzip/brotli en producción). Antes de "load" es siempre 0:
// el generador deja la foto primero y todo lo pesado después de cargar o al pulsar.
export const RECURSOS = {
  movimiento: {
    nombre: "Portada con movimiento (CSS)", campo: "multimedia.portada.tipo = \"movimiento\"", nivel: "basico", pesado: false,
    carga: "nada extra: la foto de portada se acerca despacio con CSS; se para con «reducir movimiento»",
    diferidoKB: 0, fase: "1"
  },
  video: {
    nombre: "Vídeo de portada", campo: "multimedia.portada (tipo \"video\")", nivel: "avanzado", pesado: true,
    carga: "después de cargar la página, con la foto como póster; no se baja con ahorro de datos, 2G/3G ni «reducir movimiento»",
    diferidoKB: kb(VIDEO.movil.maxBytes), diferidoOrdenadorKB: kb(VIDEO.grande.maxBytes), fase: "1"
  },
  recorrido: {
    nombre: "Recorrido 360° (Pannellum)", campo: "multimedia.recorrido.escenas[]", nivel: "avanzado", pesado: true,
    carga: "al pulsar «Ver en 360°»: visor ~21 KB + la panorámica",
    libreriaKB: 21, porUnidadKB: kb(PANO.maxBytes), fase: "1"
  },
  modelos: {
    nombre: "Visor 3D con AR (model-viewer)", campo: "multimedia.modelos[]", nivel: "avanzado", pesado: true,
    carga: "al pulsar «Ver en 3D»: visor ~290 KB + el modelo (≤ 2 MB)",
    libreriaKB: 290, porUnidadKB: kb(MODELO.maxBytes), max: MODELO.maxModelos, fase: "2A"
  },
  escena: {
    nombre: "Escena 3D explorable (Three.js)", campo: "multimedia.escena", nivel: "premium", pesado: true,
    carga: "al pulsar «Explorar en 3D»: Three.js ~165 KB + el modelo (≤ 2 MB)",
    libreriaKB: 165, porUnidadKB: kb(MODELO.maxBytes), fase: "2B"
  },
  spline: {
    nombre: "Escena de Spline", campo: "multimedia.spline", nivel: "premium", pesado: true,
    carga: "al pulsar «Explorar en 3D»: visor de Spline ~720 KB desde cdn.spline.design + la escena (≤ 3 MB)",
    libreriaKB: 720, porUnidadKB: kb(SPLINE.maxBytes), fase: "2C"
  }
};
export const ORDEN = ["movimiento", "video", "recorrido", "modelos", "escena", "spline"];

// Valor de cada recurso por sector (0 = evitar, 5 = lo que más vende) y por qué. La pregunta: ¿ayuda a vender o solo adorna?
const S = (movimiento, video, recorrido, modelos, escena, spline, por) => ({ valor: { movimiento, video, recorrido, modelos, escena, spline }, por });
export const SECTORES = {
  restaurante: S(4, 4, 3, 0, 1, 1, {
    movimiento: "la comida y el local se venden con fotos; el movimiento les da vida sin peso",
    video: "el ambiente, la cocina y los platos en movimiento convencen más que una foto fija",
    recorrido: "ver el comedor o la terraza ayuda a reservar mesa para grupos o cenas especiales",
    modelos: "un plato en 3D pesa mucho y no vende más que una buena foto",
    escena: "no hay un espacio que explorar en 3D que no enseñe mejor un 360° real",
    spline: "solo decoración: no enseña nada del restaurante"
  }),
  cafe: S(4, 3, 2, 0, 0, 1, {
    movimiento: "da vida a las fotos del café sin añadir peso",
    video: "el café preparándose o el local con gente transmiten el ambiente",
    recorrido: "solo si el local es bonito o tiene vistas: es un argumento menor",
    modelos: "un café o un pastel en 3D no vende más que una foto",
    escena: "no aporta en un café",
    spline: "solo decoración"
  }),
  hotel: S(3, 4, 5, 0, 2, 1, {
    movimiento: "portada viva sin peso mientras no haya vídeo",
    video: "el vídeo de la piscina, la playa o las vistas vende la experiencia",
    recorrido: "el huésped quiere ver la habitación y la piscina antes de reservar: es lo que más convence",
    modelos: "no hay un objeto que enseñar en 3D",
    escena: "solo con el modelo 3D de una villa que ya tenga el cliente",
    spline: "decorativo: no enseña el hotel real"
  }),
  inmobiliaria: S(3, 4, 5, 1, 4, 1, {
    movimiento: "portada viva sin peso",
    video: "un paseo en vídeo por la propiedad y la zona da contexto",
    recorrido: "recorrer cada estancia en 360° ahorra visitas y filtra interesados",
    modelos: "un objeto suelto no ayuda a vender una casa",
    escena: "la maqueta 3D del arquitecto o del promotor deja ver la distribución, sobre todo en obra nueva",
    spline: "decorativo: mejor la maqueta real en Three.js"
  }),
  clinica: S(4, 2, 2, 0, 0, 0, {
    movimiento: "un movimiento discreto da calidad sin restar seriedad",
    video: "un vídeo de fondo resta seriedad; solo un vídeo corto del equipo, y como mucho",
    recorrido: "solo si las instalaciones son un argumento (clínica nueva o estética)",
    modelos: "el 3D no ayuda a pedir cita y resta seriedad",
    escena: "no aporta a una clínica",
    spline: "efecto decorativo que resta seriedad"
  }),
  tienda: S(3, 3, 2, 5, 1, 2, {
    movimiento: "portada viva sin peso",
    video: "el producto en uso o cómo se hace convence",
    recorrido: "solo si la tienda física es un sitio que merece visita",
    modelos: "girar el producto estrella y verlo en casa con AR es lo más cercano a tenerlo en la mano",
    escena: "solo para un espacio, no para productos",
    spline: "solo para un escaparate animado de la colección, y si hay presupuesto"
  }),
  tours: S(3, 5, 3, 0, 0, 0, {
    movimiento: "portada viva sin peso mientras no haya vídeo",
    video: "la experiencia (barco, playa, snorkel) se vende en vídeo",
    recorrido: "un 360° del barco o del lugar ayuda a decidir",
    modelos: "no hay un objeto que enseñar",
    escena: "no aporta: la experiencia se enseña con vídeo",
    spline: "decorativo"
  }),
  belleza: S(4, 4, 2, 0, 0, 1, {
    movimiento: "da calidad a las fotos de los tratamientos sin peso",
    video: "las instalaciones y los tratamientos se entienden mejor en vídeo",
    recorrido: "solo si el local es su punto fuerte",
    modelos: "no aporta",
    escena: "no aporta",
    spline: "decorativo"
  }),
  gimnasio: S(3, 4, 2, 0, 0, 1, {
    movimiento: "portada viva sin peso",
    video: "las clases y las máquinas en uso convencen más que fotos",
    recorrido: "puede servir para enseñar las instalaciones, pero el vídeo lo hace mejor",
    modelos: "no aporta",
    escena: "no aporta",
    spline: "decorativo"
  }),
  servicios: S(4, 2, 0, 0, 0, 0, {
    movimiento: "fotos buenas con movimiento discreto: calidad sin distraer",
    video: "solo un vídeo corto del equipo; nada de vídeo de fondo pesado",
    recorrido: "la oficina no es lo que se vende",
    modelos: "no aporta",
    escena: "no aporta",
    spline: "resta seriedad"
  }),
  eventos: S(3, 5, 3, 0, 1, 2, {
    movimiento: "portada viva sin peso",
    video: "el ambiente de una boda o una fiesta se vende en vídeo",
    recorrido: "ver el espacio vacío y montado ayuda a reservarlo",
    modelos: "no aporta",
    escena: "solo con un plano 3D del espacio que ya exista",
    spline: "puede dar un toque creativo si la marca lo pide"
  }),
  otro: S(3, 2, 2, 1, 1, 1, {
    movimiento: "portada viva sin peso: siempre segura",
    video: "solo si hay algo que enseñar en movimiento",
    recorrido: "solo si el espacio es lo que se vende",
    modelos: "solo si se vende un objeto concreto",
    escena: "solo si hay un espacio en 3D",
    spline: "decorativo"
  })
};

// Palabras para deducir el sector si no se dice (nombre, textos y oferta del negocio, en en/ms/es/zh).
export const PALABRAS = {
  restaurante: ["restaurant", "restoran", "warung", "seafood", "makanan", "grill", "bistro", "kitchen", "dapur", "nasi", "restaurante", "餐厅", "海鲜"],
  cafe: ["cafe", "café", "coffee", "kopi", "kafe", "bakery", "roastery", "咖啡"],
  hotel: ["hotel", "resort", "villa", "chalet", "inn", "homestay", "guesthouse", "hostel", "motel", "lodge", "suites", "酒店", "度假"],
  inmobiliaria: ["real estate", "property", "properties", "hartanah", "realty", "inmobiliaria", "for sale", "dijual", "condo", "房地产"],
  clinica: ["clinic", "klinik", "clínica", "dental", "dentist", "medical", "doctor", "physio", "fisioterapia", "诊所"],
  tienda: ["shop", "store", "kedai", "boutique", "tienda", "souvenir", "batik", "商店"],
  tours: ["tour", "tours", "excursion", "island hopping", "snorkel", "kayak", "mangrove", "cruise", "jet ski", "trip", "excursión"],
  belleza: ["spa", "salon", "beauty", "massage", "urut", "nail", "facial", "kecantikan", "belleza"],
  gimnasio: ["gym", "fitness", "yoga", "crossfit", "pilates", "muay thai", "gimnasio"],
  servicios: ["lawyer", "accountant", "consult", "agency", "bengkel", "workshop", "insurance", "abogado", "taller"],
  eventos: ["wedding", "event", "perkahwinan", "banquet", "ballroom", "party", "boda", "eventos"]
};
export const NICHO_SECTOR = { cafe: "cafe", restaurant: "restaurante", hotel: "hotel", shop: "tienda", tours: "tours" };
export const ONLINE = ["online", "e-commerce", "ecommerce", "shopee", "lazada", "nationwide", "worldwide", "envío", "penghantaran", "delivery to"];

// Zonas de Langkawi con mucho turista (para deducir el público si no se dice).
export const ZONAS_TURISTICAS = ["cenang", "tengah", "kok", "datai", "kuah", "burau", "tanjung rhu", "oriental village", "teluk baru"];
// Objetivo por defecto de la web según el sector.
export const OBJETIVO = {
  restaurante: "reservas y visitas", cafe: "visitas", hotel: "reservas", inmobiliaria: "visitas y contactos", clinica: "citas",
  tienda: "ventas", tours: "reservas", belleza: "citas", gimnasio: "altas", servicios: "contactos", eventos: "reservas", otro: "contactos"
};
// Estilo por defecto: el de la marca manda si se dice en el perfil.
export const ESTILO_SECTOR = { clinica: "sobrio", servicios: "sobrio", inmobiliaria: "sobrio" };
export const ESTILOS = ["elegante", "moderno", "casual", "sobrio"];
export const PRESUPUESTOS = ["ninguno", "bajo", "medio", "alto"];
// Precio medio en RM por encima del cual la gama es media o alta (para deducirla de la oferta).
export const GAMA_RM = {
  restaurante: [20, 60], cafe: [12, 30], hotel: [150, 500], tienda: [50, 300], tours: [100, 400], belleza: [80, 250],
  inmobiliaria: [400000, 1500000]
};
// Fotos de terceros: de clientes o de fichas ajenas (Google Maps, Tripadvisor…). Valen para enseñar la demo, pero la web
// definitiva y cualquier vídeo hecho con ellas necesitan permiso del negocio o fotos propias.
export const TERCEROS_URL = ["googleusercontent.com", "ggpht.com", "wanderlog", "tripadvisor", "bstatic.com", "agoda", "yelp"];
// "pedir permiso" solo cuenta si la misma frase habla de fotos (no, p. ej., del logo).
export const TERCEROS_NOTAS = /fotos?[^.]{0,80}(pedir|sin) permiso|(pedir|sin) permiso[^.]{0,40}fotos?|fotos? (de|en) (la ficha de )?(google|tripadvisor|booking|wanderlog|agoda)|fotos? de (clientes|usuarios)/i;
// Fotos de banco: no son del negocio. Con ellas no se hace un vídeo que parezca el local.
export const BANCOS = ["unsplash", "pexels", "pixabay", "freepik", "shutterstock", "istock", "adobe stock", "stock"];

// Ajustes al valor base según el perfil: [condición, recurso, delta, motivo]. Se aplican todos los que cumplen.
export const AJUSTES = [
  [(p) => p.publico.turistas && ["hotel", "inmobiliaria", "restaurante", "tours", "eventos"].includes(p.sector), "recorrido", 1, "el turista no puede ver el sitio antes de llegar"],
  [(p) => p.publico.turistas && ["restaurante", "cafe", "hotel", "tours"].includes(p.sector), "video", 1, "público turista: el vídeo enseña la experiencia de un vistazo"],
  [(p) => p.publico.datos_limitados, "video", -1, "público con datos limitados (roaming o zona rural)"],
  [(p) => p.publico.datos_limitados, "spline", -2, "público con datos limitados: el visor de Spline pesa ~720 KB"],
  [(p) => p.publico.datos_limitados, "escena", -1, "público con datos limitados"],
  [(p) => p.estilo === "elegante", "video", 1, "estilo elegante: el vídeo lento refuerza la sensación de calidad"],
  [(p) => p.estilo === "moderno", "spline", 2, "estilo moderno o creativo: una escena interactiva encaja con la marca"],
  [(p) => p.estilo === "moderno", "escena", 1, "estilo moderno"],
  // En inmobiliarias el vídeo enseña la propiedad (es contenido, no decoración): el estilo sobrio no lo penaliza.
  [(p) => p.estilo === "sobrio" && ["clinica", "servicios"].includes(p.sector), "video", -1, "estilo sobrio: mejor sin vídeo de fondo"],
  [(p) => p.estilo === "sobrio", "spline", -2, "estilo sobrio: los efectos restan seriedad"],
  [(p) => p.estilo === "casual", "spline", -1, "estilo casual y cercano: la escena 3D no encaja"],
  [(p) => p.gama === "alta", "video", 1, "gama alta: el cliente espera una presentación cuidada"],
  [(p) => p.gama === "alta" && ["hotel", "inmobiliaria"].includes(p.sector), "escena", 1, "gama alta: la maqueta 3D justifica el precio"],
  [(p) => p.gama === "economica", "spline", -1, "gama económica: el efecto no compensa"],
  [(p) => p.gama === "economica", "recorrido", -1, "gama económica: el cliente decide por precio y cercanía; las fotos 360° no compensan el trabajo"],
  [(p) => p.sector === "tienda" && p.online, "recorrido", -2, "tienda online: no hay local que visitar"],
  [(p) => p.sector === "tienda" && p.online, "video", 1, "tienda online: sin tienda física, el vídeo del producto sustituye a tocarlo"]
];

// Comprobaciones de rendimiento que se aplican a todo plan (las garantiza el generador y las mira npm run check).
export const COMPROBACIONES = [
  "LCP: la foto de portada (WebP) es lo primero; ningún recurso pesado se descarga antes del evento load",
  "Fotos en WebP de menos de 200 KB, con loading=\"lazy\" salvo la de portada",
  "Móvil primero: vídeo de móvil recortado al formato de la portada; visores sin atrapar el scroll",
  "4G lenta, ahorro de datos o 2G/3G: el vídeo no se descarga, se queda la foto",
  "«Reducir movimiento»: sin zoom, sin vídeo y sin giro automático",
  "Accesibilidad: botones con texto, foco visible, texto alternativo y foto si el recurso falla",
  "npm run check comprueba pesos, carga diferida, origen y marca de agua"
];
