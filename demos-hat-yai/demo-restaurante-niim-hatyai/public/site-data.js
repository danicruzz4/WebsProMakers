/* ==========================================================================
   NIIM HATYAI — CARTA (carta impresa en Google Maps, revisada nov. 2026)
   Precios en baht. Donde la carta en papel más reciente da otro precio, se usa ese.
   ========================================================================== */
window.SITE_TAGS = {
  star: { en: "House favourite", th: "เมนูขายดี", ms: "Kegemaran" },
  new: { en: "Must try", th: "ต้องลอง", ms: "Wajib cuba" }
};
window.SITE_MENU = [
  { id: "beef", name: { en: "Beef & grill", th: "เนื้อและของย่าง", ms: "Daging & bakar" }, items: [
    { n: "10 Second Beef", sub: "เนื้อทอด 10 วินาที", tag: "star", p: 189, photo: "tenseconds", d: { en: "Thin beef, flash-cooked for ten seconds. Our most-ordered dish.", th: "เนื้อสไลซ์บาง ทอดเพียง 10 วินาที เมนูที่ถูกสั่งมากที่สุด", ms: "Daging nipis dimasak sepuluh saat sahaja. Hidangan paling laris kami." } },
    { n: "Grilled Beef Tongue", sub: "ลิ้นวัวย่าง", tag: "new", p: 319, photo: "tongue" },
    { n: "Picanha / Tenderloin Steak 200 g", sub: "สเต็กเนื้อพิคานย่า / เทนเดอร์ลอยน์", p: "359 / 559", photo: "steak25" },
    { n: "Salmon Steak", sub: "สเต็กแซลมอน", p: 359 },
    { n: "Beef Tongue Stew with Mashed Potatoes", sub: "สตูลิ้นวัวกับมันบด", p: 239, photo: "tonguestew" }
  ]},
  { id: "rice", name: { en: "Rice bowls", th: "ข้าว", ms: "Nasi" }, items: [
    { n: "Beef Bowl with Truffle Fried Rice", sub: "ข้าวผัดทรัฟเฟิลเนื้อริบอาย", tag: "star", p: 289, photo: "beefbowl" },
    { n: "Gyutandon (Beef Tongue Rice Bowl)", sub: "ข้าวหน้าลิ้นวัวย่าง", p: 239 },
    { n: "Japanese Hamburg Rice", sub: "ข้าวแฮมเบิร์กญี่ปุ่น", p: "?", photo: "hamburgrice" },
    { n: "Stir-fried Beef with Basil & Rice", sub: "ข้าวผัดกะเพราเนื้อริบอาย", p: 259 },
    { n: "Stir-fried Prawns with Basil & Rice", sub: "ข้าวผัดกะเพรากุ้ง", p: 259 }
  ]},
  { id: "pasta", name: { en: "Pasta", th: "พาสต้า", ms: "Pasta" }, items: [
    { n: "Spaghetti Carbonara", sub: "สปาเก็ตตี้คาโบนาร่า", tag: "star", p: 239, photo: "carbonara" },
    { n: "Spaghetti Aglio Olio, Bacon or Sea Bass", sub: "สปาเก็ตตี้พริกแห้งเบคอน / ปลากะพง", p: 239, photo: "pastabacon" },
    { n: "Spaghetti Bolognese", sub: "สปาเก็ตตี้ซอสเนื้อ", p: 189 },
    { n: "Spaghetti Cream Truffle Salmon", sub: "สปาเก็ตตี้ครีมทรัฟเฟิลแซลมอน", p: "?" }
  ]},
  { id: "small", name: { en: "Small plates", th: "ของทานเล่น", ms: "Hidangan kecil" }, items: [
    { n: "Spicy Shrimp Salad", sub: "ยำกุ้ง", tag: "new", p: "?", photo: "shrimpsalad" },
    { n: "Gambas al Ajillo", sub: "กุ้งผัดกระเทียมสไตล์สเปน", p: 219, photo: "gambas" },
    { n: "Fried Chicken Wings", sub: "ปีกไก่ทอดเกลือ", p: 159 },
    { n: "French Fries with Truffle Dipping Sauce", sub: "เฟรนช์ฟรายส์ซอสทรัฟเฟิล", tag: "star", p: 99, photo: "fries" }
  ]},
  { id: "drinks", name: { en: "Bar", th: "บาร์", ms: "Bar" }, intro: { en: "Craft cocktails from our long bar, plus wine by the glass.", th: "ค็อกเทลคราฟต์จากบาร์ยาวของเรา และไวน์แบบแก้ว", ms: "Koktel kraf dari bar panjang kami, serta wain segelas." }, items: [
    { n: "Lychee Martini", p: 290, photo: "cocktails" },
    { n: "Cocktail flight", p: "?", d: { en: "A tasting set of signature cocktails. Ask the bartender.", th: "เซ็ตชิมค็อกเทลซิกเนเจอร์ สอบถามบาร์เทนเดอร์", ms: "Set rasa koktel istimewa. Tanya bartender." } },
    { n: "House Wine (glass)", sub: "ไวน์แดง (ต่อแก้ว)", p: 189 }
  ]}
];
