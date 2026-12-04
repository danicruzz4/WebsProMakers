/* ==========================================================================
   PELANGI PREMIUM DEMO · CALENDARIO INTERACTIVO
   Modo "range" (entrada/salida) y "single" (una fecha). Teclado: flechas,
   Inicio/Fin de semana, RePág/AvPág para mes. Sin dependencias.
   ========================================================================== */
(function () {
  const { D, esc } = window.PBR;
  const DOW = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

  function Calendar(el, opts) {
    const o = Object.assign({ mode: "single", min: D.today(), max: D.add(D.today(), 365), maxRange: 30, start: null, end: null, value: null, onChange() {} }, opts);
    let view = new Date((o.start ? D.parse(o.start) : o.value ? D.parse(o.value) : o.min).getFullYear(), (o.start ? D.parse(o.start) : o.value ? D.parse(o.value) : o.min).getMonth(), 1);
    let start = o.start, end = o.end, value = o.value, hover = null, focusIso = null;
    const months = () => (window.matchMedia("(min-width: 760px)").matches && o.mode === "range" ? 2 : 1);

    function disabled(d) {
      if (d < o.min || d > o.max) return true;
      if (o.mode === "range" && start && !end) {
        const s = D.parse(start);
        if (d > s && D.nights(start, D.iso(d)) > o.maxRange) return true;
      }
      return false;
    }

    function monthHtml(m) {
      const first = new Date(m.getFullYear(), m.getMonth(), 1);
      const lead = (first.getDay() + 6) % 7;
      const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      let cells = "";
      for (let i = 0; i < lead; i++) cells += `<span class="cal-empty"></span>`;
      for (let d = 1; d <= days; d++) {
        const date = new Date(m.getFullYear(), m.getMonth(), d), iso = D.iso(date);
        const cls = ["cal-day"]; let sel = false;
        if (o.mode === "single" && iso === value) { cls.push("is-sel"); sel = true; }
        if (o.mode === "range") {
          const rEnd = end || (start && hover ? hover : null);
          if (iso === start) { cls.push("is-start"); sel = true; if (!end) cls.push("is-solo"); }
          if (iso === end) { cls.push("is-end"); sel = true; }
          if (start && rEnd && iso > start && iso < rEnd) cls.push("is-in");
          if (!end && hover && iso === hover && hover > start) cls.push("is-hover-end");
        }
        if (iso === D.iso(D.today())) cls.push("is-today");
        const dis = disabled(date);
        cells += `<button type="button" class="${cls.join(" ")}" data-iso="${iso}" ${dis ? "disabled" : ""} aria-pressed="${sel}" aria-label="${esc(D.long(iso))}" tabindex="-1">${d}</button>`;
      }
      const title = m.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
      return `<div class="cal-month"><div class="cal-title" aria-live="polite">${title}</div><div class="cal-dow">${DOW.map((x) => `<span>${x}</span>`).join("")}</div><div class="cal-grid" role="group" aria-label="${title}">${cells}</div></div>`;
    }

    function render() {
      const n = months();
      const canPrev = new Date(view.getFullYear(), view.getMonth(), 1) > new Date(o.min.getFullYear(), o.min.getMonth(), 1);
      const lastShown = new Date(view.getFullYear(), view.getMonth() + n - 1, 1);
      const canNext = lastShown < new Date(o.max.getFullYear(), o.max.getMonth(), 1);
      let html = `<div class="cal-nav"><button type="button" class="cal-arrow" data-nav="-1" ${canPrev ? "" : "disabled"} aria-label="Previous month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="cal-arrow" data-nav="1" ${canNext ? "" : "disabled"} aria-label="Next month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="cal-months">`;
      for (let i = 0; i < n; i++) html += monthHtml(new Date(view.getFullYear(), view.getMonth() + i, 1));
      html += `</div><p class="cal-hint">${hint()}</p>`;
      el.innerHTML = html;
      el.classList.add("cal");
      // roving tabindex
      const target = (focusIso && el.querySelector(`[data-iso="${focusIso}"]:not([disabled])`)) || el.querySelector(".is-start,.is-sel") || el.querySelector(".cal-day:not([disabled])");
      if (target) target.tabIndex = 0;
    }

    function hint() {
      if (o.mode === "single") return value ? `Selected: ${D.long(value)}` : "Choose a date.";
      if (!start) return "Choose your arrival date.";
      if (!end) return `Arrival ${D.fmt(start)}. Now choose your departure date (up to ${o.maxRange} nights).`;
      const n = D.nights(start, end);
      return `${n} night${n > 1 ? "s" : ""}: ${D.fmt(start)} to ${D.fmt(end)}.`;
    }

    function pick(iso) {
      if (o.mode === "single") { value = iso; o.onChange({ value }); }
      else if (!start || end || iso <= start) { start = iso; end = null; o.onChange({ start, end }); }
      else { end = iso; hover = null; o.onChange({ start, end }); }
      focusIso = iso; render();
      const b = el.querySelector(`[data-iso="${iso}"]`); b && b.focus();
    }

    el.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-nav]");
      if (nav) { view = new Date(view.getFullYear(), view.getMonth() + Number(nav.dataset.nav), 1); render(); return; }
      const b = e.target.closest(".cal-day");
      if (b && !b.disabled) pick(b.dataset.iso);
    });
    el.addEventListener("mouseover", (e) => {
      if (o.mode !== "range" || !start || end) return;
      const b = e.target.closest(".cal-day"); if (!b || b.disabled) return;
      if (hover !== b.dataset.iso) {
        hover = b.dataset.iso;
        el.querySelectorAll(".cal-day").forEach((x) => {
          const iso = x.dataset.iso;
          x.classList.toggle("is-in", iso > start && iso < hover);
          x.classList.toggle("is-hover-end", iso === hover && hover > start);
          if (iso === start) x.classList.toggle("is-solo", !(hover > start));
        });
      }
    });
    el.addEventListener("keydown", (e) => {
      const b = e.target.closest(".cal-day"); if (!b) return;
      const map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      let d = D.parse(b.dataset.iso);
      if (map[e.key] != null) d = D.add(d, map[e.key]);
      else if (e.key === "PageUp") d = new Date(d.getFullYear(), d.getMonth() - 1, d.getDate());
      else if (e.key === "PageDown") d = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate());
      else if (e.key === "Home") d = D.add(d, -((d.getDay() + 6) % 7));
      else if (e.key === "End") d = D.add(d, 6 - ((d.getDay() + 6) % 7));
      else return;
      e.preventDefault();
      if (d < o.min) d = new Date(o.min); if (d > o.max) d = new Date(o.max);
      focusIso = D.iso(d);
      const shownEnd = new Date(view.getFullYear(), view.getMonth() + months(), 0);
      if (d < view || d > shownEnd) view = new Date(d.getFullYear(), d.getMonth(), 1);
      render();
      const t = el.querySelector(`[data-iso="${focusIso}"]`); if (t) { t.tabIndex = 0; t.focus(); }
    });
    let mq = window.matchMedia("(min-width: 760px)");
    const onMq = () => render();
    mq.addEventListener ? mq.addEventListener("change", onMq) : mq.addListener(onMq);

    render();
    return { render, get: () => ({ start, end, value }) };
  }

  window.PBR.Calendar = Calendar;
})();
