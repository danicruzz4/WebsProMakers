/* ==========================================================================
   PROPUESTAS — motor de la página (va después de core.js y de los textos).
   A diferencia de las demos de la web principal, aquí no hay modal de "esto es
   una demo": WhatsApp, llamar y cómo llegar son enlaces reales del negocio.
   ========================================================================== */
(function () {
  "use strict";
  var W = window.WPM, t = W.t, $all = W.$all, CFG = window.WPM_CONFIG || {};

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* pestañas de la oferta */
  function bindTabs() {
    $all("[data-tabs]").forEach(function (box) {
      var btns = $all("[data-tab]", box), panels = $all("[data-panel]", box);
      function show(id) {
        btns.forEach(function (b) { var on = b.getAttribute("data-tab") === id; b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; });
        panels.forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== id; });
      }
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () { show(b.getAttribute("data-tab")); });
        b.addEventListener("keydown", function (e) {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          var n = btns[(i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
          n.focus(); n.click();
        });
      });
      if (btns[0]) show(btns[0].getAttribute("data-tab"));
    });
  }

  /* cabecera y menú móvil */
  function bindNav() {
    var header = document.querySelector("[data-demo-header]"), burger = document.querySelector(".d-burger");
    if (header) {
      var onS = function () { header.classList.toggle("is-scrolled", window.scrollY > 30); };
      onS(); window.addEventListener("scroll", onS, { passive: true });
    }
    if (!burger) return;
    function set(open) { document.body.classList.toggle("nav-open", open); burger.setAttribute("aria-expanded", open ? "true" : "false"); }
    burger.addEventListener("click", function () { set(!document.body.classList.contains("nav-open")); });
    $all("[data-demo-nav] a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
  }

  /* fotos a pantalla completa */
  var lastFocus;
  function closeLb() { var lb = document.querySelector(".d-lightbox"); if (lb) { lb.remove(); if (lastFocus) lastFocus.focus(); } }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLb(); });
  document.addEventListener("click", function (e) {
    var img = e.target.closest("[data-lightbox] img");
    if (!img) return;
    lastFocus = document.activeElement;
    var lb = document.createElement("div");
    lb.className = "d-lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
    lb.innerHTML = '<img alt=""><button type="button" aria-label="' + esc(t("ui.cerrar")) + '">×</button>';
    lb.querySelector("img").src = img.getAttribute("data-full") || img.currentSrc || img.src;
    lb.querySelector("img").alt = img.alt;
    lb.addEventListener("click", closeLb);
    document.body.appendChild(lb);
    lb.querySelector("button").focus();
  });

  /* formulario → WhatsApp del negocio con la petición ya escrita */
  function bindForms() {
    var num = (CFG.contact || {}).whatsapp;
    $all("form[data-wa-form]").forEach(function (form) {
      W.liveValidate(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!W.validateForm(form) || !num) return;
        var data = W.formData(form);
        var lines = Object.keys(data).filter(function (k) { return data[k].value; }).map(function (k) { return data[k].label + ": " + data[k].value; });
        window.open(W.waLink(num, t("ui.form.intro") + "\n" + lines.join("\n")), "_blank", "noopener");
      });
    });
  }

  /* mapa: el iframe de Google Maps pesa mucho, así que solo se carga al pulsar */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-map-src]");
    if (!b) return;
    var f = document.createElement("iframe");
    f.src = b.getAttribute("data-map-src");
    f.title = t("ui.mapa");
    f.referrerPolicy = "no-referrer-when-downgrade";
    b.replaceWith(f);
  });

  /* la barra de acciones se aparta mientras se escribe en el formulario (teclado del móvil) */
  document.addEventListener("focusin", function (e) { if (e.target.closest("form")) document.body.classList.add("escribiendo"); });
  document.addEventListener("focusout", function (e) { if (e.target.closest("form")) document.body.classList.remove("escribiendo"); });

  document.body.insertAdjacentHTML("afterbegin", window.PP_SPRITE || "");
  W.boot();
  bindTabs(); bindNav(); bindForms();
})();
