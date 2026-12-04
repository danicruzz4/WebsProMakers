/* ==========================================================================
   PELANGI PREMIUM DEMO · RECORRIDO "DE LA PLAYA AL CHALET"
   Al hacer scroll, la cámara avanza: playa → jardines → chalet → dentro de
   la habitación. Hoy con fotos (zoom + fundido). Si el resort nos da un
   vídeo (dron o paseo), se pone en `video` y el scroll lo avanza fotograma
   a fotograma, con el mismo código.
   ========================================================================== */
(function () {
  const { $, $$, esc, photo } = window.PBR;

  const WALK = {
    video: null, // ej. "video/walk-in.mp4" (H.264, 1080p, sin audio, < 8 MB)
    scenes: [
      { pic: "beachWide", title: "Start on Cenang Beach", text: "The sunset side of Langkawi, a few steps from the gardens." },
      { pic: "hero", title: "Walk through the gardens", text: "Timber chalets, palms and pools around the resort lake." },
      { pic: "chaletCrop", title: "Up to your chalet", text: "Long pitched roofs inspired by traditional Kedah houses." },
      { pic: "room1", title: "And step inside", text: "Garden Terrace: 46.5 m², private verandah, king or twin beds." }
    ]
  };

  document.addEventListener("DOMContentLoaded", () => {
    const sec = $("[data-walk]"); if (!sec) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = WALK.scenes.length;
    const stage = $(".walk-stage", sec);

    stage.innerHTML = (WALK.video
      ? `<video class="walk-video" src="${esc(WALK.video)}" muted playsinline preload="auto"></video>`
      : WALK.scenes.map((s, i) => `<div class="walk-layer" style="z-index:${n - i}"><img src="${photo(s.pic)}" alt="" ${i ? 'loading="lazy"' : ""} decoding="async"></div>`).join(""))
      + `<div class="walk-shade"></div>
      <div class="walk-copy">${WALK.scenes.map((s, i) => `<div class="walk-txt" data-i="${i}"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("")}</div>
      <ol class="walk-steps" aria-hidden="true">${WALK.scenes.map(() => "<li></li>").join("")}</ol>
      <p class="walk-hint" aria-hidden="true">Scroll to walk in</p>
      <div class="walk-end"><button type="button" class="btn btn-solid" data-open="stay" data-preset='{"room":"garden-terrace"}'>Request a Garden Terrace</button></div>`;

    const layers = $$(".walk-layer", sec), texts = $$(".walk-txt", sec), dots = $$(".walk-steps li", sec);
    const video = $(".walk-video", sec);
    let ticking = false;

    function frame() {
      ticking = false;
      const r = sec.getBoundingClientRect(); const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / (r.height - vh)));   // 0 → 1 a lo largo de la sección
      const pos = p * (n - 0.001);                                     // 0 → n
      const cur = Math.floor(pos), t = pos - cur;                     // escena actual y avance dentro de ella

      if (video && video.duration) video.currentTime = p * video.duration;
      layers.forEach((l, i) => {
        // cada capa se acerca mientras está activa y se funde en el último 35 %
        const local = i < cur ? 1 : i > cur ? 0 : t;
        const scale = reduce ? 1 : 1 + local * 0.45;
        const fade = i === n - 1 ? 1 : i < cur ? 0 : i > cur ? 1 : 1 - Math.max(0, (t - 0.65) / 0.35);
        l.style.opacity = fade;
        l.firstElementChild.style.transform = `scale(${scale.toFixed(4)})`;
      });
      texts.forEach((x, i) => x.classList.toggle("is-on", i === cur));
      dots.forEach((d, i) => d.classList.toggle("is-on", i <= cur));
      sec.classList.toggle("is-started", p > 0.02);
      sec.classList.toggle("is-end", p > 0.9);
    }
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // carga las fotos del recorrido cuando la sección se acerca
    new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { $$("img", sec).forEach((i) => (i.loading = "eager")); ob.disconnect(); } }, { rootMargin: "800px" }).observe(sec);
    frame();
  });
})();
