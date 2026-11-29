/* ==========================================================================
   WEBSPROMAKERS — Kit para demos de negocios reales (Hat Yai)
   - Textos comunes en tailandés (th) + botón LINE
   - Dibuja cartas / listas de precios con pestañas: window.SITE.renderTabs()
   Datos de cada web: site-data.js · Textos: i18n.js
   ========================================================================== */
(function () {
  "use strict";
  var W = window.WPM, add = W.addStrings;

  add("en", { "demo.title.line": "LINE", "demo.line": "On the real website, this button opens LINE with the business and this message ready to send:" });
  add("ms", { "demo.title.line": "LINE", "demo.line": "Di laman web sebenar, butang ini membuka LINE dengan perniagaan dan mesej ini sedia untuk dihantar:" });
  add("zh", { "demo.title.line": "LINE", "demo.line": "在真实网站上，此按钮会打开与商家的 LINE 对话，并附上这条待发送的消息：" });
  add("th", {
    "demo.back": "กลับไปที่ WebsProMakers", "demo.isDemo": "เดโม",
    "demo.title.wa": "WhatsApp", "demo.title.line": "LINE", "demo.title.form": "คำขอพร้อมแล้ว", "demo.title.social": "โซเชียลมีเดีย", "demo.title.call": "โทรศัพท์", "demo.title.email": "อีเมล",
    "demo.wa": "บนเว็บไซต์จริง ปุ่มนี้จะเปิด WhatsApp ไปยังร้าน พร้อมข้อความนี้ให้กดส่งได้ทันที:",
    "demo.line": "บนเว็บไซต์จริง ปุ่มนี้จะเปิด LINE ไปยังร้าน พร้อมข้อความนี้ให้กดส่งได้ทันที:",
    "demo.social": "บนเว็บไซต์จริง ไอคอนนี้จะเปิดหน้าโซเชียลมีเดียของร้าน",
    "demo.call": "บนเว็บไซต์จริง ปุ่มนี้จะโทรหาร้านได้ในคลิกเดียว",
    "demo.email": "บนเว็บไซต์จริง ปุ่มนี้จะเปิดอีเมลถึงร้าน",
    "demo.form": "นี่คือเดโม จึงยังไม่มีการส่งข้อมูลใด ๆ บนเว็บไซต์จริง ร้านจะได้รับคำขอนี้ทางอีเมลหรือ WhatsApp/LINE:",
    "demo.cta": "อยากได้เว็บไซต์แบบนี้ให้ร้านของคุณไหม?", "demo.ctaBtn": "คุยกับ WebsProMakers", "demo.close": "ปิด", "demo.menu": "เมนู",
    "demo.openMaps": "เปิดใน Google Maps",
    "f.name": "ชื่อ", "f.phone": "โทรศัพท์ / WhatsApp", "f.email": "อีเมล", "f.date": "วันที่", "f.time": "เวลา", "f.guests": "จำนวนคน",
    "f.message": "ข้อความ (ไม่บังคับ)", "f.choose": "เลือก…",
    "val.required": "กรุณากรอกช่องนี้", "val.select": "กรุณาเลือกหนึ่งตัวเลือก", "val.email": "กรุณากรอกอีเมลให้ถูกต้อง",
    "val.phone": "กรุณากรอกเบอร์โทรให้ถูกต้อง เช่น +66 81 234 5678", "val.number": "กรุณากรอกตัวเลขให้ถูกต้อง",
    "val.date": "กรุณาเลือกวันที่ตั้งแต่วันนี้เป็นต้นไป", "val.after": "วันที่นี้ต้องอยู่หลังวันที่แรก", "val.short": "กรุณาเขียนเพิ่มอีกนิด"
  });

  function money(p) { if (p === "?") return window.DEMO.L(window.SITE_ASK || { en: "Ask us", th: "สอบถาม", ms: "Tanya kami", zh: "请咨询" }); if (typeof p === "number") return "฿" + p.toLocaleString("en-US"); p = String(p); return /^\d/.test(p) ? "฿" + p : p; }

  /* Pestañas + lista.
     data: [{ id, name:{en,th,ms}, cols:[{en..}] (opcional, para precios por duración), note:{..}, items:[
       { n:"Nombre", sub:"ชื่อไทย", d:{en,th,ms}, p:290 | "390 / 420" | [320,480,600], photo:"clave", tag:"star" } ] }]
     tags: { star:{en,..}, ... } */
  function renderTabs(root, data, tags) {
    var D = window.DEMO, L = D.L, esc = D.esc;
    if (!root) return;
    var active = root.getAttribute("data-active") || data[0].id;
    var cat = data.filter(function (c) { return c.id === active; })[0] || data[0];
    var hasCols = cat.cols && cat.cols.length;
    var html = '<div class="m-tabs" role="tablist">' + data.map(function (c) {
      return '<button type="button" role="tab" data-cat="' + c.id + '" aria-selected="' + (c.id === cat.id) + '">' + esc(L(c.name)) + "</button>";
    }).join("") + "</div>";
    if (cat.intro) html += '<p class="m-intro">' + esc(L(cat.intro)) + "</p>";
    if (hasCols) {
      html += '<div class="p-table" role="table"><div class="p-row p-head" role="row"><span role="columnheader"></span>' +
        cat.cols.map(function (c) { return '<span role="columnheader">' + esc(L(c)) + "</span>"; }).join("") + "</div>" +
        cat.items.map(function (it) {
          var ps = Array.isArray(it.p) ? it.p : [it.p];
          return '<div class="p-row" role="row"><div role="cell" class="p-name"><h4>' + esc(it.n) + (it.tag && tags ? ' <span class="m-tag">' + esc(L(tags[it.tag])) + "</span>" : "") + "</h4>" +
            (it.sub ? '<small lang="th">' + esc(it.sub) + "</small>" : "") + (it.d ? "<p>" + esc(L(it.d)) + "</p>" : "") + "</div>" +
            ps.map(function (p, i) { return '<b role="cell" class="p-cell" data-col="' + esc(L(cat.cols[i])) + '">' + (p == null || p === "-" ? "–" : money(p)) + "</b>"; }).join("") + "</div>";
        }).join("") + "</div>";
    } else {
      html += '<div class="m-list" role="tabpanel">' + cat.items.map(function (it) {
        return '<article class="m-item' + (it.photo ? "" : " no-photo") + '">' +
          (it.photo ? '<div class="m-photo ph"><img data-photo="' + it.photo + '" data-w="300" alt="' + esc(it.n) + '"></div>' : "") +
          '<div class="m-text"><h4>' + esc(it.n) + (it.tag && tags ? ' <span class="m-tag">' + esc(L(tags[it.tag])) + "</span>" : "") + "</h4>" +
          (it.sub ? '<small lang="th">' + esc(it.sub) + "</small>" : "") + (it.d ? "<p>" + esc(L(it.d)) + "</p>" : "") + "</div>" +
          '<b class="m-price">' + money(it.p) + "</b></article>";
      }).join("") + "</div>";
    }
    if (cat.note) html += '<p class="m-note">' + esc(L(cat.note)) + "</p>";
    root.innerHTML = html;
    if (!root._bound) {
      root._bound = true;
      root.addEventListener("click", function (e) {
        var b = e.target.closest("[data-cat]");
        if (!b) return;
        root.setAttribute("data-active", b.getAttribute("data-cat"));
        renderTabs(root, data, tags);
        W.loadPhotos(root);
        var nb = root.querySelector('[data-cat="' + b.getAttribute("data-cat") + '"]');
        nb && nb.focus();
      });
    }
  }

  window.SITE = { renderTabs: renderTabs, money: money };
})();
