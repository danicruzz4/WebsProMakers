/* ==========================================================================
   PELANGI PREMIUM DEMO · NÚCLEO
   Utilidades, almacenamiento de demostración, integraciones y avisos.
   ========================================================================== */
(function () {
  const PBR = (window.PBR = window.PBR || {});
  const CFG = window.PBR_CONFIG || {};

  /* ---------- utilidades ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, "0");

  function photo(key, w = 1200) {
    const v = (window.PBR_PHOTOS || {})[key] || key || "";
    if (v.startsWith("u:")) {
      // "u:ID|x,y,zoom" = recorte con punto focal (permite variar encuadres de una misma foto)
      const [id, fp] = v.slice(2).split("|");
      const crop = fp ? (([x, y, z]) => `&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}&h=${Math.round(w * 0.75)}`)(fp.split(",")) : "";
      return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72${crop}`;
    }
    return v;
  }
  function img(key, alt = "", w = 1200, extra = "") {
    if (!photo(key).startsWith("http")) return `<img src="${photo(key)}" alt="${esc(alt)}" loading="lazy" decoding="async" ${extra}>`;
    return `<img src="${photo(key, w)}" srcset="${photo(key, Math.round(w / 2))} ${Math.round(w / 2)}w, ${photo(key, w)} ${w}w" sizes="(max-width: 700px) 100vw, ${Math.round(w / 2)}px" alt="${esc(alt)}" loading="lazy" decoding="async" ${extra}>`;
  }

  // foto que no carga → fondo de color (sin atributos onerror, compatible con CSP estricta)
  document.addEventListener("error", (e) => { const t = e.target; if (t && t.tagName === "IMG" && t.parentNode) { t.parentNode.classList.add("ph-fail"); t.remove(); } }, true);

  /* ---------- fechas (sin zonas horarias: YYYY-MM-DD local) ---------- */
  const D = {
    iso(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; },
    parse(s) { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); },
    today() { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); },
    add(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
    nights(a, b) { return Math.round((D.parse(b) - D.parse(a)) / 864e5); },
    fmt(s, opts = { weekday: "short", day: "numeric", month: "short", year: "numeric" }) {
      const d = typeof s === "string" ? D.parse(s) : s;
      return d ? d.toLocaleDateString("en-GB", opts) : "";
    },
    long(s) { return D.fmt(s, { weekday: "long", day: "numeric", month: "long", year: "numeric" }); },
    time(h, m = 0) { return `${pad(h % 24)}:${pad(m)}`; }
  };

  /* ---------- almacenamiento de demostración ---------- */
  const KEY = "pbr-demo-requests-v1";
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("pbr-demo") : null;
  const TYPE_CODE = { stay: "S", dining: "D", spa: "W", event: "E" };

  const store = {
    available() { try { localStorage.setItem("__t", "1"); localStorage.removeItem("__t"); return true; } catch (e) { return false; } },
    all() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } },
    save(list) { localStorage.setItem(KEY, JSON.stringify(list)); },
    newId(type) {
      const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let s = ""; for (let i = 0; i < 5; i++) s += abc[Math.floor(Math.random() * abc.length)];
      return `PBR-${TYPE_CODE[type] || "X"}-${s}`;
    },
    add(req) {
      const list = store.all(); list.unshift(req); store.save(list);
      store.notify({ kind: "new", id: req.id });
      return req;
    },
    update(id, patch) {
      const list = store.all(); const i = list.findIndex((r) => r.id === id);
      if (i < 0) return null;
      list[i] = { ...list[i], ...patch, updatedAt: new Date().toISOString() };
      store.save(list); store.notify({ kind: "update", id }); return list[i];
    },
    remove(id) { store.save(store.all().filter((r) => r.id !== id)); store.notify({ kind: "update", id }); },
    clear() { localStorage.removeItem(KEY); store.notify({ kind: "update" }); },
    notify(msg) { try { channel && channel.postMessage(msg); } catch (e) {} },
    listen(fn) {
      if (channel) channel.onmessage = (e) => fn(e.data);
      window.addEventListener("storage", (e) => { if (e.key === KEY) fn({ kind: "storage" }); });
    }
  };

  /* ---------- integraciones ---------- */
  const integrations = {
    status() {
      const ej = CFG.emailjs || {};
      return {
        email: !!(ej.publicKey && ej.serviceId && ej.templateGuest && ej.templateTeam),
        webhook: !!CFG.webhookUrl,
        whatsapp: !!CFG.whatsappNumber
      };
    },
    textSummary(req) {
      const lines = [`${req.title} · ${req.id}`, ""];
      req.summary.forEach(([k, v]) => lines.push(`${k}: ${v}`));
      lines.push("", `Name: ${req.customer.name}`, `Email: ${req.customer.email}`, `Phone: ${req.customer.phone}`);
      return lines.join("\n");
    },
    whatsappUrl(req) {
      const text = `Hello Pelangi team, I sent a ${req.title.toLowerCase()} (${req.id}).\n\n${integrations.textSummary(req)}`;
      const n = (CFG.whatsappNumber || "").replace(/\D/g, "");
      return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
    },
    async sendEmails(req) {
      if (!integrations.status().email) return "not-configured";
      const ej = CFG.emailjs;
      const params = {
        request_id: req.id, request_type: req.title, guest_name: req.customer.name,
        guest_email: req.customer.email, guest_phone: req.customer.phone,
        summary: integrations.textSummary(req), to_email: req.customer.email
      };
      const send = (template_id) => fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: ej.serviceId, template_id, user_id: ej.publicKey, template_params: params })
      }).then((r) => { if (!r.ok) throw new Error(r.status); });
      try { await Promise.all([send(ej.templateGuest), send(ej.templateTeam)]); return "sent"; }
      catch (e) { return "failed"; }
    },
    async sendWebhook(req) {
      if (!CFG.webhookUrl) return "not-configured";
      try {
        // text/plain evita la petición previa CORS (compatible con Google Apps Script)
        await fetch(CFG.webhookUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(req) });
        return "sent";
      } catch (e) { return "failed"; }
    },
    ics(req) {
      if (!req.calendar) return null;
      const { start, end, allDay, title } = req.calendar;
      const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
      const f = (s) => s.replace(/[-:]/g, "");
      const lines = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WebsProMakers//Pelangi demo//EN", "BEGIN:VEVENT",
        `UID:${req.id}@pelangi-demo`, `DTSTAMP:${stamp}`,
        allDay ? `DTSTART;VALUE=DATE:${f(start)}` : `DTSTART:${f(start)}00`,
        allDay ? `DTEND;VALUE=DATE:${f(end)}` : `DTEND:${f(end)}00`,
        `SUMMARY:${title} (request ${req.id} – not confirmed)`,
        `LOCATION:${window.PBR_DATA.resort.address.replace(/,/g, "\\,")}`,
        `DESCRIPTION:${integrations.textSummary(req).replace(/\n/g, "\\n").replace(/,/g, "\\,")}`,
        "END:VEVENT", "END:VCALENDAR"
      ];
      return lines.join("\r\n");
    },
    downloadIcs(req) {
      const data = integrations.ics(req); if (!data) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "text/calendar" }));
      a.download = `${req.id}.ics`; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
  };

  /* ---------- avisos (toasts) ---------- */
  function toast(msg, kind = "info", ms = 4200) {
    let wrap = $(".toasts");
    if (!wrap) { wrap = document.createElement("div"); wrap.className = "toasts"; wrap.setAttribute("role", "status"); wrap.setAttribute("aria-live", "polite"); document.body.appendChild(wrap); }
    const t = document.createElement("div");
    t.className = `toast toast-${kind}`; t.innerHTML = msg; wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add("in"));
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, ms);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) {}
      ta.remove(); return ok;
    }
  }

  /* ---------- validación ---------- */
  const V = {
    required: (v) => (String(v ?? "").trim() ? "" : "This field is required."),
    name: (v) => (String(v || "").trim().length >= 2 ? "" : "Enter your full name."),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim()) ? "" : "Enter a valid email, for example name@domain.com."),
    phone: (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 7 && d.length <= 15 && /^\+?[\d\s()-]+$/.test(String(v).trim()) ? "" : "Enter a phone number with country code, for example +60 12 345 6789."; }
  };

  Object.assign(PBR, { esc, $, $$, pad, photo, img, D, store, integrations, toast, copy, V, CFG });
})();
