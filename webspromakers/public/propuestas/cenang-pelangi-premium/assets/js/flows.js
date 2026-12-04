/* ==========================================================================
   PELANGI PREMIUM DEMO · MOTORES DE SOLICITUD
   Estancia, mesa, spa y eventos. Un mismo asistente por pasos:
   validación por paso, borrador automático, resumen editable y confirmación.
   ========================================================================== */
(function () {
  const { esc, $, $$, D, store, integrations, toast, copy, V, CFG } = window.PBR;
  const DATA = window.PBR_DATA;

  /* ---------- piezas de formulario ---------- */
  const uid = (() => { let n = 0; return (p) => `${p}-${++n}`; })();

  function field({ k, label, type = "text", value = "", req = false, hint = "", attrs = "", options = null, rows = 3, max = null }) {
    const id = uid("f");
    let input;
    if (type === "select") {
      input = `<select id="${id}" data-k="${k}" ${attrs}>${options.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(value) ? "selected" : ""}>${esc(t)}</option>`; }).join("")}</select>`;
    } else if (type === "textarea") {
      input = `<textarea id="${id}" data-k="${k}" rows="${rows}" ${max ? `maxlength="${max}"` : ""} ${attrs}>${esc(value)}</textarea>${max ? `<span class="fld-count" data-count="${k}">${String(value || "").length}/${max}</span>` : ""}`;
    } else {
      input = `<input id="${id}" type="${type}" data-k="${k}" value="${esc(value)}" ${attrs}>`;
    }
    return `<div class="fld" data-fld="${k}"><label for="${id}">${esc(label)}${req ? ' <span class="req" aria-hidden="true">*</span>' : ' <span class="opt">optional</span>'}</label>${input}${hint ? `<p class="fld-hint">${hint}</p>` : ""}<p class="fld-err" id="${id}-err" aria-live="polite"></p></div>`;
  }

  function stepper(k, label, value, min, max, hint = "") {
    return `<div class="fld stepper-fld" data-fld="${k}"><span class="lbl" id="${k}-lbl">${esc(label)}</span><div class="stepper" role="group" aria-labelledby="${k}-lbl">
      <button type="button" data-step="-1" data-for="${k}" aria-label="Fewer ${esc(label.toLowerCase())}" ${value <= min ? "disabled" : ""}>−</button>
      <output data-out="${k}" aria-live="polite">${value}</output>
      <button type="button" data-step="1" data-for="${k}" data-min="${min}" data-max="${max}" aria-label="More ${esc(label.toLowerCase())}" ${value >= max ? "disabled" : ""}>+</button>
      </div>${hint ? `<p class="fld-hint">${hint}</p>` : ""}<p class="fld-err"></p></div>`;
  }

  function chips(k, label, options, value, { multi = false, req = false } = {}) {
    const vals = multi ? value || [] : [value];
    return `<fieldset class="fld chips-fld" data-fld="${k}"><legend>${esc(label)}${req ? ' <span class="req" aria-hidden="true">*</span>' : ""}</legend><div class="chips">${options.map((o) => {
      const [v, t] = Array.isArray(o) ? o : [o, o];
      return `<label class="chip"><input type="${multi ? "checkbox" : "radio"}" name="${k}" value="${esc(v)}" data-k="${k}" ${multi ? "data-multi" : ""} ${vals.includes(v) ? "checked" : ""}><span>${esc(t)}</span></label>`;
    }).join("")}</div><p class="fld-err"></p></fieldset>`;
  }

  const COUNTRIES = ["Malaysia", "Singapore", "Indonesia", "Thailand", "China", "Hong Kong", "Taiwan", "Japan", "South Korea", "India", "Australia", "New Zealand", "United Kingdom", "Germany", "France", "Netherlands", "Spain", "Italy", "Sweden", "Russia", "United Arab Emirates", "Saudi Arabia", "United States", "Canada", "Other"];

  /* ---------- paso común: datos del cliente ---------- */
  function customerStep(extra = () => "", extraValidate = () => ({})) {
    return {
      id: "details", label: "Your details",
      render: (s) => `
        <div class="grid-2">
          ${field({ k: "name", label: "Full name", value: s.name, req: true, attrs: 'autocomplete="name"' })}
          ${field({ k: "email", label: "Email", type: "email", value: s.email, req: true, attrs: 'autocomplete="email" inputmode="email"' })}
          ${field({ k: "phone", label: "Phone or WhatsApp", type: "tel", value: s.phone, req: true, attrs: 'autocomplete="tel" inputmode="tel" placeholder="+60 12 345 6789"', hint: "With country code." })}
          ${field({ k: "country", label: "Country of residence", type: "select", value: s.country || "", options: [["", "Select a country"], ...COUNTRIES] })}
        </div>
        ${chips("contactPref", "How should the team reply?", [["email", "Email"], ["whatsapp", "WhatsApp"], ["phone", "Phone call"]], s.contactPref || "email")}
        ${extra(s)}
        <div class="hp" aria-hidden="true"><label>Website<input type="text" data-k="website" tabindex="-1" autocomplete="off"></label></div>
        <label class="check consent" data-fld="consent"><input type="checkbox" data-k="consent" ${s.consent ? "checked" : ""}><span>I understand this sends a request, not a confirmed booking, and that my details are used only to reply to it.</span></label>
        <p class="fld-err consent-err"></p>`,
      validate: (s) => {
        const e = {};
        ["name", "email", "phone"].forEach((k) => { const m = V[k](s[k]); if (m) e[k] = m; });
        if (!s.consent) e.consent = "Tick the box to continue.";
        return Object.assign(e, extraValidate(s));
      }
    };
  }

  /* ---------- reglas de ocupación ---------- */
  function roomFit(room, s) {
    if (!room.occ) return { ok: null, text: "Occupancy confirmed by reservations" };
    const rooms = s.rooms || 1;
    const a = Math.ceil((s.adults || 1) / rooms), c = Math.ceil((s.children || 0) / rooms);
    const ok = (a <= 2 && c <= 2) || (a === 3 && c === 0);
    return ok ? { ok: true, text: rooms > 1 ? `Fits your group in ${rooms} rooms` : "Fits your group" } : { ok: false, text: "Too many guests for one room: add a room in step 1" };
  }

  function timeSlots(ranges, dateIso, stepMin = 30, lastBeforeCloseMin = 60) {
    const out = []; const isToday = dateIso === D.iso(D.today());
    const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes() + 60;
    ranges.forEach(([o, c]) => {
      for (let m = o * 60; m <= Math.min(c * 60 - lastBeforeCloseMin, 23 * 60 + 30); m += stepMin) {
        if (isToday && m < nowMin) continue;
        out.push(D.time(Math.floor(m / 60), m % 60));
      }
    });
    return out;
  }

  /* ---------- definición de los cuatro flujos ---------- */
  const FLOWS = {
    stay: {
      title: "Stay request", heading: "Request your stay", cta: "Send stay request",
      init: () => ({ adults: 2, children: 0, rooms: 1, group: "all", bed: "No preference", arrival: "15:00–18:00", occasion: "None", interests: [], contactPref: "email" }),
      steps: [
        { id: "dates", label: "Dates & guests",
          render: (s) => `
            <div class="cal-wrap" data-cal="range"></div><p class="fld-err" data-err="dates"></p>
            <div class="grid-3">
              ${stepper("adults", "Adults", s.adults, 1, 12)}
              ${stepper("children", "Children", s.children, 0, 8, "Under 12 years.")}
              ${stepper("rooms", "Rooms", s.rooms, 1, 6)}
            </div>
            <p class="note">Check-in from ${DATA.resort.checkIn}, check-out by ${DATA.resort.checkOut}. Rates and availability are confirmed by the reservations team.</p>`,
          validate: (s) => (!s.start || !s.end ? { dates: "Choose your arrival and departure dates." } : {}) },
        { id: "room", label: "Room",
          render: (s) => {
            const groups = [["all", "All"], ...DATA.roomGroups.map((g) => [g.id, g.label])];
            const list = DATA.rooms.filter((r) => s.group === "all" || r.group === s.group);
            return `${chips("group", "Show", groups, s.group)}
            <div class="room-pick" role="radiogroup" aria-label="Room category">
              ${list.map((r) => { const f = roomFit(r, s); return `
                <label class="pick-card ${f.ok === false ? "is-warn" : ""}">
                  <input type="radio" name="room" value="${r.id}" data-k="room" ${s.room === r.id ? "checked" : ""}>
                  <span class="pick-media">${window.PBR.img(r.pic, "", 480)}</span>
                  <span class="pick-body"><strong>${esc(r.name)}</strong>
                    <span class="pick-meta">${r.size} m²${r.view ? `, ${esc(r.view)}` : ""}${r.club ? ", The Club access" : ""}</span>
                    <span class="fit fit-${f.ok === true ? "ok" : f.ok === false ? "warn" : "info"}">${esc(f.text)}</span></span>
                </label>`; }).join("")}
              <label class="pick-card pick-plain"><input type="radio" name="room" value="recommend" data-k="room" ${s.room === "recommend" ? "checked" : ""}><span class="pick-body"><strong>Not sure yet</strong><span class="pick-meta">The reservations team suggests the best category for your group.</span></span></label>
            </div><p class="fld-err" data-err="room"></p>`;
          },
          validate: (s) => {
            if (!s.room) return { room: "Choose a room category, or “Not sure yet”." };
            const r = DATA.rooms.find((x) => x.id === s.room);
            if (r && roomFit(r, s).ok === false) return { room: `${r.name} sleeps up to 2 adults + 2 children, or 3 adults. Go back to step 1 to add a room, or choose “Not sure yet”.` };
            return {};
          } },
        { id: "prefs", label: "Preferences",
          render: (s) => {
            const room = DATA.rooms.find((r) => r.id === s.room);
            const beds = room ? ["No preference", ...room.beds] : ["No preference", "King", "Twin"];
            const interests = [["transfer", "Airport transfer"], ["spa", "Spa treatment"], ["dining", "Dinner reservation"], ["offers", "Current stay offers"]];
            if (!room || !room.club) interests.splice(1, 0, ["club", "Club Privilege upgrade"]);
            return `${chips("bed", "Bed type", beds, s.bed)}
              ${room ? `<p class="note">${esc(room.bedNote)}.</p>` : ""}
              <div class="grid-2">
                ${field({ k: "arrival", label: "Estimated arrival", type: "select", value: s.arrival, options: ["Before 15:00 (early check-in request)", "15:00–18:00", "18:00–22:00", "After 22:00", "Not sure yet"] })}
                ${field({ k: "occasion", label: "Special occasion", type: "select", value: s.occasion, options: ["None", "Birthday", "Honeymoon", "Anniversary", "Family holiday", "Other"] })}
              </div>
              ${chips("interests", "I'd also like information about", interests, s.interests, { multi: true })}
              ${field({ k: "requests", label: "Special requests", type: "textarea", value: s.requests, max: 500, hint: "Connecting rooms, cot, accessibility needs, dietary needs." })}`;
          } },
        customerStep()
      ],
      summary: (s) => {
        const room = DATA.rooms.find((r) => r.id === s.room);
        const n = D.nights(s.start, s.end);
        const L = { transfer: "Airport transfer", club: "Club Privilege", spa: "Spa", dining: "Dining", offers: "Stay offers" };
        return [
          ["Arrival", D.fmt(s.start)], ["Departure", D.fmt(s.end)], ["Nights", String(n)],
          ["Guests", `${s.adults} adult${s.adults > 1 ? "s" : ""}${s.children ? `, ${s.children} child${s.children > 1 ? "ren" : ""}` : ""}`],
          ["Rooms", String(s.rooms)], ["Room category", room ? room.name : "Recommendation requested"],
          ["Bed", s.bed], ["Arrival time", s.arrival], ["Occasion", s.occasion],
          ["Also interested in", (s.interests || []).map((i) => L[i]).join(", ") || "None"],
          ["Special requests", s.requests || "None"]
        ];
      },
      calendar: (s) => ({ allDay: true, start: s.start, end: s.end, title: "Stay at Pelangi Beach Resort & Spa" }),
      editMap: { Arrival: 0, Guests: 0, "Room category": 1, Bed: 2 }
    },

    dining: {
      title: "Table request", heading: "Request a table", cta: "Send table request",
      init: () => ({ party: 2, occasion: "None", seating: "No preference", inHouse: "no", contactPref: "whatsapp" }),
      steps: [
        { id: "outlet", label: "Restaurant",
          render: (s) => `<div class="room-pick" role="radiogroup" aria-label="Restaurant or bar">
            ${DATA.outlets.filter((o) => o.reservable).map((o) => `
              <label class="pick-card"><input type="radio" name="outlet" value="${o.id}" data-k="outlet" ${s.outlet === o.id ? "checked" : ""}>
              <span class="pick-media">${window.PBR.img(o.pic, "", 480)}</span>
              <span class="pick-body"><strong>${esc(o.name)}</strong><span class="pick-meta">${esc(o.kind)}</span><span class="fit fit-info">${esc(o.hoursText)}</span></span></label>`).join("")}
            </div><p class="fld-err" data-err="outlet"></p>
            <p class="note">Horizon Café and Cascade Pool Bar work on a walk-in basis. The Club is reserved for Club guests.</p>`,
          validate: (s) => (!s.outlet ? { outlet: "Choose where you'd like to eat or drink." } : {}) },
        { id: "when", label: "Date & time",
          render: (s) => {
            const o = DATA.outlets.find((x) => x.id === s.outlet);
            const slots = s.date ? timeSlots(o.hours, s.date) : [];
            return `<div class="split">
              <div><div class="cal-wrap" data-cal="single" data-key="date"></div><p class="fld-err" data-err="date"></p></div>
              <div>
                ${stepper("party", "Guests", s.party, 1, 20, s.party > 10 ? "Groups over 10: the team may suggest a private dining set-up." : "")}
                <fieldset class="fld" data-fld="time"><legend>Time <span class="req" aria-hidden="true">*</span></legend>
                ${!s.date ? `<p class="empty">Choose a date to see times at ${esc(o.name)}.</p>` : slots.length ? `<div class="slots">${slots.map((t) => `<label class="slot"><input type="radio" name="time" value="${t}" data-k="time" ${s.time === t ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>` : `<p class="empty">No more times today. Choose another date.</p>`}
                <p class="fld-err" data-err="time"></p></fieldset>
                <p class="note">${esc(o.name)}: ${esc(o.hoursText)}.</p>
              </div></div>`;
          },
          validate: (s) => { const e = {}; if (!s.date) e.date = "Choose a date."; if (!s.time) e.time = "Choose a time."; return e; } },
        customerStep((s) => `
          <div class="grid-2">
            ${field({ k: "occasion", label: "Occasion", type: "select", value: s.occasion, options: ["None", "Birthday", "Anniversary", "Honeymoon", "Business dinner", "Other"] })}
            ${field({ k: "seating", label: "Seating", type: "select", value: s.seating, options: ["No preference", "Indoor", "Outdoor"] })}
          </div>
          ${chips("inHouse", "Staying at the resort?", [["no", "No"], ["yes", "Yes"]], s.inHouse)}
          ${field({ k: "diet", label: "Allergies or dietary needs", type: "textarea", value: s.diet, max: 300, rows: 2 })}`)
      ],
      summary: (s) => {
        const o = DATA.outlets.find((x) => x.id === s.outlet);
        return [["Restaurant", o.name], ["Date", D.fmt(s.date)], ["Time", s.time], ["Guests", String(s.party)], ["Occasion", s.occasion], ["Seating", s.seating], ["Resort guest", s.inHouse === "yes" ? "Yes" : "No"], ["Dietary notes", s.diet || "None"]];
      },
      calendar: (s) => { const [h, m] = s.time.split(":").map(Number); const end = D.time(h + 2, m); return { allDay: false, start: `${s.date}T${s.time}`, end: `${h + 2 >= 24 ? D.iso(D.add(D.parse(s.date), 1)) : s.date}T${end}`, title: `Table at ${DATA.outlets.find((x) => x.id === s.outlet).name}` }; },
      editMap: { Restaurant: 0, Date: 1 }
    },

    spa: {
      title: "Spa request", heading: "Request a spa treatment", cta: "Send spa request",
      init: () => ({ guests: "1", therapist: "No preference", flex: "exact", inHouse: "no", contactPref: "email" }),
      steps: [
        { id: "treatment", label: "Treatment",
          render: (s) => `${DATA.spa.groups.map((g) => `<fieldset class="menu-group"><legend>${esc(g.label)}</legend>
              ${g.items.map((t) => `<label class="menu-pick"><input type="radio" name="treatment" value="${t.id}" data-k="treatment" ${s.treatment === t.id ? "checked" : ""}><span><strong>${esc(t.name)}</strong><span>${esc(t.text)}</span></span></label>`).join("")}</fieldset>`).join("")}
            <p class="fld-err" data-err="treatment"></p>
            ${chips("guests", "Guests", [["1", "Just me"], ["2", "Two, in the couple's room"]], s.guests)}
            <p class="note">Durations and rates are confirmed by the spa team with your booking.</p>`,
          validate: (s) => (!s.treatment ? { treatment: "Choose a treatment." } : {}) },
        { id: "when", label: "Date & time",
          render: (s) => {
            const slots = s.date ? timeSlots([DATA.spa.hours], s.date, 30, 120) : [];
            return `<div class="split"><div><div class="cal-wrap" data-cal="single" data-key="date"></div><p class="fld-err" data-err="date"></p></div><div>
              ${chips("flex", "Timing", [["exact", "A specific time"], ["morning", "Morning"], ["afternoon", "Afternoon"], ["evening", "Evening"]], s.flex)}
              ${s.flex === "exact" ? `<fieldset class="fld" data-fld="time"><legend>Preferred time <span class="req" aria-hidden="true">*</span></legend>${!s.date ? `<p class="empty">Choose a date to see times.</p>` : slots.length ? `<div class="slots">${slots.map((t) => `<label class="slot"><input type="radio" name="time" value="${t}" data-k="time" ${s.time === t ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>` : `<p class="empty">No more times today. Choose another date.</p>`}<p class="fld-err" data-err="time"></p></fieldset>` : ""}
              ${field({ k: "therapist", label: "Therapist", type: "select", value: s.therapist, options: ["No preference", "Female therapist", "Male therapist"] })}
              <p class="note">Pelangi Spa is open ${esc(DATA.spa.hoursText.toLowerCase())}.</p></div></div>`;
          },
          validate: (s) => { const e = {}; if (!s.date) e.date = "Choose a date."; if (s.flex === "exact" && !s.time) e.time = "Choose a time, or pick morning, afternoon or evening."; return e; } },
        customerStep((s) => `${chips("inHouse", "Staying at the resort?", [["no", "No"], ["yes", "Yes"]], s.inHouse)}
          ${field({ k: "notes", label: "Notes for the therapist", type: "textarea", value: s.notes, max: 300, rows: 2, hint: "Pressure preference, injuries, pregnancy or allergies." })}`)
      ],
      summary: (s) => {
        const t = DATA.spa.groups.flatMap((g) => g.items).find((x) => x.id === s.treatment);
        const when = s.flex === "exact" ? s.time : { morning: "Morning", afternoon: "Afternoon", evening: "Evening" }[s.flex];
        return [["Treatment", t.name], ["Guests", s.guests === "2" ? "2 (couple's room)" : "1"], ["Date", D.fmt(s.date)], ["Time", when], ["Therapist", s.therapist], ["Resort guest", s.inHouse === "yes" ? "Yes" : "No"], ["Notes", s.notes || "None"]];
      },
      calendar: (s) => {
        const t = DATA.spa.groups.flatMap((g) => g.items).find((x) => x.id === s.treatment).name;
        if (s.flex !== "exact") return { allDay: true, start: s.date, end: D.iso(D.add(D.parse(s.date), 1)), title: `Spa: ${t}` };
        const [h, m] = s.time.split(":").map(Number); return { allDay: false, start: `${s.date}T${s.time}`, end: `${s.date}T${D.time(h + 1, m)}`, title: `Spa: ${t}` };
      },
      editMap: { Treatment: 0, Date: 1 }
    },

    event: {
      title: "Event enquiry", heading: "Plan a meeting or event", cta: "Request a quote",
      init: () => ({ eventType: "", duration: "Full day", flexible: false, attendees: "", setup: "", venue: "recommend", services: [], budget: "Prefer not to say", contactPref: "email" }),
      steps: [
        { id: "event", label: "Event",
          render: (s) => `${chips("eventType", "Type of event", DATA.eventTypes, s.eventType, { req: true })}
            <div class="split"><div><span class="lbl">Preferred date <span class="req" aria-hidden="true">*</span></span><div class="cal-wrap" data-cal="single" data-key="date" data-min="14"></div><p class="fld-err" data-err="date"></p></div>
            <div>
              ${field({ k: "duration", label: "Duration", type: "select", value: s.duration, options: ["Half day", "Full day", "2 days", "3 days or more"] })}
              <label class="check"><input type="checkbox" data-k="flexible" ${s.flexible ? "checked" : ""}><span>Our dates are flexible</span></label>
              ${s.flexible ? field({ k: "altDates", label: "Alternative dates", value: s.altDates }) : ""}
              ${field({ k: "eventName", label: "Event name", value: s.eventName })}
            </div></div>`,
          validate: (s) => { const e = {}; if (!s.eventType) e.eventType = "Choose the type of event."; if (!s.date) e.date = "Choose a preferred date."; return e; } },
        { id: "venue", label: "Guests & venue",
          render: (s) => {
            const n = parseInt(s.attendees, 10) || 0;
            const fits = DATA.venues.filter((v) => v.max && v.max >= n).sort((a, b) => a.max - b.max);
            const best = n && fits.length ? fits[0].id : null;
            return `<div class="grid-2">${field({ k: "attendees", label: "Estimated attendees", type: "number", value: s.attendees, req: true, attrs: 'min="1" max="2000" inputmode="numeric"' })}<div></div></div>
            ${chips("setup", "Room set-up", ["Theatre", "Classroom", "Banquet", "Cocktail", "Boardroom", "U-shape", "Not sure"], s.setup)}
            <fieldset class="fld" data-fld="venue"><legend>Preferred venue</legend><div class="venue-pick">
              <label class="venue-row"><input type="radio" name="venue" value="recommend" data-k="venue" ${s.venue === "recommend" ? "checked" : ""}><span><strong>Let the events team recommend</strong><span>Based on your numbers and set-up.</span></span></label>
              ${DATA.venues.map((v) => { const small = n && v.max && v.max < n; return `
                <label class="venue-row ${small ? "is-off" : ""}"><input type="radio" name="venue" value="${v.id}" data-k="venue" ${s.venue === v.id ? "checked" : ""} ${small ? "disabled" : ""}>
                <span><strong>${esc(v.name)}</strong><span>${[v.sqm, v.max ? `up to ${v.max} guests${v.maxNote ? ` (${v.maxNote})` : ""}` : "capacity on request"].filter(Boolean).join(", ")}</span></span>
                ${best === v.id ? '<em class="tag">Suggested for your group</em>' : small ? '<em class="tag tag-off">Too small</em>' : ""}</label>`; }).join("")}
            </div></fieldset>`;
          },
          validate: (s) => { const n = parseInt(s.attendees, 10); return !n || n < 1 ? { attendees: "Enter an approximate number of attendees." } : n > 2000 ? { attendees: "For more than 2,000 guests, describe the event in the notes." } : {}; } },
        { id: "services", label: "Services",
          render: (s) => `${chips("services", "Services you need", [
              ["pkg-standard", "Standard meeting package"], ["pkg-premium", "Premium meeting package"], ["coffee", "Unlimited coffee add-on"],
              ["av", "AV and LED screen"], ["meals", "Lunch or dinner"], ["gala", "Gala or beachfront dinner"],
              ["teambuilding", "Team activities"], ["theme", "Themed set-up"], ["rooms", "Guest rooms"], ["transfers", "Airport transfers"]], s.services, { multi: true })}
            ${(s.services || []).includes("rooms") ? `<div class="grid-2">${field({ k: "roomCount", label: "Rooms needed", type: "number", value: s.roomCount, req: true, attrs: 'min="1" inputmode="numeric"' })}${field({ k: "roomNights", label: "Nights", type: "number", value: s.roomNights, attrs: 'min="1" inputmode="numeric"' })}</div>` : ""}
            <details class="pkg-info"><summary>What the meeting packages include</summary>${DATA.meetingPackages.map((p) => `<p><strong>${esc(p.name)}.</strong> ${esc(p.text)}</p>`).join("")}</details>
            ${field({ k: "budget", label: "Indicative budget (MYR)", type: "select", value: s.budget, options: ["Prefer not to say", "Under 20,000", "20,000–50,000", "50,000–100,000", "Over 100,000"] })}
            ${field({ k: "eventNotes", label: "Tell us about the event", type: "textarea", value: s.eventNotes, max: 800, rows: 4, hint: "Agenda, menus, activities, anything the team should know." })}`,
          validate: (s) => { const e = {}; if ((s.services || []).includes("rooms") && !(parseInt(s.roomCount, 10) > 0)) e.roomCount = "Enter how many rooms you need."; return e; } },
        customerStep((s) => `<div class="grid-2">${field({ k: "company", label: "Company or organisation", value: s.company, attrs: 'autocomplete="organization"' })}${field({ k: "role", label: "Job title", value: s.role, attrs: 'autocomplete="organization-title"' })}</div>`)
      ],
      summary: (s) => {
        const venue = DATA.venues.find((v) => v.id === s.venue);
        const L = { "pkg-standard": "Standard package", "pkg-premium": "Premium package", coffee: "Coffee add-on", av: "AV", meals: "Meals", gala: "Gala dinner", teambuilding: "Team activities", theme: "Themed set-up", rooms: `Guest rooms (${s.roomCount || "?"} rooms × ${s.roomNights || "?"} nights)`, transfers: "Airport transfers" };
        return [["Event type", s.eventType], ["Event name", s.eventName || "Not set"], ["Preferred date", D.fmt(s.date)], ["Duration", s.duration], ["Flexible dates", s.flexible ? s.altDates || "Yes" : "No"], ["Attendees", String(s.attendees)], ["Set-up", s.setup || "Not set"], ["Venue", venue ? venue.name : "Team to recommend"], ["Services", (s.services || []).map((x) => L[x]).join(", ") || "None selected"], ["Budget", s.budget], ["Company", s.company || "Not given"], ["Notes", s.eventNotes || "None"]];
      },
      calendar: (s) => ({ allDay: true, start: s.date, end: D.iso(D.add(D.parse(s.date), 1)), title: `${s.eventType} at Pelangi` }),
      editMap: { "Event type": 0, Attendees: 1, Services: 2 }
    }
  };

  /* ---------- motor del asistente ---------- */
  let cur = null; // { type, def, state, step, lastFocus }
  const root = () => $("#flow");

  function draftKey(type) { return `pbr-draft-${type}`; }
  function saveDraft() { if (!cur || cur.done) return; try { sessionStorage.setItem(draftKey(cur.type), JSON.stringify({ state: cur.state, step: cur.step })); } catch (e) {} }

  function open(type, preset = {}) {
    const def = FLOWS[type]; if (!def) return;
    let state = def.init(), step = 0, restored = false;
    try { const d = JSON.parse(sessionStorage.getItem(draftKey(type)) || "null"); if (d && !Object.keys(preset).length) { state = Object.assign(state, d.state); step = Math.min(d.step, def.steps.length - 1); restored = true; } } catch (e) {}
    Object.assign(state, preset);
    if (preset.room || preset.outlet || preset.treatment) step = 0;
    if (type === "stay" && preset.start && preset.end) step = preset.room ? 2 : 1;
    if (type === "dining" && preset.outlet) step = 1;
    if (type === "spa" && preset.treatment) step = 0;
    cur = { type, def, state, step, lastFocus: document.activeElement, done: false };
    const el = root();
    el.hidden = false; document.documentElement.classList.add("flow-open");
    requestAnimationFrame(() => el.classList.add("is-open"));
    render();
    if (restored) toast("Your draft was restored. You can carry on where you left off.");
    if (location.hash !== `#request-${type}`) history.replaceState(null, "", `#request-${type}`);
  }

  function close() {
    const el = root(); if (!cur) return;
    el.classList.remove("is-open"); document.documentElement.classList.remove("flow-open");
    setTimeout(() => { el.hidden = true; }, 250);
    const lf = cur.lastFocus; cur = null;
    if (location.hash.startsWith("#request-")) history.replaceState(null, "", location.pathname + location.search);
    lf && lf.focus && lf.focus();
  }

  function render() {
    const { def, state, step } = cur; const el = root(); const total = def.steps.length + 1; // + revisión
    const onReview = step === def.steps.length;
    const st = def.steps[step];
    $(".flow-kind", el).textContent = def.title;
    $(".flow-title", el).textContent = def.heading;
    $(".flow-steps", el).innerHTML = [...def.steps.map((x) => x.label), "Review"].map((l, i) => `<li class="${i < step ? "is-done" : i === step ? "is-cur" : ""}" ${i === step ? 'aria-current="step"' : ""}>${i < step ? `<button type="button" data-goto="${i}">${esc(l)}</button>` : `<span>${esc(l)}</span>`}</li>`).join("");
    $(".flow-count", el).textContent = `Step ${step + 1} of ${total}`;
    const body = $(".flow-body", el);
    body.innerHTML = `<div class="err-summary" role="alert" hidden tabindex="-1"></div>` + (onReview ? reviewHtml() : st.render(state));
    $(".flow-back", el).hidden = step === 0;
    $(".flow-next", el).textContent = onReview ? def.cta : "Continue";
    $(".flow-foot", el).hidden = false;
    bindStep(body);
    body.scrollTop = 0; $(".flow-scroll", el).scrollTop = 0;
    const h = $(".flow-title", el); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
    saveDraft();
  }

  function reviewHtml() {
    const { def, state } = cur; const sum = def.summary(state);
    return `<div class="review">
      <dl class="sum">${sum.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${def.editMap[k] != null ? ` <button type="button" class="edit-link" data-goto="${def.editMap[k]}" aria-label="Edit ${esc(k.toLowerCase())}">Edit</button>` : ""}</dd></div>`).join("")}</dl>
      <h3 class="sum-h">Contact</h3>
      <dl class="sum"><div><dt>Name</dt><dd>${esc(state.name)}</dd></div><div><dt>Email</dt><dd>${esc(state.email)}</dd></div><div><dt>Phone</dt><dd>${esc(state.phone)}</dd></div><div><dt>Reply by</dt><dd>${esc({ email: "Email", whatsapp: "WhatsApp", phone: "Phone call" }[state.contactPref])} <button type="button" class="edit-link" data-goto="${def.steps.length - 1}">Edit</button></dd></div></dl>
      <p class="notice">This sends a request to the team. It is not a confirmed booking and nothing is charged.${CFG.demo ? " In this demo the request is stored in this browser and shown in the demo panel." : ""}</p>
    </div>`;
  }

  function bindStep(body) {
    const { def, state } = cur;
    // calendarios
    $$("[data-cal]", body).forEach((c) => {
      if (c.dataset.cal === "range") {
        window.PBR.Calendar(c, { mode: "range", start: state.start, end: state.end, maxRange: 30, onChange: ({ start, end }) => { state.start = start; state.end = end; clearErr("dates"); saveDraft(); } });
      } else {
        const k = c.dataset.key; const minDays = parseInt(c.dataset.min || "0", 10);
        window.PBR.Calendar(c, { mode: "single", value: state[k], min: D.add(D.today(), minDays), max: D.add(D.today(), 365), onChange: ({ value }) => { state[k] = value; clearErr(k); if (cur.type !== "event") { state.time = null; softRender(); } else saveDraft(); } });
      }
    });
    // steppers
    $$("[data-step]", body).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.for; const btns = $$(`[data-for="${k}"]`, body);
      const max = Number(btns[1].dataset.max), min = Number(btns[1].dataset.min);
      state[k] = Math.max(min, Math.min(max, (state[k] || 0) + Number(b.dataset.step)));
      $(`[data-out="${k}"]`, body).textContent = state[k];
      btns[0].disabled = state[k] <= min; btns[1].disabled = state[k] >= max;
      saveDraft();
      if (cur.type === "dining" && k === "party") softRender();
    }));
  }

  // re-render manteniendo el foco cuando un cambio altera el propio paso
  function softRender() {
    const body = $(".flow-body", root());
    const active = document.activeElement; const key = active && (active.dataset.k || active.dataset.iso || active.dataset.for);
    const scroll = $(".flow-scroll", root()).scrollTop;
    body.innerHTML = `<div class="err-summary" role="alert" hidden tabindex="-1"></div>` + cur.def.steps[cur.step].render(cur.state);
    bindStep(body);
    $(".flow-scroll", root()).scrollTop = scroll;
    if (key) { const t = body.querySelector(`[data-k="${key}"]:checked, [data-k="${key}"]:not([type=radio]):not([type=checkbox]), [data-iso="${key}"], [data-for="${key}"]`); t && t.focus({ preventScroll: true }); }
    saveDraft();
  }

  function onInput(e) {
    if (!cur || cur.done) return;
    const t = e.target; const k = t.dataset.k; if (!k) return;
    const s = cur.state;
    if (t.type === "checkbox" && t.hasAttribute("data-multi")) {
      const set = new Set(s[k] || []); t.checked ? set.add(t.value) : set.delete(t.value); s[k] = [...set];
    } else if (t.type === "checkbox") s[k] = t.checked;
    else if (t.type === "radio") { if (t.checked) s[k] = t.value; }
    else s[k] = t.value;
    const cnt = $(`[data-count="${k}"]`, root()); if (cnt) cnt.textContent = `${t.value.length}/${t.maxLength}`;
    clearErr(k);
    saveDraft();
    // campos que cambian el propio paso
    const rerender = { group: 1, room: 0, attendees: 1, flexible: 1, services: 1, flex: 1 };
    if (e.type === "change" && rerender[k] && !(cur.type === "stay" && k === "room")) softRender();
    if (e.type === "input" && k === "attendees") { clearTimeout(onInput.t); onInput.t = setTimeout(softRender, 450); }
  }

  function clearErr(k) {
    const f = root().querySelector(`[data-fld="${k}"]`); if (f) { f.classList.remove("has-err"); const p = f.querySelector(".fld-err"); if (p) p.textContent = ""; $$("[aria-invalid]", f).forEach((x) => x.removeAttribute("aria-invalid")); }
    const p2 = root().querySelector(`[data-err="${k}"]`); if (p2) p2.textContent = "";
    if (k === "consent") { const c = $(".consent-err", root()); if (c) c.textContent = ""; }
  }

  function showErrors(errs) {
    const keys = Object.keys(errs); const body = $(".flow-body", root());
    keys.forEach((k) => {
      const f = body.querySelector(`[data-fld="${k}"]`);
      const slot = body.querySelector(`[data-err="${k}"]`) || (k === "consent" ? $(".consent-err", body) : f && f.querySelector(".fld-err"));
      if (f) { f.classList.add("has-err"); $$("input,select,textarea", f).forEach((x) => { if (x.type !== "radio" && x.type !== "checkbox") x.setAttribute("aria-invalid", "true"); }); }
      if (slot) slot.textContent = errs[k];
    });
    const sumEl = $(".err-summary", body);
    sumEl.hidden = false;
    sumEl.innerHTML = keys.length === 1 ? `Check one field: ${esc(errs[keys[0]])}` : `Check ${keys.length} fields before you continue.`;
    const k0 = keys[0];
    let first = body.querySelector(`[data-k="${k0}"]:not([disabled])`);
    if (!first) { const slot = body.querySelector(`[data-err="${k0}"]`); const cal = slot && slot.previousElementSibling; first = cal && cal.querySelector(".cal-day[tabindex='0']"); }
    (first || sumEl).focus();
  }

  async function next() {
    const { def, state } = cur;
    if (cur.step < def.steps.length) {
      const errs = (def.steps[cur.step].validate || (() => ({})))(state);
      if (Object.keys(errs).length) return showErrors(errs);
      cur.step++; render(); return;
    }
    if (state.website) return; // honeypot
    await submit();
  }

  async function submit() {
    const { def, state, type } = cur;
    const btn = $(".flow-next", root()); btn.disabled = true; btn.textContent = "Sending…";
    const req = {
      id: store.newId(type), type, title: def.title, createdAt: new Date().toISOString(), status: "new", reviewed: false,
      customer: { name: state.name.trim(), email: state.email.trim(), phone: state.phone.trim(), country: state.country || "", contactPref: state.contactPref },
      summary: def.summary(state), details: JSON.parse(JSON.stringify(state)), calendar: def.calendar(state), notes: [], channels: {}
    };
    delete req.details.website;
    if (!store.available()) { toast("This browser blocks local storage, so the demo cannot save requests. Try a normal (not private) window.", "err", 7000); btn.disabled = false; btn.textContent = def.cta; return; }
    store.add(req);
    const [email, webhook] = await Promise.all([integrations.sendEmails(req), integrations.sendWebhook(req)]);
    req.channels = { email, webhook }; store.update(req.id, { channels: req.channels });
    try { sessionStorage.removeItem(draftKey(type)); } catch (e) {}
    cur.done = true; cur.req = req; btn.disabled = false;
    success(req);
  }

  function success(req) {
    const el = root(); const st = integrations.status();
    $(".flow-steps", el).innerHTML = ""; $(".flow-count", el).textContent = "";
    $(".flow-title", el).textContent = "Request received";
    $(".flow-foot", el).hidden = true;
    const ch = (v) => ({ sent: ["ok", "Sent"], failed: ["err", "Failed, check the configuration"], "not-configured": ["off", "Not connected in this demo"] }[v]);
    const [eC, eT] = ch(req.channels.email); const [wC, wT] = ch(req.channels.webhook);
    $(".flow-body", el).innerHTML = `
      <div class="done">
        <svg class="done-mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M19 33l9 9 17-19"/></svg>
        <p class="done-ref">Reference <strong>${esc(req.id)}</strong></p>
        <p class="done-lead">Thank you, ${esc(req.customer.name.split(" ")[0])}. Your ${esc(req.title.toLowerCase())} is with the team. It is <strong>not a confirmed booking</strong> until they reply ${req.customer.contactPref === "whatsapp" ? "on WhatsApp" : req.customer.contactPref === "phone" ? "by phone" : "by email"}.</p>
        <ol class="next-steps">
          <li><strong>Received.</strong> Saved with reference ${esc(req.id)}.</li>
          <li><strong>Review.</strong> The team checks availability and details.</li>
          <li><strong>Reply.</strong> You get a confirmation or alternatives through your chosen channel.</li>
        </ol>
        <div class="done-actions">
          ${req.calendar ? `<button type="button" class="btn btn-line" data-act="ics">Add to calendar</button>` : ""}
          <a class="btn btn-line" href="${integrations.whatsappUrl(req)}" target="_blank" rel="noopener">${st.whatsapp ? "Send on WhatsApp" : "Share on WhatsApp"}</a>
          <button type="button" class="btn btn-line" data-act="copy">Copy summary</button>
        </div>
        <div class="auto">
          <h3>Automations for this request</h3>
          <ul>
            <li class="st-ok"><span>Saved and shown in the team panel</span><em>Working</em></li>
            <li class="st-${eC}"><span>Confirmation email to guest and alert to team</span><em>${eT}</em></li>
            <li class="st-${wC}"><span>Copy to Google Sheets, Make or Zapier</span><em>${wT}</em></li>
            <li class="st-${st.whatsapp ? "ok" : "off"}"><span>WhatsApp message to the resort</span><em>${st.whatsapp ? "Ready" : "Ready, resort number not set"}</em></li>
          </ul>
          ${CFG.demo ? `<p class="note">Demo: open the <a href="admin.html#${esc(req.id)}" target="_blank" rel="noopener">team panel</a> in another tab to see this request arrive.</p>` : ""}
        </div>
        <button type="button" class="btn btn-solid" data-act="close">Back to the website</button>
      </div>`;
    const h = $(".flow-title", el); h.focus({ preventScroll: true });
  }

  /* ---------- eventos globales ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    const el = root(); if (!el) return;
    el.addEventListener("input", onInput);
    el.addEventListener("change", onInput);
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]") || e.target === el) return close();
      const g = e.target.closest("[data-goto]"); if (g && cur && !cur.done) { cur.step = Number(g.dataset.goto); render(); return; }
      const a = e.target.closest("[data-act]");
      if (a && cur && cur.req) {
        if (a.dataset.act === "ics") { integrations.downloadIcs(cur.req); toast("Calendar file downloaded."); }
        if (a.dataset.act === "copy") copy(integrations.textSummary(cur.req)).then((ok) => toast(ok ? "Summary copied." : "Copy failed. Select the text manually.", ok ? "ok" : "err"));
        if (a.dataset.act === "close") close();
      }
    });
    $(".flow-next", el).addEventListener("click", next);
    $(".flow-back", el).addEventListener("click", () => { if (cur.step > 0) { cur.step--; render(); } });
    $(".flow-body", el).addEventListener("submit", (e) => { e.preventDefault(); next(); });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key === "Enter" && e.target.matches("input:not([type=checkbox]):not([type=radio])")) { e.preventDefault(); next(); }
      if (e.key === "Tab") { // trampa de foco
        const f = $$('button:not([disabled]):not([hidden]), a[href], input:not([disabled]):not([tabindex="-1"]), select, textarea, [tabindex="0"]', $(".flow-panel", el)).filter((x) => x.offsetParent !== null);
        if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  });

  window.PBR.flows = { open, close, FLOWS, isOpen: () => !!cur };
})();
