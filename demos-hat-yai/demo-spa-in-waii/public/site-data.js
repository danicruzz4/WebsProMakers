/* ==========================================================================
   IN WAII MASSAGE — LISTA DE PRECIOS (carta del local, foto en Google Maps, nov. 2026)
   Precios en baht por 1 h / 1,5 h / 2 h. null = no se ofrece en esa duración.
   ========================================================================== */
window.SITE_TAGS = { pop: { en: "Guest favourite", th: "ลูกค้าชอบ", ms: "Kegemaran" }, best: { en: "Best value", th: "คุ้มที่สุด", ms: "Paling berbaloi" } };
var COLS = [{ en: "1 hr", th: "1 ชม.", ms: "1 jam" }, { en: "1.5 hr", th: "1.5 ชม.", ms: "1.5 jam" }, { en: "2 hr", th: "2 ชม.", ms: "2 jam" }];
window.SITE_MENU = [
  { id: "body", name: { en: "The Total Body Reset", th: "The Total Body Reset · นวดตัว", ms: "The Total Body Reset · urut badan" }, cols: COLS, items: [
    { n: "Thai Body Massage", sub: "นวดไทย", tag: "pop", p: [320, 480, 600] },
    { n: "Thai Balm Massage", sub: "นวดไทย + ยาหม่อง", p: [400, 600, 800] },
    { n: "Thai Oil Massage", sub: "นวดไทย + น้ำมัน", p: [450, 675, 850] },
    { n: "Office Syndrome Massage", sub: "นวดออฟฟิศซินโดรม", p: [450, 675, 850], d: { en: "Neck, shoulders and back after long hours at a desk or in the car.", th: "คอ บ่า ไหล่ และหลัง สำหรับคนนั่งทำงานหรือขับรถนาน ๆ", ms: "Leher, bahu dan belakang selepas lama duduk di meja atau dalam kereta." } },
    { n: "Oil Massage", sub: "นวดน้ำมัน", p: [550, 825, 1050] },
    { n: "Aromatherapy Massage", sub: "นวดอโรมา", p: [700, 1050, 1300] }
  ]},
  { id: "step", name: { en: "The Step Series · feet", th: "The Step Series · เท้า", ms: "The Step Series · kaki" }, cols: COLS, items: [
    { n: "Ultimate Step Reset", tag: "best", p: [null, null, 650], d: { en: "Foot massage 1 hr + foot scrub 30 min + warm foot compress 30 min.", th: "นวดเท้า 1 ชม. + สครับเท้า 30 นาที + ประคบเท้า 30 นาที", ms: "Urut kaki 1 jam + scrub kaki 30 minit + tuam kaki suam 30 minit." } },
    { n: "Warm Step Reset", p: [null, 500, null], d: { en: "Foot massage 1 hr + warm foot compress 30 min.", th: "นวดเท้า 1 ชม. + ประคบเท้า 30 นาที", ms: "Urut kaki 1 jam + tuam kaki suam 30 minit." } },
    { n: "Smooth Step Reset", p: [null, 450, null], d: { en: "Foot massage 1 hr + foot scrub 30 min.", th: "นวดเท้า 1 ชม. + สครับเท้า 30 นาที", ms: "Urut kaki 1 jam + scrub kaki 30 minit." } },
    { n: "Foot Massage (cream + oil)", sub: "นวดเท้า (ครีม + น้ำมัน)", tag: "pop", p: [320, 480, 600] },
    { n: "Foot Massage (cream + oil + balm)", sub: "นวดเท้า (ครีม + น้ำมัน + ยาหม่อง)", p: [400, 600, 750] }
  ]}
];
