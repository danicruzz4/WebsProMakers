/* ==========================================================================
   PELANGI PREMIUM DEMO · PANEL DE GESTIÓN (almacenamiento de demostración)
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const { esc, $, $$, D, store, integrations, toast, copy, CFG } = window.PBR;
  const DATA = window.PBR_DATA;
  const TYPES = { stay: "Stay", dining: "Table", spa: "Spa", event: "Event" };
  const STATUS = { new: "New", reviewed: "Reviewed", contacted: "Contacted", closed: "Closed" };
  const filt = { type: "all", status: "all", q: "" };
  let openId = null; let fresh = new Set();

  const hoursAgo = (iso) => (Date.now() - new Date(iso).getTime()) / 36e5;
  const isDue = (r) => r.status === "new" && hoursAgo(r.createdAt) >= (CFG.followUpHours || 24);
  const ago = (iso) => { const m = Math.round((Date.now() - new Date(iso)) / 6e4); if (m < 1) return "Just now"; if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h} h ago`; const d = Math.round(h / 24); return `${d} day${d > 1 ? "s" : ""} ago`; };
  const when = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const get = (r, k) => (r.summary.find(([x]) => x === k) || [])[1] || "";
  function keyDetail(r) {
    if (r.type === "stay") return `${get(r, "Arrival")} to ${get(r, "Departure")}, ${get(r, "Room category")}`;
    if (r.type === "dining") return `${get(r, "Restaurant")}, ${get(r, "Date")} at ${get(r, "Time")}, ${get(r, "Guests")} guests`;
    if (r.type === "spa") return `${get(r, "Treatment")}, ${get(r, "Date")}, ${get(r, "Time")}`;
    return `${get(r, "Event type")}, ${get(r, "Attendees")} guests, ${get(r, "Preferred date")}`;
  }

  /* ---------- resumen ---------- */
  function paintKpis(all) {
    const by = (t) => all.filter((r) => r.type === t).length;
    $("[data-kpis]").innerHTML = [
      ["New", all.filter((r) => r.status === "new").length, "new"],
      ["Follow-up due", all.filter(isDue).length, "due"],
      ["Stays", by("stay"), "t:stay"], ["Tables", by("dining"), "t:dining"], ["Spa", by("spa"), "t:spa"], ["Events", by("event"), "t:event"]
    ].map(([l, n, f]) => `<button type="button" class="kpi ${f === "due" && n ? "is-alert" : ""}" data-kpi="${f}"><span class="kpi-n">${n}</span><span class="kpi-l">${l}</span></button>`).join("");
    document.title = `${all.filter((r) => r.status === "new").length ? `(${all.filter((r) => r.status === "new").length}) ` : ""}Requests · Team panel (demo)`;
  }

  function paintIntegr() {
    const st = integrations.status();
    const rows = [
      ["Request storage", "Demo: this browser only", "demo", "Production: Google Sheets via webhook, or the resort's booking tools."],
      ["New-request alerts", "Working in this panel", "ok", "Live toasts and optional desktop notifications while the panel is open."],
      ["Confirmation email to guest", st.email ? "Connected (EmailJS)" : "Not connected", st.email ? "ok" : "off", "Set EmailJS keys in config.js."],
      ["Alert email to the team", st.email ? "Connected (EmailJS)" : "Not connected", st.email ? "ok" : "off", "Same EmailJS account, second template."],
      ["Google Sheets, Make or Zapier", st.webhook ? "Connected" : "Not connected", st.webhook ? "ok" : "off", "Set webhookUrl in config.js."],
      ["WhatsApp replies", "Working", "ok", st.whatsapp ? "Guest messages go to the resort number." : "Replies open WhatsApp with the message ready. Resort number not set."]
    ];
    $("[data-integr]").innerHTML = rows.map(([t, s, c, n]) => `<li class="st-${c}"><div><strong>${t}</strong><span>${n}</span></div><em>${s}</em></li>`).join("");
  }

  /* ---------- lista ---------- */
  function filtered(all) {
    const q = filt.q.trim().toLowerCase();
    return all.filter((r) => (filt.type === "all" || r.type === filt.type)
      && (filt.status === "all" || (filt.status === "due" ? isDue(r) : r.status === filt.status))
      && (!q || [r.id, r.customer.name, r.customer.email, r.customer.phone].join(" ").toLowerCase().includes(q)));
  }

  function paintTypes(all) {
    const tabs = [["all", "All", all.length], ...Object.entries(TYPES).map(([k, v]) => [k, v === "Table" ? "Tables" : v === "Stay" ? "Stays" : v === "Event" ? "Events" : v, all.filter((r) => r.type === k).length])];
    $("[data-types]").innerHTML = tabs.map(([k, l, n]) => `<button type="button" role="tab" aria-selected="${filt.type === k}" data-type="${k}">${l} <span>${n}</span></button>`).join("");
  }

  function paintList() {
    const all = store.all(); paintKpis(all); paintTypes(all);
    const list = filtered(all);
    const el = $("[data-list]");
    if (!all.length) {
      el.innerHTML = `<div class="adm-empty"><h3>No requests yet</h3><p>Send a stay, table, spa or event request from the website and it appears here straight away. You can also add sample requests to explore the panel.</p><p><a class="btn btn-solid btn-sm" href="index.html#request-stay" target="_blank" rel="noopener">Send a test request</a> <button type="button" class="btn btn-line btn-sm" data-seed>Add sample requests</button></p></div>`;
      return;
    }
    if (!list.length) { el.innerHTML = `<div class="adm-empty"><h3>No requests match these filters</h3><p><button type="button" class="link" data-reset>Clear filters</button></p></div>`; return; }
    el.innerHTML = `<table class="reqs"><thead><tr><th scope="col">Reference</th><th scope="col">Type</th><th scope="col">Guest</th><th scope="col">Details</th><th scope="col">Received</th><th scope="col">Status</th></tr></thead><tbody>
      ${list.map((r) => `<tr class="${fresh.has(r.id) ? "is-fresh" : ""} ${r.status === "new" ? "is-new" : ""}" data-id="${esc(r.id)}">
        <td><button type="button" class="ref" data-open-id="${esc(r.id)}">${esc(r.id)}</button>${r.sample ? '<span class="tag tag-off">Sample</span>' : ""}</td>
        <td><span class="type type-${r.type}">${TYPES[r.type]}</span></td>
        <td><strong>${esc(r.customer.name)}</strong><span class="sub">${esc(r.customer.email)}</span></td>
        <td class="det">${esc(keyDetail(r))}</td>
        <td><span title="${esc(when(r.createdAt))}">${ago(r.createdAt)}</span>${isDue(r) ? '<span class="due">Follow-up due</span>' : ""}</td>
        <td><span class="status status-${r.status}">${STATUS[r.status]}</span></td></tr>`).join("")}
      </tbody></table>`;
  }

  /* ---------- detalle ---------- */
  function replyText(r) {
    const first = r.customer.name.split(" ")[0];
    return `Dear ${first},\n\nThank you for your ${r.title.toLowerCase()} (${r.id}) at Pelangi Beach Resort & Spa, Langkawi.\n\n${r.summary.slice(0, 5).map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n[Confirm availability, rate and next steps here]\n\nKind regards,\nPelangi Beach Resort & Spa`;
  }

  function openDetail(id) {
    const r = store.all().find((x) => x.id === id); if (!r) { toast("That request no longer exists.", "err"); return; }
    openId = id; fresh.delete(id);
    const dr = $("[data-drawer]");
    $("[data-dr-kind]").textContent = `${r.title}${r.sample ? " (sample)" : ""}`;
    $("[data-dr-title]").textContent = r.id;
    const phone = r.customer.phone.replace(/\D/g, "");
    const mail = `mailto:${encodeURIComponent(r.customer.email)}?subject=${encodeURIComponent(`Your request ${r.id} at Pelangi Beach Resort & Spa`)}&body=${encodeURIComponent(replyText(r))}`;
    const wa = `https://wa.me/${phone}?text=${encodeURIComponent(replyText(r))}`;
    const ch = r.channels || {}; const lab = { sent: "Sent", failed: "Failed", "not-configured": "Not connected" };
    $("[data-dr-body]").innerHTML = `
      <p class="dr-meta">Received ${esc(when(r.createdAt))} (${ago(r.createdAt)})${isDue(r) ? ' <span class="due">Follow-up due</span>' : ""}</p>
      <fieldset class="seg" aria-label="Status">${Object.entries(STATUS).map(([k, v]) => `<label><input type="radio" name="st" value="${k}" ${r.status === k ? "checked" : ""}><span>${v}</span></label>`).join("")}</fieldset>
      ${r.status === "new" ? `<button type="button" class="btn btn-solid btn-sm dr-primary" data-set="reviewed">Mark as reviewed</button>` : ""}
      <h3>Request</h3>
      <dl class="sum">${r.summary.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <h3>Guest</h3>
      <dl class="sum">
        <div><dt>Name</dt><dd>${esc(r.customer.name)}</dd></div>
        <div><dt>Email</dt><dd><a href="mailto:${esc(r.customer.email)}">${esc(r.customer.email)}</a></dd></div>
        <div><dt>Phone</dt><dd><a href="tel:${esc(phone)}">${esc(r.customer.phone)}</a></dd></div>
        ${r.customer.country ? `<div><dt>Country</dt><dd>${esc(r.customer.country)}</dd></div>` : ""}
        <div><dt>Prefers</dt><dd>${esc({ email: "Email", whatsapp: "WhatsApp", phone: "Phone call" }[r.customer.contactPref] || "Email")}</dd></div>
      </dl>
      <h3>Reply</h3>
      <div class="dr-actions">
        <a class="btn btn-line btn-sm" href="${mail}" data-contacted>Reply by email</a>
        <a class="btn btn-line btn-sm" href="${wa}" target="_blank" rel="noopener" data-contacted>Reply on WhatsApp</a>
        <button type="button" class="btn btn-line btn-sm" data-copy>Copy summary</button>
        ${r.calendar ? `<button type="button" class="btn btn-line btn-sm" data-ics>Calendar file</button>` : ""}
      </div>
      <p class="note">Replying marks the request as contacted. The email and WhatsApp messages open pre-filled for the team to complete.</p>
      <h3>Internal notes</h3>
      <ul class="notes">${(r.notes || []).map((n) => `<li><span>${esc(n.text)}</span><em>${esc(when(n.at))}</em></li>`).join("") || '<li class="none">No notes yet.</li>'}</ul>
      <div class="fld"><label for="dr-note">Add a note</label><textarea id="dr-note" rows="2" maxlength="400" placeholder="For example: offered Lake Front instead, waiting for reply"></textarea></div>
      <button type="button" class="btn btn-line btn-sm" data-note>Save note</button>
      <h3>Activity</h3>
      <ul class="log">${[{ at: r.createdAt, text: "Request received from the website" }, ...(r.log || [])].map((l) => `<li><em>${esc(when(l.at))}</em><span>${esc(l.text)}</span></li>`).join("")}
        <li><em>Automations</em><span>Guest email: ${lab[ch.email] || "Not connected"}. Webhook: ${lab[ch.webhook] || "Not connected"}.</span></li></ul>
      <button type="button" class="link link-danger" data-del>Delete this request</button>`;
    if (dr.hidden) { dr.hidden = false; requestAnimationFrame(() => dr.classList.add("is-open")); }
    $("[data-dr-title]").focus();
    history.replaceState(null, "", `#${id}`);
    paintList();
  }

  function closeDetail() {
    const dr = $("[data-drawer]"); dr.classList.remove("is-open"); setTimeout(() => (dr.hidden = true), 250);
    const back = openId && $(`[data-open-id="${openId}"]`); openId = null;
    history.replaceState(null, "", location.pathname); back && back.focus();
  }

  function setStatus(id, status, why) {
    const r = store.all().find((x) => x.id === id); if (!r || r.status === status) return;
    store.update(id, { status, log: [...(r.log || []), { at: new Date().toISOString(), text: why || `Status changed to ${STATUS[status].toLowerCase()}` }] });
    openDetail(id); toast(`Marked as ${STATUS[status].toLowerCase()}.`, "ok");
  }

  /* ---------- eventos ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target;
    const row = t.closest("tr[data-id]"); if (row && !t.closest("a")) return openDetail(row.dataset.id);
    const k = t.closest("[data-kpi]");
    if (k) { const v = k.dataset.kpi; if (v.startsWith("t:")) { filt.type = v.slice(2); filt.status = "all"; } else { filt.type = "all"; filt.status = v; } $("[data-status]").value = filt.status; paintList(); return; }
    const ty = t.closest("[data-type]"); if (ty) { filt.type = ty.dataset.type; paintList(); return; }
    if (t.closest("[data-reset]")) { filt.type = "all"; filt.status = "all"; filt.q = ""; $("[data-status]").value = "all"; $("[data-q]").value = ""; paintList(); return; }
    if (t.closest("[data-seed]")) { seed(); t.closest("details") && t.closest("details").removeAttribute("open"); return; }
    if (t.closest("[data-clear]")) { t.closest("details").removeAttribute("open"); if (confirm("Delete all requests stored in this browser? This cannot be undone.")) { store.clear(); paintList(); toast("All demo requests deleted."); } return; }
    if (t.closest("[data-export]")) return exportCsv();
    if (t.closest("[data-alerts]")) return enableAlerts();
    if (t.closest("[data-dr-close]") || t === $("[data-drawer]")) return closeDetail();
    if (!openId) return;
    const set = t.closest("[data-set]"); if (set) return setStatus(openId, set.dataset.set, "Marked as reviewed");
    if (t.closest("[data-contacted]")) { const r = store.all().find((x) => x.id === openId); if (r && (r.status === "new" || r.status === "reviewed")) setTimeout(() => setStatus(openId, "contacted", `Reply opened (${t.closest("a").textContent.toLowerCase()})`), 300); return; }
    if (t.closest("[data-copy]")) { const r = store.all().find((x) => x.id === openId); copy(integrations.textSummary(r)).then((ok) => toast(ok ? "Summary copied." : "Copy failed.", ok ? "ok" : "err")); return; }
    if (t.closest("[data-ics]")) { integrations.downloadIcs(store.all().find((x) => x.id === openId)); return; }
    if (t.closest("[data-note]")) {
      const ta = $("#dr-note"); const text = ta.value.trim(); if (!text) { ta.focus(); toast("Write a note first.", "err"); return; }
      const r = store.all().find((x) => x.id === openId);
      store.update(openId, { notes: [...(r.notes || []), { at: new Date().toISOString(), text }] }); openDetail(openId); toast("Note saved.", "ok"); return;
    }
    if (t.closest("[data-del]")) { if (confirm(`Delete request ${openId}? This cannot be undone.`)) { const id = openId; closeDetail(); store.remove(id); paintList(); toast("Request deleted."); } }
  });
  document.addEventListener("change", (e) => { if (e.target.name === "st" && openId) setStatus(openId, e.target.value); if (e.target.matches("[data-status]")) { filt.status = e.target.value; paintList(); } });
  $("[data-q]").addEventListener("input", (e) => { filt.q = e.target.value; paintList(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && openId) closeDetail(); });

  /* ---------- avisos en directo ---------- */
  let known = new Set(store.all().map((r) => r.id));
  store.listen(() => {
    const all = store.all(); const added = all.filter((r) => !known.has(r.id)); known = new Set(all.map((r) => r.id));
    added.forEach((r) => {
      fresh.add(r.id);
      toast(`New ${r.title.toLowerCase()} from <strong>${esc(r.customer.name)}</strong>. <a href="#${esc(r.id)}" data-open-id="${esc(r.id)}">Open</a>`, "ok", 8000);
      if ("Notification" in window && Notification.permission === "granted") { try { const n = new Notification(`New ${r.title.toLowerCase()}`, { body: `${r.customer.name}: ${keyDetail(r)}`, icon: "assets/img/favicon.svg", tag: r.id }); n.onclick = () => { window.focus(); openDetail(r.id); }; } catch (_) {} }
    });
    paintList(); if (openId) { const still = all.some((r) => r.id === openId); still ? null : closeDetail(); }
  });
  document.addEventListener("click", (e) => { const a = e.target.closest(".toast [data-open-id]"); if (a) { e.preventDefault(); openDetail(a.dataset.openId); } });

  function enableAlerts() {
    if (!("Notification" in window)) return toast("This browser does not support desktop notifications. In-panel alerts still work.");
    if (Notification.permission === "granted") return toast("Desktop alerts are already on.", "ok");
    Notification.requestPermission().then((p) => { toast(p === "granted" ? "Desktop alerts on. Keep this tab open to receive them." : "Desktop alerts were blocked. In-panel alerts still work.", p === "granted" ? "ok" : "err"); paintAlertsBtn(); });
  }
  function paintAlertsBtn() { const b = $("[data-alerts]"); if ("Notification" in window && Notification.permission === "granted") b.textContent = "Alerts on"; }
  paintAlertsBtn();

  /* ---------- exportar ---------- */
  function exportCsv() {
    const all = filtered(store.all()); if (!all.length) return toast("Nothing to export with these filters.", "err");
    const cols = ["Reference", "Type", "Status", "Received", "Name", "Email", "Phone", "Country", "Reply by", "Details", "Notes"];
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = all.map((r) => [r.id, r.title, STATUS[r.status], new Date(r.createdAt).toISOString(), r.customer.name, r.customer.email, r.customer.phone, r.customer.country, r.customer.contactPref, r.summary.map(([k, v]) => `${k}: ${v}`).join(" | "), (r.notes || []).map((n) => n.text).join(" | ")].map(q).join(","));
    const blob = new Blob(["﻿" + [cols.map(q).join(","), ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `pelangi-requests-${D.iso(new Date())}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast(`${all.length} request${all.length > 1 ? "s" : ""} exported.`, "ok");
  }

  /* ---------- datos de ejemplo (marcados como "Sample") ---------- */
  function seed() {
    const t = D.today(); const d = (n) => D.iso(D.add(t, n)); const f = (n) => D.fmt(d(n));
    const at = (h) => new Date(Date.now() - h * 36e5).toISOString();
    const mk = (type, title, h, status, customer, summary, calendar) => ({ id: store.newId(type), type, title, createdAt: at(h), status, sample: true, customer, summary, calendar, notes: [], log: [], channels: { email: "not-configured", webhook: "not-configured" } });
    const list = [
      mk("stay", "Stay request", 0.3, "new", { name: "Sample: Aiko Tanaka", email: "aiko@example.com", phone: "+81 90 1234 5678", country: "Japan", contactPref: "email" },
        [["Arrival", f(21)], ["Departure", f(26)], ["Nights", "5"], ["Guests", "2 adults, 1 child"], ["Rooms", "1"], ["Room category", "Island View Family Room"], ["Bed", "No preference"], ["Arrival time", "15:00–18:00"], ["Occasion", "Family holiday"], ["Also interested in", "Airport transfer"], ["Special requests", "Cot for a 2-year-old"]],
        { allDay: true, start: d(21), end: d(26), title: "Stay at Pelangi Beach Resort & Spa" }),
      mk("dining", "Table request", 2, "new", { name: "Sample: Lars Nilsson", email: "lars@example.com", phone: "+46 70 123 45 67", country: "Sweden", contactPref: "whatsapp" },
        [["Restaurant", "Pelangi Grill"], ["Date", f(2)], ["Time", "19:30"], ["Guests", "4"], ["Occasion", "Anniversary"], ["Seating", "Outdoor"], ["Resort guest", "Yes"], ["Dietary notes", "One guest is vegetarian"]],
        { allDay: false, start: `${d(2)}T19:30`, end: `${d(2)}T21:30`, title: "Table at Pelangi Grill" }),
      mk("spa", "Spa request", 30, "new", { name: "Sample: Nur Aisyah", email: "aisyah@example.com", phone: "+60 12 345 6789", country: "Malaysia", contactPref: "whatsapp" },
        [["Treatment", "Heritage Experience"], ["Guests", "2 (couple's room)"], ["Date", f(4)], ["Time", "Afternoon"], ["Therapist", "Female therapist"], ["Resort guest", "No"], ["Notes", "None"]],
        { allDay: true, start: d(4), end: d(5), title: "Spa: Heritage Experience" }),
      mk("event", "Event enquiry", 50, "reviewed", { name: "Sample: Daniel Ong", email: "events@example.com", phone: "+65 9123 4567", country: "Singapore", contactPref: "email" },
        [["Event type", "Corporate retreat"], ["Event name", "Regional sales kick-off"], ["Preferred date", f(70)], ["Duration", "2 days"], ["Flexible dates", "Yes"], ["Attendees", "85"], ["Set-up", "Classroom"], ["Venue", "Bougainvillea Hall"], ["Services", "Premium package, AV, Team activities, Guest rooms (45 rooms × 3 nights)"], ["Budget", "50,000–100,000"], ["Company", "Example Pte Ltd"], ["Notes", "Beach dinner on night two"]],
        { allDay: true, start: d(70), end: d(72), title: "Corporate retreat at Pelangi" }),
      mk("stay", "Stay request", 6, "contacted", { name: "Sample: Emma Clarke", email: "emma@example.com", phone: "+44 7700 900123", country: "United Kingdom", contactPref: "email" },
        [["Arrival", f(40)], ["Departure", f(47)], ["Nights", "7"], ["Guests", "2 adults"], ["Rooms", "1"], ["Room category", "Pelangi Suite"], ["Bed", "King"], ["Arrival time", "18:00–22:00"], ["Occasion", "Honeymoon"], ["Also interested in", "Spa, Stay offers"], ["Special requests", "None"]],
        { allDay: true, start: d(40), end: d(47), title: "Stay at Pelangi Beach Resort & Spa" })
    ];
    list[4].log = [{ at: at(4), text: "Status changed to reviewed" }, { at: at(3), text: "Reply opened (reply by email)" }];
    list[4].notes = [{ at: at(3), text: "Sent suite options with airport transfer." }];
    store.save([...list, ...store.all()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    known = new Set(store.all().map((r) => r.id));
    store.notify({ kind: "update" }); paintList(); toast("Five sample requests added. They are marked as samples.", "ok");
  }

  if (!store.available()) toast("This browser blocks local storage, so the demo panel cannot read requests. Use a normal (not private) window.", "err", 9000);
  paintIntegr(); paintList();
  const h = location.hash.slice(1); if (h) setTimeout(() => openDetail(decodeURIComponent(h)), 50);
  window.addEventListener("hashchange", () => { const id = location.hash.slice(1); if (id && id !== openId) openDetail(id); });
  setInterval(paintList, 60000); // refresca "hace X min" y seguimientos
});
