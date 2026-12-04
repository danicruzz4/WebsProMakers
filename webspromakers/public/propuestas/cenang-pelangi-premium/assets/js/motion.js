/* ==========================================================================
   PELANGI PREMIUM DEMO · RECORRIDO "DE LA PLAYA AL CHALET"
   Al hacer scroll, la cámara avanza: mar → jardines → chalets → piscina →
   terraza → dentro de la habitación. Hoy con fotos (zoom + fundido). Si el resort nos da un
   vídeo (dron o paseo), se pone en `video` y el scroll lo avanza fotograma
   a fotograma, con el mismo código.
   ========================================================================== */
(function () {
  const { $, $$, esc, photo } = window.PBR;

  /* Cada escena: hacia dónde avanza la cámara (ox, oy en %) y cuánto se acerca (to).
     hero → chaletCrop y pool → cafePool son recortes de la misma foto: el zoom
     termina justo en el encuadre de la escena siguiente y el cambio no se nota. */
  const WALK = {
    video: null, // ej. "video/walk-in.mp4" (H.264, 1080p, sin audio, < 8 MB)
    scenes: [
      { pic: "waves", ox: 50, oy: 62, to: 1.7, title: "Arrive on the Andaman Sea", text: "Langkawi's west coast, where the sun sets over the islands." },
      { pic: "hero", ox: 30, oy: 50, to: 2.0, title: "Into the gardens", text: "Timber chalets, palms and pools around the resort lake." },
      { pic: "chaletCrop", ox: 52, oy: 78, to: 1.55, title: "Past the chalets", text: "Long pitched roofs inspired by traditional Kedah houses." },
      { pic: "pool", ox: 20, oy: 80, to: 1.8, title: "Along the pool deck", text: "Sun loungers a few steps from your door." },
      { pic: "cafePool", ox: 62, oy: 42, to: 1.6, title: "Up to your verandah", text: "Every chalet opens onto its own private verandah." },
      { pic: "room1", ox: 45, oy: 58, to: 1.18, title: "And step inside", text: "Garden Terrace: 46.5 m², king or twin beds, rain shower." }
    ]
  };

  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  document.addEventListener("DOMContentLoaded", () => {
    const sec = $("[data-walk]"); if (!sec) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = WALK.scenes.length;
    const stage = $(".walk-stage", sec);
    sec.style.setProperty("--walk-scenes", n);

    stage.innerHTML = (WALK.video
      ? `<video class="walk-video" src="${esc(WALK.video)}" muted playsinline preload="auto"></video>`
      : `<div class="walk-cam">${WALK.scenes.map((s, i) => `<div class="walk-layer" style="z-index:${n - i}"><img src="${photo(s.pic)}" alt="" ${i ? 'loading="lazy"' : ""} decoding="async" style="transform-origin:${s.ox}% ${s.oy}%"></div>`).join("")}</div>`)
      + `<div class="walk-shade"></div><div class="walk-vignette"></div>
      <div class="walk-copy">${WALK.scenes.map((s, i) => `<div class="walk-txt" data-i="${i}"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("")}</div>
      <ol class="walk-steps" aria-hidden="true">${WALK.scenes.map(() => "<li></li>").join("")}</ol>
      <div class="walk-bar" aria-hidden="true"><span></span></div>
      <p class="walk-hint" aria-hidden="true">Scroll to walk in</p>
      <div class="walk-end"><button type="button" class="btn btn-solid" data-open="stay" data-preset='{"room":"garden-terrace"}'>Request a Garden Terrace</button></div>`;

    const cam = $(".walk-cam", sec);
    const layers = $$(".walk-layer", sec), imgs = layers.map((l) => l.firstElementChild);
    const texts = $$(".walk-txt", sec), dots = $$(".walk-steps li", sec), bar = $(".walk-bar span", sec);
    const video = $(".walk-video", sec);
    let target = 0, shown = 0, running = false, lastCur = -1;

    const progress = () => { const r = sec.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight))); };

    function paint(p) {
      const pos = p * (n - 0.0001), cur = Math.floor(pos), t = pos - cur;
      if (video && video.duration) video.currentTime = p * video.duration;
      WALK.scenes.forEach((s, i) => {
        // avance de la cámara dentro de la escena: 0 → 1 (suavizado)
        const local = i < cur ? 1 : i > cur ? 0 : ease(t);
        const scale = reduce ? 1 : 1 + local * (s.to - 1);
        // fundido en el último 28 % de la escena, con un desenfoque corto (sensación de movimiento)
        const f = i === n - 1 ? 0 : i < cur ? 1 : i > cur ? 0 : Math.max(0, (t - 0.72) / 0.28);
        layers[i].style.opacity = i < cur && i !== n - 1 ? 0 : 1 - f;
        imgs[i].style.transform = `scale(${scale.toFixed(4)})`;
        imgs[i].style.filter = !reduce && f > 0 && f < 1 ? `blur(${(Math.sin(f * Math.PI) * 4).toFixed(2)}px)` : "";
      });
      // balanceo leve, como al caminar
      if (cam && !reduce) cam.style.transform = `translate3d(${(Math.sin(p * Math.PI * n * 2) * 5).toFixed(2)}px, ${(Math.sin(p * Math.PI * n * 4) * 3).toFixed(2)}px, 0) rotate(${(Math.sin(p * Math.PI * n * 2) * 0.25).toFixed(3)}deg)`;
      if (cur !== lastCur) { texts.forEach((x, i) => x.classList.toggle("is-on", i === cur)); dots.forEach((d, i) => d.classList.toggle("is-on", i <= cur)); lastCur = cur; }
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
      sec.classList.toggle("is-started", p > 0.01);
      sec.classList.toggle("is-end", p > 0.93);
    }

    // inercia: la imagen sigue al scroll con un pequeño retardo, como una cámara con estabilizador
    function loop() {
      shown += (target - shown) * (reduce ? 1 : 0.14);
      if (Math.abs(target - shown) < 0.0005) shown = target;
      paint(shown);
      if (shown !== target) requestAnimationFrame(loop); else running = false;
    }
    const onScroll = () => { target = progress(); if (!running) { running = true; requestAnimationFrame(loop); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { imgs.forEach((i) => (i.loading = "eager")); ob.disconnect(); } }, { rootMargin: "1000px" }).observe(sec);
    shown = target = progress(); paint(shown);
  });
})();
