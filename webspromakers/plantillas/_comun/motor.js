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

  /* portada con vídeo: se carga después de la página, para no retrasar la foto de portada.
     Con "reducir movimiento", ahorro de datos o conexión lenta no se descarga: se queda la foto. */
  function bindPortada() {
    var pic = document.querySelector(".hero-pic"), btn = document.querySelector("[data-anim-btn]");
    if (!pic) return;
    var video = null, pausado = false;
    var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var red = navigator.connection || {};
    var lenta = !!red.saveData || /2g|3g/.test(red.effectiveType || "");
    function pausar(p) {
      pausado = p;
      document.body.classList.toggle("anim-pausa", p);
      if (btn) btn.setAttribute("aria-pressed", p ? "true" : "false");
      if (video) { if (p) video.pause(); else video.play().catch(function () {}); }
    }
    if (btn) btn.addEventListener("click", function () { pausar(!pausado); });
    var src = pic.getAttribute("data-video-movil");
    if (!src) return;
    if (quieto || lenta) { if (btn) btn.hidden = true; return; }
    // El <video> se pone ya, con la foto de portada como póster (la misma URL que eligió el <img>: no se
    // descarga dos veces), y el vídeo se pide después de cargar la página. Así Chrome mide el LCP con el
    // póster y no con el primer fotograma del vídeo, que llega segundos más tarde.
    var img = pic.querySelector("img");
    video = document.createElement("video");
    video.muted = true; video.loop = true; video.playsInline = true; video.preload = "none";
    video.setAttribute("muted", ""); video.setAttribute("playsinline", ""); video.setAttribute("aria-hidden", "true");
    // currentSrc solo es fiable cuando la foto ha cargado; antes puede dar la del src y no la del srcset.
    function poster() { if (video && img.currentSrc) video.poster = img.currentSrc; }
    if (img) { if (img.complete) poster(); else img.addEventListener("load", poster); }
    video.addEventListener("error", function () { if (video) video.remove(); video = null; if (btn) btn.hidden = true; });
    pic.insertBefore(video, img ? img.nextSibling : pic.firstChild);
    function cargar() {
      if (!video) return;
      var grande = window.matchMedia("(min-width: 761px)").matches;
      video.autoplay = !pausado;
      video.src = pic.getAttribute(grande ? "data-video-grande" : "data-video-movil");
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
        if (!video) return;
        if (es[0].isIntersecting) { if (!pausado) video.play().catch(function () {}); } else video.pause();
      }).observe(pic);
    }
    var luego = function () { setTimeout(cargar, 300); };
    if (document.readyState === "complete") luego(); else window.addEventListener("load", luego);
  }

  /* recorrido 360°: Pannellum (21 KB) y las panorámicas solo se descargan al pulsar */
  function bindPano() {
    var R = CFG.recorrido, box = document.querySelector("[data-pano]");
    if (!R || !box) return;
    // Sin WebGL, Pannellum no puede pintar: se avisa (traducido) sin descargar el visor ni las panorámicas.
    function webgl() {
      try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
      catch (e) { return false; }
    }
    function aviso(on) {
      var p = box.querySelector(".pano-aviso");
      if (!on) { if (p) p.remove(); return; }
      if (!p) { p = document.createElement("p"); p.className = "pano-aviso"; p.setAttribute("role", "status"); p.setAttribute("data-i18n", "ui.recorrido.error"); box.appendChild(p); }
      p.textContent = t("ui.recorrido.error");
    }
    var viewer = null, cargando = false, actual = R.escenas[0].id, btns = $all("[data-pano-escena]"), vista = box.innerHTML;
    function marcar(id) {
      actual = id;
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-pano-escena") === id ? "true" : "false"); });
    }
    // Pannellum lee el texto de cada punto al pintarlo: al cambiar de idioma se actualiza aquí y se
    // vuelven a pintar los puntos de la escena que se está viendo (las demás lo cogen al abrirse).
    var escenas = {};
    function textos() {
      if (!viewer) return; // si aún no está abierto, crear() ya pone los textos en el idioma actual
      R.escenas.forEach(function (e) {
        escenas[e.id].hotSpots.forEach(function (h) { if (h.clave) h.text = t(h.clave); });
      });
      var id = viewer.getScene();
      escenas[id].hotSpots.slice().forEach(function (h) {
        if (!h.clave) return;
        viewer.removeHotSpot(h.id);
        viewer.addHotSpot(h);
      });
    }
    function crear() {
      var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      R.escenas.forEach(function (e) {
        escenas[e.id] = { type: "equirectangular", panorama: e.src, yaw: e.yaw, hotSpots: e.puntos.map(function (p, i) {
          return { id: e.id + "-" + i, clave: p.texto, pitch: p.pitch, yaw: p.yaw, type: "scene", sceneId: p.ir_a, text: p.texto ? t(p.texto) : p.textoPlano };
        }) };
      });
      var div = document.createElement("div");
      div.className = "pano-visor";
      div.tabIndex = 0; // las flechas del teclado mueven la panorámica
      box.innerHTML = "";
      box.appendChild(div);
      var base = { firstScene: actual, autoLoad: true, compass: false, mouseZoom: false, hfov: 100, sceneFadeDuration: quieto ? 0 : 700, strings: { loadingLabel: t("ui.recorrido.cargando"), genericWebGLError: t("ui.recorrido.error"), fileAccessError: t("ui.recorrido.error"), unknownError: t("ui.recorrido.error") } };
      if (!quieto) { base.autoRotate = -2; base.autoRotateInactivityDelay = 5000; }
      try {
        viewer = window.pannellum.viewer(div, { "default": base, scenes: escenas });
        viewer.on("scenechange", marcar);
        div.focus({ preventScroll: true });
      } catch (err) {
        // Sin visor (p. ej. móvil sin WebGL): vuelve la foto de vista previa.
        viewer = null; cargando = false; box.innerHTML = vista;
      }
    }
    function abrir(id) {
      if (id) marcar(id);
      if (viewer) { if (id && viewer.getScene() !== id) viewer.loadScene(id); return; }
      if (cargando) return;
      if (!webgl()) return aviso(true);
      cargando = true;
      if (window.pannellum) return crear();
      var css = document.createElement("link");
      css.rel = "stylesheet"; css.href = R.vendor + "pannellum.css";
      document.head.appendChild(css);
      var s = document.createElement("script");
      s.src = R.vendor + "pannellum.js";
      s.onload = crear;
      s.onerror = function () { cargando = false; s.remove(); };
      document.head.appendChild(s);
    }
    // Pannellum cancela todos los toques, así que con el dedo encima la página no bajaba. Como en los visores 3D
    // (touch-action: pan-y): un gesto de un dedo más vertical que horizontal baja la página y no le llega a
    // Pannellum; horizontal o con dos dedos (zoom), mueve la panorámica. A pantalla completa no hay página que
    // bajar: todo va al visor.
    var x0 = 0, y0 = 0, modo = "";
    box.addEventListener("touchstart", function (e) {
      modo = e.touches.length > 1 || document.fullscreenElement || document.webkitFullscreenElement ? "visor" : "";
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { capture: true, passive: true });
    box.addEventListener("touchmove", function (e) {
      if (e.touches.length > 1) modo = "visor";
      if (!modo) {
        var dx = Math.abs(e.touches[0].clientX - x0), dy = Math.abs(e.touches[0].clientY - y0);
        if (dx > 6 || dy > 6) modo = dy > dx ? "pagina" : "visor";
      }
      // Mientras no está decidido tampoco le llega: si Pannellum cancelara el primer movimiento, la página ya no bajaría.
      if (modo !== "visor") e.stopPropagation();
    }, { capture: true, passive: true });
    box.addEventListener("click", function (e) { if (e.target.closest("[data-pano-abrir]")) abrir(); });
    btns.forEach(function (b) { b.addEventListener("click", function () { abrir(b.getAttribute("data-pano-escena")); }); });
    document.addEventListener("wpm:lang", textos);
  }

  document.body.insertAdjacentHTML("afterbegin", window.PP_SPRITE || "");
  W.boot();
  bindTabs(); bindNav(); bindForms(); bindPortada(); bindPano();
})();
