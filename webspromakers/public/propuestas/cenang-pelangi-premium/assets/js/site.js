/* ==========================================================================
   PELANGI PREMIUM DEMO · PÁGINA PRINCIPAL
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const { esc, $, $$, img, photo, D, toast } = window.PBR;
  const DATA = window.PBR_DATA;
  const flows = window.PBR.flows;

  requestAnimationFrame(() => document.documentElement.classList.add("is-loaded"));
  $$("[data-zoom]").forEach((b) => b.addEventListener("click", () => window.PBR.photos.open([{ pic: b.dataset.zoom, cap: b.dataset.cap }], 0)));

  /* cabecera y menú móvil */
  const hd = $("[data-hd]"); const burger = $(".burger"); const nav = $("#nav");
  const onScroll = () => hd.classList.toggle("is-stuck", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  burger.addEventListener("click", () => {
    const open = burger.getAttribute("aria-expanded") !== "true";
    burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.documentElement.style.setProperty("--nav-top", `${Math.max(0, hd.getBoundingClientRect().bottom)}px`);
    document.documentElement.classList.toggle("nav-open", open);
  });
  nav.addEventListener("click", (e) => { if (e.target.closest("a,button")) { burger.setAttribute("aria-expanded", "false"); document.documentElement.classList.remove("nav-open"); } });

  /* abrir asistentes */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]"); if (!b) return;
    e.preventDefault();
    let preset = {}; try { preset = JSON.parse(b.dataset.preset || "{}"); } catch (_) {}
    flows.open(b.dataset.open, preset);
  });
  const routes = { "#request-stay": "stay", "#request-dining": "dining", "#request-spa": "spa", "#request-event": "event" };
  const route = () => { const t = routes[location.hash]; if (t && !flows.isOpen()) flows.open(t); };
  window.addEventListener("hashchange", route); route();

  /* barra de reserva del hero */
  const bb = { start: null, end: null, adults: 2, children: 0, rooms: 1 };
  const LIM = { adults: [1, 12], children: [0, 8], rooms: [1, 6] };
  const bar = $("[data-bookbar]");
  let cal = null;
  function closePops(except) { $$("[data-popbox]", bar).forEach((p) => { if (p.dataset.popbox !== except) { p.hidden = true; $(`[data-pop="${p.dataset.popbox}"]`, bar).setAttribute("aria-expanded", "false"); } }); }
  function paintBar() {
    $("[data-bb-dates]", bar).textContent = bb.start && bb.end ? `${D.fmt(bb.start, { day: "numeric", month: "short" })} to ${D.fmt(bb.end, { day: "numeric", month: "short" })}, ${D.nights(bb.start, bb.end)} night${D.nights(bb.start, bb.end) > 1 ? "s" : ""}` : bb.start ? `${D.fmt(bb.start, { day: "numeric", month: "short" })}, choose departure` : "Add dates";
    $("[data-bb-guests]", bar).textContent = `${bb.adults} adult${bb.adults > 1 ? "s" : ""}${bb.children ? `, ${bb.children} child${bb.children > 1 ? "ren" : ""}` : ""}${bb.rooms > 1 ? `, ${bb.rooms} rooms` : ""}`;
    Object.keys(LIM).forEach((k) => { $(`[data-bb-out="${k}"]`, bar).textContent = bb[k]; const [mn, mx] = LIM[k]; $$(`[data-bb-step="${k}"]`, bar).forEach((x) => { x.disabled = (x.dataset.d === "-1" && bb[k] <= mn) || (x.dataset.d === "1" && bb[k] >= mx); }); });
  }
  bar.addEventListener("click", (e) => {
    const t = e.target.closest("[data-pop]");
    if (t) {
      const box = $(`[data-popbox="${t.dataset.pop}"]`, bar); const open = box.hidden;
      closePops(t.dataset.pop); box.hidden = !open; t.setAttribute("aria-expanded", open);
      if (open && t.dataset.pop === "dates") { cal = window.PBR.Calendar($("[data-bb-cal]", bar), { mode: "range", start: bb.start, end: bb.end, onChange: ({ start, end }) => { bb.start = start; bb.end = end; paintBar(); if (end) setTimeout(() => { closePops(); $('[data-pop="guests"]', bar).focus(); }, 250); } }); const f = $(".cal-day[tabindex='0']", box); f && f.focus(); }
      if (open && t.dataset.pop === "guests") $("[data-bb-step]:not([disabled])", box).focus();
      return;
    }
    const s = e.target.closest("[data-bb-step]");
    if (s) { const k = s.dataset.bbStep; const [mn, mx] = LIM[k]; bb[k] = Math.max(mn, Math.min(mx, bb[k] + Number(s.dataset.d))); paintBar(); return; }
    if (e.target.closest("[data-pop-done]")) { const box = e.target.closest("[data-popbox]"); closePops(); $(`[data-pop="${box.dataset.popbox}"]`, bar).focus(); return; }
    if (e.target.closest("[data-bb-clear]")) { bb.start = bb.end = null; paintBar(); cal = window.PBR.Calendar($("[data-bb-cal]", bar), { mode: "range", onChange: ({ start, end }) => { bb.start = start; bb.end = end; paintBar(); } }); }
  });
  bar.addEventListener("keydown", (e) => { if (e.key === "Escape") { const open = $("[data-popbox]:not([hidden])", bar); if (open) { closePops(); $(`[data-pop="${open.dataset.popbox}"]`, bar).focus(); } } });
  document.addEventListener("click", (e) => { if (!e.composedPath().includes(bar)) closePops(); });
  bar.addEventListener("submit", (e) => {
    e.preventDefault(); closePops();
    const preset = { adults: bb.adults, children: bb.children, rooms: bb.rooms };
    if (bb.start && bb.end) Object.assign(preset, { start: bb.start, end: bb.end });
    flows.open("stay", preset);
  });
  paintBar();

  /* habitaciones */
  const tabs = $("[data-room-tabs]"); const roomsEl = $("[data-rooms]");
  const groups = [{ id: "all", label: "All" }, ...DATA.roomGroups];
  tabs.innerHTML = groups.map((g, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-group="${g.id}" tabindex="${i === 0 ? 0 : -1}">${esc(g.label)} <span>${g.id === "all" ? DATA.rooms.length : DATA.rooms.filter((r) => r.group === g.id).length}</span></button>`).join("");
  const roomSets = {};
  DATA.rooms.forEach((r) => { roomSets[r.id] = r.gallery.map((pic, i) => ({ pic, cap: `${r.name}, photo ${i + 1} of ${r.gallery.length}` })); });
  function paintRooms(group) {
    const list = DATA.rooms.filter((r) => group === "all" || r.group === group);
    roomsEl.innerHTML = list.map((r) => `
      <article class="room">
        <div class="room-media">${window.PBR.photos.carousel(r.id, roomSets[r.id], r.name)}${r.club ? '<span class="badge">The Club</span>' : ""}</div>
        <div class="room-body">
          <h3>${esc(r.name)}</h3>
          <p class="room-meta"><span>${r.size} m²</span>${r.view ? `<span>${esc(r.view)}</span>` : ""}<span>${esc(r.beds.join(" or "))}</span></p>
          <p>${esc(r.text)}</p>
          <details class="room-more"><summary>Room details</summary>
            <ul>${r.amen.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
            <p>${esc(r.bedNote)}.</p>
            <p>${r.occ ? `Sleeps ${esc(r.occ.rule)}.` : "Occupancy is confirmed by the reservations team."}</p>
          </details>
          <button type="button" class="btn btn-line btn-sm" data-open="stay" data-preset='${JSON.stringify({ room: r.id })}'>Request this room</button>
        </div>
      </article>`).join("");
    window.PBR.photos.bindCarousels(roomsEl, roomSets);
  }
  tabs.addEventListener("click", (e) => {
    const b = e.target.closest("[data-group]"); if (!b) return;
    $$("[data-group]", tabs).forEach((x) => { x.setAttribute("aria-selected", x === b); x.tabIndex = x === b ? 0 : -1; });
    paintRooms(b.dataset.group);
  });
  tabs.addEventListener("keydown", (e) => {
    const all = $$("[data-group]", tabs); const i = all.indexOf(document.activeElement);
    if (i < 0 || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const n = all[(i + (e.key === "ArrowRight" ? 1 : -1) + all.length) % all.length]; n.focus(); n.click();
  });
  paintRooms("all");

  /* galería */
  window.PBR.photos.gallery($("[data-gallery]"), DATA.gallery);

  /* instalaciones */
  $("[data-facilities]").innerHTML = DATA.facilities.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("");

  /* restauración: línea del día + fichas */
  const START = 7, END = 25; const span = END - START;
  const pct = (h) => ((h - START) / span) * 100;
  const now = new Date(); let nowH = now.getHours() + now.getMinutes() / 60; if (nowH < START) nowH += 24;
  const ticks = [7, 10, 13, 16, 19, 22, 25];
  $("[data-timeline]").innerHTML = `
    <div class="tl-axis">${ticks.map((h) => `<span style="left:${pct(h)}%">${D.time(h)}</span>`).join("")}</div>
    ${DATA.outlets.map((o) => {
      const open = o.hours.some(([a, b]) => nowH >= a && nowH < b);
      return `<div class="tl-row"><span class="tl-name">${esc(o.name)}${open ? '<i class="tl-dot"></i>' : ""}</span><span class="tl-track">${o.hours.map(([a, b]) => `<span class="tl-bar ${o.clubOnly ? "is-club" : ""}" style="left:${pct(a)}%;width:${pct(b) - pct(a)}%"></span>`).join("")}</span></div>`;
    }).join("")}
    ${nowH >= START && nowH <= END ? `<span class="tl-now" style="left:calc(var(--tl-label) + (100% - var(--tl-label)) * ${pct(nowH) / 100})"><span>Now</span></span>` : ""}`;
  $("[data-outlets]").innerHTML = DATA.outlets.map((o) => `
    <article class="outlet">
      <div class="outlet-media">${img(o.pic, "", 700)}</div>
      <div class="outlet-body">
        <h3>${esc(o.name)}</h3>
        <p class="outlet-kind">${esc(o.kind)}</p>
        <p>${esc(o.text)}</p>
        <p class="outlet-hours">${esc(o.hoursText)}</p>
        ${o.reservable ? `<button type="button" class="btn btn-line btn-sm" data-open="dining" data-preset='${JSON.stringify({ outlet: o.id })}'>Book a table</button>` : `<p class="outlet-walk">${o.clubOnly ? "For Club guests" : "No booking needed"}</p>`}
      </div>
    </article>`).join("");

  /* spa */
  $("[data-spa-intro]").textContent = DATA.spa.intro;
  $("[data-spa-hours]").textContent = `Open ${DATA.spa.hoursText.toLowerCase()}`;
  $("[data-spa-menu]").innerHTML = DATA.spa.groups.map((g) => `
    <div class="spa-group"><h3>${esc(g.label)}</h3><ul>
      ${g.items.map((t) => `<li><div><strong>${esc(t.name)}</strong><span>${esc(t.text)}</span></div><button type="button" class="btn btn-ghost btn-sm" data-open="spa" data-preset='${JSON.stringify({ treatment: t.id })}' aria-label="Request ${esc(t.name)}">Request</button></li>`).join("")}
    </ul></div>`).join("") + `<p class="spa-note">Durations and rates are confirmed by the spa team.</p>`;

  /* eventos */
  $("[data-venues]").innerHTML = DATA.venues.map((v) => `<tr><th scope="row">${esc(v.name)}</th><td data-label="Size">${esc(v.sqm || "On request")}</td><td data-label="Capacity">${v.max ? `Up to ${v.max}${v.maxNote ? ` (${esc(v.maxNote)})` : ""}` : "On request"}</td><td>${esc(v.text)}</td></tr>`).join("");
  $("[data-pkgs]").innerHTML = DATA.meetingPackages.map((p) => `<div class="pkg"><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p></div>`).join("");

  /* ventajas */
  $("[data-perks]").innerHTML = DATA.perks.map((p) => `<li><strong>${esc(p.title)}</strong><span>${esc(p.text)}</span></li>`).join("");

  /* ubicación y contacto */
  const R = DATA.resort;
  $("[data-address]").innerHTML = esc(R.address).replace(/, /g, "<br>");
  $("[data-contact]").innerHTML = [
    ["Phone", `<a href="tel:${R.phoneHref}">${esc(R.phone)}</a>`],
    ["Email", `<a href="mailto:${R.email}">${esc(R.email)}</a>`],
    ["Check-in", `From ${R.checkIn}`], ["Check-out", `By ${R.checkOut}`]
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  $("[data-nearby]").innerHTML = DATA.nearby.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  // mapa bajo demanda: no carga Google hasta que el usuario lo pide
  $("[data-map-load]").addEventListener("click", (e) => {
    e.currentTarget.parentNode.innerHTML = `<iframe title="Map of ${esc(R.name)}" src="https://www.google.com/maps?q=${encodeURIComponent(R.mapQuery)}&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  });
  $("[data-map]").style.setProperty("--map-bg", `url("${new URL(photo("beach", 1200), location.href).href}")`);
});
