/* ==========================================================================
   PELANGI PREMIUM DEMO · FOTOS INTERACTIVAS
   - Visor a pantalla completa: deslizar, flechas, teclado, miniaturas.
   - Carrusel por habitación (scroll-snap nativo, ligero).
   - Galería con filtros.
   Sin librerías externas.
   ========================================================================== */
(function () {
  const { esc, $, $$, photo } = window.PBR;

  /* ---------- visor ---------- */
  let items = [], idx = 0, lastFocus = null, box = null;

  function build() {
    box = document.createElement("div");
    box.className = "lb"; box.hidden = true;
    box.innerHTML = `
      <div class="lb-panel" role="dialog" aria-modal="true" aria-label="Photo viewer">
        <div class="lb-top"><p class="lb-count" aria-live="polite"></p><button type="button" class="lb-x" data-lb-close aria-label="Close photos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        <div class="lb-stage">
          <button type="button" class="lb-nav lb-prev" data-lb-step="-1" aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
          <figure class="lb-fig"><img class="lb-img" alt=""><figcaption class="lb-cap"></figcaption></figure>
          <button type="button" class="lb-nav lb-next" data-lb-step="1" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
        </div>
        <div class="lb-thumbs" role="group" aria-label="All photos"></div>
      </div>`;
    document.body.appendChild(box);

    box.addEventListener("click", (e) => {
      if (e.target.closest("[data-lb-close]") || e.target.classList.contains("lb-stage")) return close();
      const s = e.target.closest("[data-lb-step]"); if (s) return go(idx + Number(s.dataset.lbStep));
      const t = e.target.closest("[data-lb-thumb]"); if (t) return go(Number(t.dataset.lbThumb));
    });
    // en document: tras deslizar con el ratón el foco puede quedar fuera del visor
    document.addEventListener("keydown", (e) => {
      if (box.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
      else if (e.key === "Tab") {
        const f = $$("button:not([hidden])", box).filter((x) => x.offsetParent !== null);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // deslizar con el dedo (o arrastrar con el ratón)
    const fig = $(".lb-fig", box); let x0 = null, y0 = 0, dx = 0;
    fig.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; dx = 0; fig.setPointerCapture(e.pointerId); fig.classList.add("is-drag"); });
    fig.addEventListener("pointermove", (e) => { if (x0 == null) return; dx = e.clientX - x0; if (Math.abs(dx) > Math.abs(e.clientY - y0)) fig.style.transform = `translateX(${dx}px)`; });
    const end = () => {
      if (x0 == null) return; fig.classList.remove("is-drag"); fig.style.transform = "";
      if (dx < -50) go(idx + 1); else if (dx > 50) go(idx - 1);
      x0 = null;
    };
    fig.addEventListener("pointerup", end); fig.addEventListener("pointercancel", end);
  }

  function go(n) {
    if (!items.length) return;
    const dir = n > idx ? 1 : -1;
    idx = (n + items.length) % items.length;
    const it = items[idx]; const img = $(".lb-img", box);
    img.classList.remove("in-l", "in-r"); void img.offsetWidth; img.classList.add(dir > 0 ? "in-r" : "in-l");
    img.src = photo(it.pic); img.alt = it.cap || "";
    $(".lb-cap", box).textContent = it.cap || "";
    $(".lb-count", box).textContent = `${idx + 1} / ${items.length}`;
    $$("[data-lb-thumb]", box).forEach((t, i) => { const on = i === idx; t.classList.toggle("is-on", on); t.setAttribute("aria-current", on); if (on) t.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); });
    // precarga de la siguiente y la anterior
    [idx + 1, idx - 1].forEach((k) => { const j = items[(k + items.length) % items.length]; if (j) new Image().src = photo(j.pic); });
  }

  function open(list, start = 0) {
    if (!box) build();
    items = list; idx = start; lastFocus = document.activeElement;
    const single = list.length < 2;
    $$(".lb-nav", box).forEach((b) => (b.hidden = single));
    $(".lb-thumbs", box).hidden = single;
    $(".lb-thumbs", box).innerHTML = list.map((it, i) => `<button type="button" data-lb-thumb="${i}" aria-label="Photo ${i + 1}${it.cap ? `: ${esc(it.cap)}` : ""}"><img src="${photo(it.pic)}" alt="" loading="lazy"></button>`).join("");
    box.hidden = false; document.documentElement.classList.add("lb-open");
    requestAnimationFrame(() => box.classList.add("is-open"));
    go(start);
    $(".lb-x", box).focus();
  }

  function close() {
    box.classList.remove("is-open"); document.documentElement.classList.remove("lb-open");
    setTimeout(() => { box.hidden = true; $(".lb-img", box).removeAttribute("src"); }, 220);
    lastFocus && lastFocus.focus && lastFocus.focus();
  }

  /* ---------- carrusel ---------- */
  function carousel(id, list, label) {
    return `<div class="car" data-car>
      <div class="car-track" role="group" aria-label="${esc(label)}, ${list.length} photos" tabindex="-1">
        ${list.map((it, i) => `<button type="button" class="car-slide" data-car-open="${esc(id)}" data-i="${i}" aria-label="Open photo ${i + 1} of ${list.length}: ${esc(it.cap)}"><img src="${photo(it.pic)}" alt="" loading="lazy" decoding="async" draggable="false"></button>`).join("")}
      </div>
      ${list.length > 1 ? `<button type="button" class="car-arrow car-prev" data-car-step="-1" aria-label="Previous photo" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button type="button" class="car-arrow car-next" data-car-step="1" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
      <div class="car-dots" aria-hidden="true">${list.map((_, i) => `<span class="${i ? "" : "is-on"}"></span>`).join("")}</div>` : ""}
    </div>`;
  }

  function bindCarousels(root, sets) {
    $$("[data-car]", root).forEach((car) => {
      const track = $(".car-track", car);
      const update = () => {
        const i = Math.round(track.scrollLeft / track.clientWidth);
        $$(".car-dots span", car).forEach((d, k) => d.classList.toggle("is-on", k === i));
        const p = $(".car-prev", car), n = $(".car-next", car);
        if (p) p.hidden = i === 0; if (n) n.hidden = i >= track.children.length - 1;
      };
      let raf = 0; track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
      car.addEventListener("click", (e) => {
        const s = e.target.closest("[data-car-step]");
        if (s) { track.scrollBy({ left: track.clientWidth * Number(s.dataset.carStep), behavior: "smooth" }); return; }
        const o = e.target.closest("[data-car-open]");
        if (o) open(sets[o.dataset.carOpen], Number(o.dataset.i));
      });
    });
  }

  /* ---------- galería con filtros ---------- */
  function gallery(root, list) {
    const cats = ["All", ...new Set(list.map((x) => x.cat))];
    let cur = "All";
    const tabs = $("[data-gal-tabs]", root), grid = $("[data-gal-grid]", root);
    tabs.innerHTML = cats.map((c) => `<button type="button" aria-pressed="${c === cur}" data-cat="${esc(c)}">${esc(c)} <span>${c === "All" ? list.length : list.filter((x) => x.cat === c).length}</span></button>`).join("");
    const shown = () => list.filter((x) => cur === "All" || x.cat === cur);
    function paint() {
      grid.innerHTML = shown().map((it, i) => `<button type="button" class="gal-item ${i % 7 === 0 ? "g-wide" : i % 7 === 4 ? "g-tall" : ""}" data-gal="${i}" aria-label="Open photo: ${esc(it.cap)}"><img src="${photo(it.pic)}" alt="" loading="lazy" decoding="async"><span class="gal-cap">${esc(it.cap)}</span></button>`).join("");
    }
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cat]"); if (!b) return;
      cur = b.dataset.cat; $$("[data-cat]", tabs).forEach((x) => x.setAttribute("aria-pressed", x === b)); paint();
    });
    grid.addEventListener("click", (e) => { const b = e.target.closest("[data-gal]"); if (b) open(shown(), Number(b.dataset.gal)); });
    paint();
  }

  window.PBR.photos = { open, carousel, bindCarousels, gallery };
})();
