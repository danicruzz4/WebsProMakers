/* Escena de Spline de la propuesta. Solo se añade si hay una.
   Hasta que se pulsa no baja nada de Spline: ni el visor (~720 KB con brotli, de cdn.spline.design) ni la escena.
   Dos modos (los decide el generador según la URL que da Spline al exportar):
   - "visor": el componente oficial <spline-viewer> con la escena (.splinecode de prod.spline.design o de media/).
   - "iframe": la Public URL (my.spline.design) en un iframe. Controla menos: no se puede saber si la escena falla.
   Sin WebGL, con muy poca memoria, o si no carga a tiempo, se queda la foto con un aviso y se puede reintentar. */
(function () {
  var C = (window.WPM_CONFIG || {}).spline, W = window.WPM, box = document.querySelector("[data-spline]");
  if (!C || !W || !box) return;
  var t = W.t;
  var ESPERA = 45000;   // con 4G lenta, el visor y una escena mediana tardan ~10-20 s; más de 45 s es que algo falla
  var estado = "foto", intentos = 0, el = null, reloj = null, teclado = false, conectado = false, turno = 0;

  function webgl() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  // Un móvil con menos de 1 GB de memoria no mueve bien una escena de Spline: mejor la foto.
  function capaz() { return webgl() && !(navigator.deviceMemory && navigator.deviceMemory < 1); }
  function aviso(on) {
    var p = box.querySelector(".spl-aviso");
    if (!on) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("p"); p.className = "spl-aviso"; p.setAttribute("role", "status"); p.setAttribute("data-i18n", "ui.modelos.error"); box.appendChild(p); }
    p.textContent = t("ui.modelos.error");
  }
  function cargando(on) {
    var cta = box.querySelector("[data-spline-cta]"), btn = box.querySelector("[data-spline-abrir]");
    box.classList.toggle("is-cargando", on);
    if (btn) btn.setAttribute("aria-busy", on ? "true" : "false");
    if (cta) { cta.setAttribute("data-i18n", on ? "ui.recorrido.cargando" : "ui.escena.ver"); cta.textContent = t(cta.getAttribute("data-i18n")); }
  }
  // Al acercar el dedo o el ratón al botón se abre ya la conexión con Spline (no descarga nada): ahorra ~0,5 s en 4G.
  function preconectar() {
    if (conectado) return;
    conectado = true;
    var hosts = C.modo === "iframe" ? [[C.src, false]] : [[C.vendor, true]].concat(/^https:/.test(C.src) ? [[C.src, true]] : []);
    hosts.forEach(function (h) {
      var l = document.createElement("link");
      l.rel = "preconnect"; l.href = new URL(h[0]).origin;
      if (h[1]) l.crossOrigin = "anonymous";
      document.head.appendChild(l);
    });
  }

  function lista(e) {
    if (e.target !== el || estado !== "cargando") return;   // un "load" tardío de un intento que ya se dio por fallido
    clearTimeout(reloj);
    estado = "lista";
    cargando(false);
    var btn = box.querySelector("[data-spline-abrir]");
    if (btn) btn.hidden = true;
    if (teclado) el.focus({ preventScroll: true });
    if (C.modo === "visor") pausarFuera(el);
  }
  // El visor de Spline pinta todos los fotogramas aunque la escena no se vea (~120 por segundo): fuera de pantalla se para.
  // stop()/play() son de la aplicación interna del visor (versión fija); si no existieran, la escena sigue igual, sin pausa.
  function pausarFuera(v) {
    var app = v._spline;
    if (!app || typeof app.stop !== "function" || typeof app.play !== "function" || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      if (v !== el) return io.disconnect();
      try { if (es[0].isIntersecting) app.play(); else app.stop(); } catch (e) { io.disconnect(); }
    });
    io.observe(box);
  }
  function fallo() {
    clearTimeout(reloj);
    if (el) { el.remove(); el = null; }
    estado = "foto";
    cargando(false);
    var btn = box.querySelector("[data-spline-abrir]");
    if (btn) btn.hidden = false;
    aviso(true);
  }
  function montar() {
    if (C.modo === "iframe") {
      el = document.createElement("iframe");
      el.src = C.src;
      el.setAttribute("allow", "fullscreen");
      el.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      el.addEventListener("load", lista);
    } else {
      el = document.createElement("spline-viewer");
      el.setAttribute("url", new URL(C.src, location.href).href);
      el.setAttribute("loading", "eager");          // ya se ha pulsado: que no espere a otra comprobación de visibilidad
      el.setAttribute("tabindex", "0");
      el.addEventListener("load-complete", lista);
      el.addEventListener("context-loss", function (e) { if (e.target === el) fallo(); });
    }
    el.setAttribute("title", t("ui.spline.ayuda"));
    el.setAttribute("data-i18n-title", "ui.spline.ayuda");
    el.setAttribute("aria-label", t("ui.spline.ayuda"));
    el.setAttribute("data-i18n-aria", "ui.spline.ayuda");
    box.insertBefore(el, box.firstChild);
  }

  function abrir() {
    if (estado !== "foto") return;
    aviso(false);
    if (!capaz()) return aviso(true);
    estado = "cargando";
    cargando(true);
    var mio = ++turno;   // si este intento se da por fallido y se pulsa otra vez, su descarga tardía no monta nada
    reloj = setTimeout(fallo, ESPERA);
    if (C.modo === "iframe") return montar();
    // El visor se pide una vez. Si esa descarga falló, el reintento pide otra URL (el navegador recuerda los import() fallidos).
    var visor = window.customElements.get("spline-viewer") ? Promise.resolve() :
      import(C.vendor + (intentos ? "?r=" + intentos : "")).catch(function (e) { intentos++; throw e; });
    // Si la escena no existe (la quitaron de Spline o la URL está mal), el visor no avisa: se queda cargando para siempre.
    // Una petición HEAD (sin descargarla, a la vez que el visor) lo dice en un momento.
    var escena = fetch(new URL(C.src, location.href).href, { method: "HEAD", cache: "no-store" })
      .then(function (r) { if (!r.ok && r.status !== 405) throw new Error("escena " + r.status); });
    Promise.all([visor, escena]).then(function () { return window.customElements.whenDefined("spline-viewer"); })
      .then(function () { if (estado === "cargando" && mio === turno) montar(); }, function () { if (estado === "cargando" && mio === turno) fallo(); });
  }

  // La rueda del ratón no mueve la escena (no atrapa el scroll de la página). Dentro de un iframe no se puede evitar.
  box.addEventListener("wheel", function (e) { e.stopPropagation(); }, { capture: true });
  ["pointerenter", "touchstart", "focusin"].forEach(function (n) { box.addEventListener(n, preconectar, { passive: true, once: true }); });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-spline-abrir]");
    if (!b) return;
    try { teclado = b.matches(":focus-visible"); } catch (err) { teclado = false; }
    abrir();
  });
})();
