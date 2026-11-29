/* ==========================================================================
   THE SECOND HATYAI — CARTA (datos de "The Second menu 2026", nov. 2026)
   Precios en baht (THB). La usan la web y la carta QR (/menu/).
   Editar: n = nombre, sub = nombre en tailandés, d = descripción, p = precio, photo = clave de photos.js
   ========================================================================== */
window.SITE_TAGS = {
  star: { en: "Signature", th: "เมนูแนะนำ", ms: "Istimewa" },
  pop: { en: "Guest favourite", th: "ลูกค้าชอบ", ms: "Kegemaran" }
};

window.SITE_MENU = [
  { id: "salad", name: { en: "Soup & salad", th: "ซุปและสลัด", ms: "Sup & salad" }, items: [
    { n: "Truffle Mushroom Soup", sub: "ซุปครีมเห็ดทรัฟเฟิล", p: 180 },
    { n: "Pumpkin Soup", sub: "ซุปครีมฟักทอง", p: 160 },
    { n: "The Second Salad", tag: "star", p: 250, d: { en: "Cucumber, celery and tomato with anchovy dressing.", th: "แตงกวาญี่ปุ่น เซเลอรี่ มะเขือเทศ น้ำสลัดแองโชวี่", ms: "Timun, saderi dan tomato dengan sos ikan bilis." } },
    { n: "Niçoise Salad", p: 250 },
    { n: "Burrata Pesto Balsamic Salad", p: 410 },
    { n: "Caesar Salad", p: 220, photo: "caesar" },
    { n: "Roasted Coconut Chips Salad", p: 220 },
    { n: "Waldorf Salad with Grilled Chicken", p: 250 },
    { n: "Whipped Ricotta Salad", p: 200 },
    { n: "Asian Mixed Salad", p: "280 – 360", d: { en: "With grilled shrimp, smoked salmon (280) or Hokkaido scallop (360).", th: "เลือกกุ้งย่าง แซลมอนรมควัน (280) หรือหอยเชลล์ฮอกไกโด (360)", ms: "Dengan udang bakar, salmon salai (280) atau kekapis Hokkaido (360)." } }
  ]},
  { id: "starters", name: { en: "Appetizers", th: "อาหารเรียกน้ำย่อย", ms: "Pembuka selera" }, items: [
    { n: "The Second Toast", tag: "star", p: 290, photo: "salmontartare", d: { en: "Grilled toast, spicy salmon, leek cream cheese, avocado and ikura.", th: "ขนมปังปิ้ง แซลมอนสไปซี่ ครีมชีสต้นหอม อะโวคาโด และไข่ปลาแซลมอน", ms: "Roti bakar, salmon pedas, krim keju daun bawang, avokado dan ikura." } },
    { n: "Scallop and Squid Tartare", tag: "star", p: 380 },
    { n: "Pulled Pork BBQ Toast", p: 290 },
    { n: "Salmon Crudo", p: 390 },
    { n: "Scallop Crudo", p: 440 },
    { n: "Calamari with Salted Egg Yolk Dip", p: 180, photo: "calamari" },
    { n: "Seafood Fritter with Tartar Sauce", p: 250 },
    { n: "Shrimp Ceviche", p: 180 },
    { n: "Butter Chicken", p: 170 },
    { n: "Liver Pâté", p: 250 },
    { n: "Cold Cut (mini / medium)", p: "320 / 520" },
    { n: "Fries with Truffle Mayonnaise", p: 180, photo: "fries" },
    { n: "Mashed Potato (gravy / truffle)", p: "140 / 160" }
  ]},
  { id: "pasta", name: { en: "Pasta & risotto", th: "พาสต้าและริซอตโต้", ms: "Pasta & risotto" }, items: [
    { n: "The Second Cold Pasta", tag: "star", p: 440, d: { en: "Angel hair with kombu seaweed sauce and scallop.", th: "พาสต้าเย็นเส้นแองเจิลแฮร์ ซอสสาหร่ายคอมบุ และหอยเชลล์", ms: "Angel hair dengan sos rumpai laut kombu dan kekapis." } },
    { n: "Spaghetti Salmon Lemon Cream", p: 390, photo: "salmonpasta", tag: "pop" },
    { n: "Tagliatelle Truffle Cream with Scallop", tag: "star", p: 450, photo: "scallops" },
    { n: "Truffle Risotto with Scallop", tag: "star", p: 520, photo: "risotto" },
    { n: "Truffle Risotto", p: 320 },
    { n: "Spaghetti Shrimp Hot and Spicy", p: 280, photo: "shrimppasta", tag: "pop" },
    { n: "Tagliatelle Shrimp Almond Pesto", p: 280 },
    { n: "Angel Hair Mentaiko with Calamari", p: 290, tag: "pop" },
    { n: "Spaghetti A.O.P.", tag: "star", p: 220 },
    { n: "Spaghetti A.O.P. with Scallop", p: 420 },
    { n: "Angel Hair Chilli, Garlic and Anchovy", p: 240 },
    { n: "Classic Carbonara", p: 240, photo: "carbonara" },
    { n: "Spaghetti Bolognese with Poached Egg", p: 280 },
    { n: "Pork Lasagna", p: 290 },
    { n: "Edamame Risotto with Asian Seabass", p: 430 },
    { n: "Seafood Bisque Risotto", p: 480 },
    { n: "Risotto Squid Ink with Calamari", p: 450 },
    { n: "Spaghetti Squid Ink with Fried Squid", p: 350 },
    { n: "Spaghetti Jaew Cream with Grilled Pork Jowl", p: 280 }
  ]},
  { id: "mains", name: { en: "Main dishes", th: "จานหลัก", ms: "Hidangan utama" }, items: [
    { n: "Asian Seabass Beurre Blanc", tag: "star", p: 380, photo: "seabass" },
    { n: "Salmon Steak with Dill Salsa", tag: "star", p: 420, photo: "salmonsteak" },
    { n: "Salmon Miso Cream Sauce", p: 420, tag: "pop" },
    { n: "Bloody Seabass", p: 390 },
    { n: "Chicken Roulade with Brandy Cream Sauce", tag: "star", p: 330 },
    { n: "Duck Breast Passion Fruit Sauce", tag: "star", p: 370, d: { en: "With pumpkin purée.", th: "เสิร์ฟกับฟักทองบด", ms: "Dengan puri labu." } },
    { n: "Mixed Sausage & Mashed Potato", tag: "star", p: 360, photo: "sausage" },
    { n: "Pork Filet Mignon, Black Pepper Sauce", tag: "star", p: 340 },
    { n: "Pork Chop, Jaew Mayo or Black Pepper", p: 480 },
    { n: "Hokkaido Scallop & Cauliflower Purée", p: 520 }
  ]},
  { id: "beef", name: { en: "Beef & lamb", th: "เนื้อวัวและแกะ", ms: "Daging lembu & kambing" }, intro: { en: "Australian Black Angus, MB4+.", th: "เนื้อแบล็คแองกัสออสเตรเลีย MB4+", ms: "Black Angus Australia, MB4+." }, items: [
    { n: "Picanha 200 g", p: 750, d: { en: "Red wine sauce, balsamic salad.", th: "ซอสไวน์แดง สลัดบัลซามิก", ms: "Sos wain merah, salad balsamik." } },
    { n: "Striploin 300 g", p: 1100, d: { en: "Red wine or au poivre sauce, with mash or fries.", th: "ซอสไวน์แดงหรือพริกไทยดำ เสิร์ฟกับมันบดหรือเฟรนช์ฟรายส์", ms: "Sos wain merah atau lada hitam, dengan kentang lecek atau kentang goreng." } },
    { n: "Ribeye 300 g", p: 1390 },
    { n: "Rack of Lamb (2 / 4 racks)", p: "890 / 1,490" },
    { n: "Beef Fat Fried Rice", p: 160 }
  ]},
  { id: "dessert", name: { en: "Desserts", th: "ของหวาน", ms: "Pencuci mulut" }, items: [
    { n: "Tiramisu", p: 220, tag: "pop" },
    { n: "Mille Feuille", p: 220 },
    { n: "Crème Brûlée", p: 180 },
    { n: "Panna Cotta", p: 130 },
    { n: "Ice Cream (1 scoop)", p: 85 }
  ]},
  { id: "coffee", name: { en: "Coffee & drinks", th: "กาแฟและเครื่องดื่ม", ms: "Kopi & minuman" }, items: [
    { n: "Samantha", p: 100, tag: "star", d: { en: "Espresso, orange juice, yuzu, tonic.", th: "เอสเพรสโซ่ น้ำส้ม ยูซุ โทนิค", ms: "Espreso, jus oren, yuzu, tonik." } },
    { n: "Dirty Coffee", p: 95 },
    { n: "Affogato", p: 110 },
    { n: "Americano / Latte / Cappuccino", p: "70 / 75 / 75" },
    { n: "Signature drinks (Charlotte, Patricia, Julia…)", p: "85 – 90" },
    { n: "Fresh juice, cold pressed", p: 120, d: { en: "100% natural, no sugar added.", th: "ธรรมชาติ 100% ไม่เติมน้ำตาล", ms: "100% asli, tanpa gula tambahan." } },
    { n: "Matcha Latte / Thai Tea", p: "80 / 75" }
  ]},
  { id: "bar", name: { en: "Bar & wine", th: "บาร์และไวน์", ms: "Bar & wain" }, items: [
    { n: "House Wine (glass, red / white)", p: "250+" },
    { n: "Gin & Tonic", p: "200 / 250", d: { en: "Tanqueray or Hendrick's.", th: "แทงเกอเรย์ หรือ เฮนดริกส์", ms: "Tanqueray atau Hendrick's." } },
    { n: "Earl Grey Gin Sour", p: 240 },
    { n: "Espresso Rum", p: 220 },
    { n: "Highball", p: 170 },
    { n: "Cuba Libre", p: 150 },
    { n: "Singha / Heineken / Hoegaarden", p: "120 / 130 / 160" }
  ]}
];
