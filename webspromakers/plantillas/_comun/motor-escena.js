/* Escena 3D de la propuesta (Three.js autoalojado y empaquetado: npm run vendor:three). Solo se añade si hay escena.
   Hasta que se pulsa no baja nada (ni Three.js, ~165 KB gzip, ni el GLB). Pinta solo cuando algo cambia (no hay bucle
   continuo), para fuera de pantalla y, sin WebGL o si algo falla, se queda la foto con un aviso. */
(function () {
  var C = (window.WPM_CONFIG || {}).escena, W = window.WPM, box = document.querySelector("[data-escena]");
  if (!C || !W || !box) return;
  var t = W.t, $all = W.$all;
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var vistaBtns = $all("[data-escena-vista]");
  var T = null, renderer = null, scene, camera, controls, etiquetas = [], vistas = [];
  var estado = "foto", pendiente = false, visible = true, viaje = null, ultimo = 0, vistaPedida = 0, teclado = false, intentos = 0, observadores = [];

  function webgl() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  function aviso(on) {
    var p = box.querySelector(".esc-aviso");
    if (!on) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("p"); p.className = "esc-aviso"; p.setAttribute("role", "status"); p.setAttribute("data-i18n", "ui.modelos.error"); box.appendChild(p); }
    p.textContent = t("ui.modelos.error");
  }
  function cargando(on) {
    var cta = box.querySelector("[data-escena-cta]"), btn = box.querySelector("[data-escena-abrir]");
    box.classList.toggle("is-cargando", on);
    if (btn) btn.setAttribute("aria-busy", on ? "true" : "false");
    if (cta) { cta.setAttribute("data-i18n", on ? "ui.recorrido.cargando" : "ui.escena.ver"); cta.textContent = t(cta.getAttribute("data-i18n")); }
  }
  function marcar(i) { vistaBtns.forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-escena-vista") === i ? "true" : "false"); }); }

  // ---------- pintar solo cuando hace falta ----------
  function pedir() { if (!pendiente && visible && renderer) { pendiente = true; requestAnimationFrame(frame); } }
  function frame(ahora) {
    pendiente = false;
    if (!renderer) return;
    var dt = ultimo ? Math.min((ahora - ultimo) / 1000, 0.1) : 0;
    ultimo = ahora;
    var sigue = false;
    if (viaje) sigue = avanzarViaje(ahora);
    if (controls.update(dt)) sigue = true;   // true mientras se mueve (inercia o giro automático)
    if (controls.autoRotate) sigue = true;
    renderer.render(scene, camera);
    colocarEtiquetas();
    if (!sigue || ahora - ultimaTapada > 500) tapadas(ahora);
    if (sigue) pedir(); else ultimo = 0;
  }
  var P = null, rayo = null, ultimaTapada = 0;
  // Un punto detrás de una pared no debe verse. Se mira al pararse la cámara y, mientras se mueve, cada medio segundo
  // (no en cada fotograma: con modelos grandes, lanzar rayos cuesta).
  function tapadas(ahora) {
    ultimaTapada = ahora;
    if (!etiquetas.length) return;
    etiquetas.forEach(function (e) {
      var dir = e.pos.clone().sub(camera.position), d = dir.length();
      rayo.set(camera.position, dir.normalize());
      rayo.far = d;
      var choque = rayo.intersectObject(scene, true)[0];
      e.el.classList.toggle("is-tapado", !!choque && choque.distance < d - 0.05 * d);
    });
  }
  function colocarEtiquetas() {
    if (!etiquetas.length) return;
    var w = box.clientWidth, h = box.clientHeight;
    etiquetas.forEach(function (e) {
      P.copy(e.pos).project(camera);
      var fuera = P.z > 1 || P.x < -1.1 || P.x > 1.1 || P.y < -1.1 || P.y > 1.1;
      e.el.hidden = fuera;
      if (fuera) return;
      // La etiqueta no se sale de la caja por los lados (en el móvil la caja es estrecha).
      var m = (e.el.offsetWidth / 2) + 6, x = Math.min(Math.max((P.x + 1) / 2 * w, m), w - m);
      e.el.style.transform = "translate(" + Math.round(x) + "px," + Math.round((1 - P.y) / 2 * h) + "px) translate(-50%,-115%)";
    });
  }

  // ---------- vistas: la cámara viaja suave (o salta, con "reducir movimiento") ----------
  function irA(i) {
    var v = vistas[i];
    marcar(i);
    if (!v) return;
    parar();
    if (quieto) { camera.position.copy(v.camara); controls.target.copy(v.objetivo); controls.update(); pedir(); return; }
    viaje = { t0: performance.now(), desdeC: camera.position.clone(), desdeO: controls.target.clone(), v: v };
    pedir();
  }
  function avanzarViaje(ahora) {
    var k = Math.min((ahora - viaje.t0) / 900, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    camera.position.lerpVectors(viaje.desdeC, viaje.v.camara, e);
    controls.target.lerpVectors(viaje.desdeO, viaje.v.objetivo, e);
    if (k >= 1) viaje = null;
    return !!viaje;
  }
  function parar() { controls.autoRotate = false; viaje = null; }

  // ---------- encuadre automático si no hay vistas ----------
  function encuadrar(obj) {
    var caja = new T.Box3().setFromObject(obj), centro = caja.getCenter(new T.Vector3()), tam = caja.getSize(new T.Vector3());
    var radio = Math.max(tam.x, tam.y, tam.z) * 0.5 || 1;
    var d = radio / Math.sin((camera.fov * Math.PI / 180) / 2) * 0.9;
    camera.near = radio / 100; camera.far = radio * 40; camera.updateProjectionMatrix();
    controls.minDistance = radio * 0.3; controls.maxDistance = radio * 4;
    return { camara: new T.Vector3(centro.x + d * 0.6, centro.y + d * 0.45, centro.z + d * 0.65), objetivo: centro };
  }

  function tamano() {
    if (!renderer) return;
    var w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Las vistas se piensan en horizontal (16:9). En una caja vertical se abre el ángulo para que quepa lo mismo
    // a los lados, con un tope para que no se deforme.
    var ref = 16 / 9, base = 45 * Math.PI / 180;
    camera.fov = camera.aspect >= ref ? 45 : Math.min(75, 2 * Math.atan(Math.tan(base / 2) * ref / camera.aspect) * 180 / Math.PI);
    camera.updateProjectionMatrix();
    pedir();
  }

  function deshacer() {
    if (renderer) { renderer.dispose(); renderer.domElement.remove(); }
    if (controls) controls.dispose();
    observadores.forEach(function (o) { o.disconnect(); });
    observadores = [];
    etiquetas.forEach(function (e) { e.el.remove(); });
    renderer = null; controls = null; etiquetas = []; viaje = null; estado = "foto";
  }
  function fallo() {
    deshacer();
    var btn = box.querySelector("[data-escena-abrir]");
    if (btn) btn.hidden = false;
    cargando(false); aviso(true);
  }

  function crear(glb) {
    var dpr = window.devicePixelRatio || 1;
    renderer = new T.WebGLRenderer({ antialias: dpr < 2, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(dpr, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;
    var cv = renderer.domElement;
    cv.tabIndex = 0;
    cv.setAttribute("role", "img");
    cv.setAttribute("data-i18n-aria", "ui.escena.ayuda");
    cv.setAttribute("aria-label", t("ui.escena.ayuda"));
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fallo(); });
    scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xffffff, 0x8a7d6c, 2.4));
    var sol = new T.DirectionalLight(0xffffff, 1.8);
    sol.position.set(5, 10, 7);
    scene.add(sol);
    scene.add(glb.scene);
    camera = new T.PerspectiveCamera(45, 1, 0.1, 1000);
    controls = new T.OrbitControls(camera, cv);
    cv.style.touchAction = "pan-y";           // OrbitControls pone "none": así el dedo en vertical sigue bajando por la página
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.zoomToCursor = false;
    controls.maxPolarAngle = Math.PI * 0.49;  // no se mete bajo el suelo
    controls.addEventListener("change", pedir);
    controls.addEventListener("start", function () { parar(); marcar(-1); });
    var auto = encuadrar(glb.scene);
    vistas = C.vistas.length ? C.vistas.map(function (v) { return { camara: new T.Vector3().fromArray(v.camara), objetivo: new T.Vector3().fromArray(v.objetivo) }; }) : [auto];
    // Los límites del zoom no pueden recortar una vista que se ha pedido (OrbitControls la acercaría o alejaría sola).
    vistas.forEach(function (v) {
      var dist = v.camara.distanceTo(v.objetivo);
      controls.minDistance = Math.min(controls.minDistance, dist * 0.8);
      controls.maxDistance = Math.max(controls.maxDistance, dist * 1.25);
      camera.far = Math.max(camera.far, dist * 10);
    });
    camera.updateProjectionMatrix();
    var v0 = vistas[vistaPedida] || vistas[0];
    camera.position.copy(v0.camara); controls.target.copy(v0.objetivo); controls.update();
    // Gira sola un rato para que se vea que es 3D (no con "reducir movimiento"); luego se para y deja de pintar.
    if (!quieto) { controls.autoRotate = true; controls.autoRotateSpeed = 0.6; setTimeout(function () { if (controls) controls.autoRotate = false; }, 15000); }
    P = new T.Vector3(); rayo = new T.Raycaster();
    etiquetas = C.puntos.map(function (p) {
      var el = document.createElement("span");
      el.className = "esc-punto";
      if (p.texto) { el.setAttribute("data-i18n", p.texto); el.textContent = t(p.texto); } else el.textContent = p.textoPlano;
      box.appendChild(el);
      return { el: el, pos: new T.Vector3().fromArray(p.posicion) };
    });
    cv.addEventListener("keydown", function (e) {
      var a = e.key === "ArrowLeft" ? -0.12 : e.key === "ArrowRight" ? 0.12 : 0;
      if (!a) return;
      e.preventDefault(); parar(); marcar(-1);
      var off = camera.position.clone().sub(controls.target).applyAxisAngle(new T.Vector3(0, 1, 0), a);
      camera.position.copy(controls.target).add(off); controls.update(); pedir();
    });
    box.insertBefore(cv, box.firstChild);
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(tamano); ro.observe(box); observadores.push(ro); } else window.addEventListener("resize", tamano);
    if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) pedir(); }); io.observe(box); observadores.push(io); }
    tamano();
    estado = "lista";
    marcar(C.vistas.length ? vistaPedida : -1);
    var btn = box.querySelector("[data-escena-abrir]");
    cargando(false);
    if (btn) btn.hidden = true;
    if (teclado) cv.focus({ preventScroll: true });
  }

  function abrir(i) {
    vistaPedida = i || 0;
    if (estado === "lista") return irA(vistaPedida);
    if (estado === "cargando") return;
    aviso(false);
    if (!webgl()) return aviso(true);
    estado = "cargando";
    cargando(true);
    // Three.js se pide una vez. Si esa descarga falló (p. ej. se cortó la red), el reintento pide otra URL,
    // porque el navegador recuerda los import() fallidos.
    var libreria = T ? Promise.resolve(T) : import(C.vendor + (intentos ? "?r=" + intentos : "")).catch(function (e) { intentos++; throw e; });
    libreria.then(function (mod) {
      T = mod;
      var loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
      return new Promise(function (ok, ko) { loader.load(C.src, ok, undefined, ko); });
    }).then(function (glb) {
      try { crear(glb); } catch (e) { fallo(); }
    }, function () { fallo(); });
  }

  // La rueda sola no hace zoom (no atrapa el scroll de la página): se corta antes de llegar al visor.
  // Se acerca con dos dedos en el móvil, pellizcando el trackpad o con Ctrl + rueda (los dos llegan con ctrlKey).
  box.addEventListener("wheel", function (e) { if (!e.ctrlKey) e.stopPropagation(); }, { capture: true });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-escena-abrir]");
    if (!b) return;
    try { teclado = b.matches(":focus-visible"); } catch (err) { teclado = false; }
    abrir(0);
  });
  vistaBtns.forEach(function (b) { b.addEventListener("click", function () { teclado = false; abrir(+b.getAttribute("data-escena-vista")); }); });
})();
