/* ==========================================================================
   MOAHLAND — SERVICIOS Y PRECIOS (cartel de la entrada, Google Maps, nov. 2026)
   "?" = precio a confirmar con la dueña.
   ========================================================================== */
window.SITE_TAGS = { pop: { en: "Popular", th: "ยอดนิยม", ms: "Popular" } };
window.SITE_MENU = [
  { id: "costume", name: { en: "Costume rental", th: "เช่าชุด", ms: "Sewa kostum" }, intro: { en: "Includes accessories and matching shoes. Our team helps you dress and style.", th: "รวมเครื่องประดับและรองเท้าเข้าชุด ทีมงานช่วยแต่งตัวและจัดทรงให้", ms: "Termasuk aksesori dan kasut sepadan. Pasukan kami bantu anda berpakaian dan bergaya." }, items: [
    { n: "Thai School Uniform", sub: "ชุดนักเรียนไทย", tag: "pop", p: "?", photo: "uniform_model" },
    { n: "Thai Traditional Outfit", sub: "ชุดไทย", p: "?", photo: "traditional" },
    { n: "Chinese Costume", sub: "ชุดจีน", p: "?", photo: "costumes_rack" },
    { n: "Indian Costume", sub: "ชุดอินเดีย", p: "?", photo: "costume_rack2" }
  ]},
  { id: "hair", name: { en: "Hair", th: "ทำผม", ms: "Rambut" }, items: [
    { n: "Hair Wash & Dry", sub: "สระไดร์", p: "159 – 199" },
    { n: "Haircut & Wash", sub: "ตัด + สระ", p: "350 – 450" },
    { n: "Barber (men's haircut)", sub: "ตัดผมชาย", p: 200 },
    { n: "Hair Detox", sub: "ดีท็อกซ์ผม", p: 500 },
    { n: "Hair Colour", sub: "ทำสีผม", p: 999 },
    { n: "Rebonding", sub: "ยืดผม", p: 1200 }
  ]},
  { id: "nails", name: { en: "Nails, lashes & brows", th: "เล็บ ขนตา คิ้ว", ms: "Kuku, bulu mata & kening" }, items: [
    { n: "Gel Nails", sub: "ทาเล็บเจล", tag: "pop", p: 230, photo: "nails_long" },
    { n: "Manicure / Pedicure", sub: "ทำเล็บมือ / เท้า", p: "?", photo: "nails_brown" },
    { n: "Eyelash Extensions", sub: "ต่อขนตา", p: 599 },
    { n: "Eyebrow Tattoo", sub: "สักคิ้ว", p: 1999 }
  ]},
  { id: "spa", name: { en: "Massage & relax", th: "นวดและผ่อนคลาย", ms: "Urut & relaks" }, items: [
    { n: "Massage", sub: "นวด", p: "?", photo: "massagebeds", d: { en: "Quiet massage rooms. Ask for the treatment list.", th: "ห้องนวดเงียบสงบ สอบถามรายการนวดได้", ms: "Bilik urut yang tenang. Tanya senarai rawatan." } }
  ]}
];
