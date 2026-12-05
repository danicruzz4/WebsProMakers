/* Visor 3D de la propuesta (model-viewer, autoalojado). Solo se añade si hay modelos.
   Hasta que se pulsa no baja nada: ni la librería (~290 KB gzip) ni el GLB. Sin WebGL o si falla, se queda la foto. */
(function () {
  var C = (window.WPM_CONFIG || {}).modelos, W = window.WPM;
  if (!C || !W) return;
  var t = W.t, libreria = null;
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function webgl() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  function cargarLibreria() {
    if (libreria) return libreria;
    libreria = new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.type = "module";
      s.src = C.vendor + "model-viewer.min.js";
      s.onload = function () {
        customElements.whenDefined("model-viewer").then(function () {
          // Los GLB salen del generador comprimidos con meshopt: el decodificador también va autoalojado.
          customElements.get("model-viewer").meshoptDecoderLocation = C.meshopt;
          ok();
        });
      };
      s.onerror = function () { libreria = null; s.remove(); ko(); };
      document.head.appendChild(s);
    });
    return libreria;
  }
  function aviso(box, on) {
    var p = box.querySelector(".m3d-aviso");
    if (!on) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("p"); p.className = "m3d-aviso"; p.setAttribute("role", "status"); p.setAttribute("data-i18n", "ui.modelos.error"); box.appendChild(p); }
    p.textContent = t("ui.modelos.error");
  }
  function estado(box, cargando) {
    var cta = box.querySelector("[data-modelo-cta]"), btn = box.querySelector("[data-modelo-abrir]");
    box.classList.toggle("is-cargando", cargando);
    if (btn) btn.setAttribute("aria-busy", cargando ? "true" : "false");
    if (cta) { cta.setAttribute("data-i18n", cargando ? "ui.recorrido.cargando" : "ui.modelos.ver"); cta.textContent = t(cta.getAttribute("data-i18n")); }
  }
  function abrir(box) {
    if (box.classList.contains("is-cargando") || box.querySelector("model-viewer")) return;
    var m = C.items[+box.getAttribute("data-modelo")], img = box.querySelector("img"), btn0 = box.querySelector("[data-modelo-abrir]");
    // Solo se mueve el foco si se abrió con el teclado (con el dedo o el ratón saldría un marco azul sin motivo).
    var teclado = false;
    try { teclado = !!btn0 && btn0.matches(":focus-visible"); } catch (e) {}
    aviso(box, false);
    if (!m) return;
    if (!webgl()) return aviso(box, true);
    estado(box, true);
    cargarLibreria().then(function () {
      var v = document.createElement("model-viewer");
      v.setAttribute("src", m.src);
      if (m.alt) { v.setAttribute("alt", t(m.alt)); v.setAttribute("data-i18n-alt", m.alt); } else v.setAttribute("alt", m.altPlano);
      v.setAttribute("loading", "eager");
      v.setAttribute("camera-controls", "");
      v.setAttribute("touch-action", "pan-y");  // en el móvil, arrastrar en vertical sigue moviendo la página
      // Zoom: pellizco en el móvil y en el trackpad, o Ctrl + rueda. La rueda sola sigue bajando por la página:
      // se corta en captura antes de llegar al visor (está dentro del shadow DOM). El pellizco del trackpad llega con ctrlKey.
      v.addEventListener("wheel", function (e) { if (!e.ctrlKey) e.stopPropagation(); }, { capture: true });
      // Tope del zoom: al llegar al radio mínimo model-viewer sigue cerrando el ángulo (por defecto hasta 12°) y se
      // ven los píxeles de la textura. Con 30° (el ángulo inicial) se para a ~1,8× con la textura limpia.
      v.setAttribute("min-field-of-view", "30deg");
      v.setAttribute("interaction-prompt", "none");
      v.setAttribute("shadow-intensity", "1");
      if (img && img.currentSrc) v.setAttribute("poster", img.currentSrc);
      if (!quieto) { v.setAttribute("auto-rotate", ""); v.setAttribute("rotation-per-second", "18deg"); }
      if (m.ar) {
        v.setAttribute("ar", "");
        // Sin "scene-viewer": la app de Google podría no leer GLB con meshopt y WebP. Android con WebXR y iPhone (Quick Look) sí.
        v.setAttribute("ar-modes", "webxr quick-look");
        var b = document.createElement("button");
        b.type = "button"; b.slot = "ar-button"; b.className = "m3d-ar";
        b.setAttribute("data-i18n", "ui.modelos.ar"); b.textContent = t("ui.modelos.ar");
        v.appendChild(b);
      }
      v.addEventListener("load", function () {
        var btn = box.querySelector("[data-modelo-abrir]");
        estado(box, false);
        if (btn) btn.remove();
      }, { once: true });
      // Cuando se ve el modelo, el foco pasa a la zona del visor que responde a las flechas (está dentro del shadow DOM).
      if (teclado) v.addEventListener("poster-dismissed", function () {
        var zona = v.shadowRoot && v.shadowRoot.querySelector('[tabindex="0"]');
        (zona || v).focus({ preventScroll: true });
      }, { once: true });
      v.addEventListener("error", function () { v.remove(); estado(box, false); aviso(box, true); }, { once: true });
      box.appendChild(v);
    }, function () { estado(box, false); aviso(box, true); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-modelo-abrir]");
    if (b) abrir(b.closest("[data-modelo]"));
  });
})();
