/* ==========================================================================
   PELANGI PREMIUM DEMO · CONTENIDO VERIFICADO
   Fuente principal: pelangiresort.com (consultado 04/12/2026).
   Datos marcados con "ota" proceden de Booking / Expedia / Trip.com.
   Ver docs/pelangi-premium/INVESTIGACION.md. Fotos: stock (Unsplash) en WebP local. Sin precios de habitación ni disponibilidad.
   ========================================================================== */
(function () {
  window.PBR_PHOTOS = {
    hero: "img/hero.webp",
    pool: "img/pool.webp",
    exterior: "img/exterior.webp",
    lobby: "img/lobby.webp",
    room1: "img/room1.webp",
    room2: "img/room2.webp",
    room3: "img/room3.webp",
    poolCrop: "img/pool-crop.webp",
    chaletCrop: "img/chalet-crop.webp",
    suiteA: "img/suite-a.webp",
    suiteB: "img/suite-b.webp",
    cafePool: "img/cafe-pool.webp",
    spa: "img/spa.webp",
    beach: "img/beach.webp",
    waves: "img/waves.webp",
    sunset: "img/sunset.webp",
    curry: "img/curry.webp",
    grill: "img/grill.webp",
    barNight: "img/bar-night.webp",
    cocktail: "img/cocktail.webp",
    bar: "img/bar.webp",
    diving: "img/diving.webp",
    waterfall: "img/waterfall.webp",
    restTable: "img/rest-table.webp",
    foodPlate: "img/food-plate.webp",
    croissant: "img/croissant.webp",
    latte: "img/latte.webp",
    spaDetail: "img/spa-detail.webp",
    beachWide: "img/beach-wide.webp"
  };

  // Fotos de cada habitación para el carrusel (la primera es la principal)
  const ROOM_GALLERY = {
    "garden-terrace": ["room1", "exterior", "chaletCrop"],
    "lake-front": ["room2", "lobby", "hero"],
    "pool-terrace": ["poolCrop", "pool", "room1"],
    "island-view": ["sunset", "room2", "beachWide"],
    "seaview": ["beach", "room1", "waves"],
    "club-seaview": ["waves", "room3", "lobby"],
    "garden-family": ["exterior", "room1", "cafePool"],
    "island-view-family": ["chaletCrop", "room2", "beach"],
    "junior-suite": ["room3", "suiteB", "lobby"],
    "pelangi-suite": ["lobby", "room3", "pool"],
    "duplex-suite": ["suiteA", "room2", "exterior"],
    "two-bedroom-suite": ["suiteB", "room3", "hero"]
  };

  const ROOM_AMEN = ["Private verandah", "Rain shower", "Coffee & tea", "Electronic safe", "Wi‑Fi", "24h in-room dining"];
  const STD_OCC = { adults: 3, rule: "2 adults + 2 children under 12, or 3 adults (third adult on a daybed, supplement includes breakfast)" };

  window.PBR_DATA = {
    resort: {
      name: "Pelangi Beach Resort & Spa, Langkawi",
      short: "Pelangi Beach Resort & Spa",
      address: "Pantai Cenang, 07000 Langkawi, Kedah, Malaysia",
      phone: "+60 4-952 8888",
      phoneHref: "+6049528888",
      email: "enquiries@pelangiresort.com",
      reservationsEmail: "resvn.pbl@pelangiresort.com",
      spaEmail: "spa.pbl@pelangiresort.com",
      rooms: 355,
      checkIn: "15:00",          // ota
      checkOut: "12:00",         // ota
      mapQuery: "Pelangi Beach Resort & Spa Langkawi"
    },

    roomGroups: [
      { id: "rooms", label: "Chalet rooms" },
      { id: "family", label: "Family rooms" },
      { id: "suites", label: "Suites" }
    ],

    rooms: [
      { id: "garden-terrace", group: "rooms", name: "Garden Terrace", size: 46.5, view: "Garden view", pic: "room1",
        beds: ["King", "Twin"], bedNote: "King or twin beds, plus a single daybed", occ: STD_OCC,
        text: "Wooden chalet with a private verandah facing quiet tropical gardens.", amen: ROOM_AMEN },
      { id: "lake-front", group: "rooms", name: "Lake Front", size: 46.5, view: "Lake view", pic: "room2",
        beds: ["King", "Twin"], bedNote: "King or twin beds, plus a single daybed", occ: STD_OCC,
        text: "A wide verandah directly over the resort lake.", amen: ["Bathtub + rain shower", ...ROOM_AMEN.slice(2)] },
      { id: "pool-terrace", group: "rooms", name: "Pool Terrace", size: 46.5, view: "Pool view", pic: "poolCrop",
        beds: ["King", "Twin"], bedNote: "King or twin beds, plus a single daybed", occ: STD_OCC,
        text: "Steps from the pool, for guests who live in their swimwear.", amen: ["Bathtub + rain shower", ...ROOM_AMEN.slice(2)] },
      { id: "island-view", group: "rooms", name: "Island View", size: 46.5, view: "Sunset island view", pic: "sunset",
        beds: ["King", "Twin"], bedNote: "King or twin beds, plus a single daybed", occ: STD_OCC,
        text: "Rustic chalet looking west to the islands, where the sun goes down.", amen: ["Bathtub + rain shower", ...ROOM_AMEN.slice(2)] },
      { id: "seaview", group: "rooms", name: "Seaview", size: 46.5, view: "Sea view", pic: "beach",
        beds: ["King", "Twin"], bedNote: "King or twin beds, plus a single daybed", occ: STD_OCC,
        text: "Breezy chalet with open views of the Andaman Sea.", amen: ROOM_AMEN },
      { id: "club-seaview", group: "rooms", name: "Club Seaview", size: 46.5, view: "Cenang Beach view", pic: "waves", club: true,
        beds: ["King", "Twin"], bedNote: "King or twin beds, plus a single daybed", occ: STD_OCC,
        text: "Sea-facing chalet with a spacious verandah and access to The Club.", amen: ["The Club access", ...ROOM_AMEN] },
      { id: "garden-family", group: "family", name: "Garden Family Room", size: 55, view: "Garden view", pic: "exterior",
        beds: ["King + single"], bedNote: "One king bed, one single bed and a single daybed", occ: STD_OCC,
        text: "Extra space for families, a few steps from the pool.", amen: ["Bathtub + rain shower", ...ROOM_AMEN.slice(2)] },
      { id: "island-view-family", group: "family", name: "Island View Family Room", size: 55, view: "Beachfront", pic: "chaletCrop",
        beds: ["King + single"], bedNote: "One king bed, one single bed and a single daybed", occ: STD_OCC,
        text: "Beachfront family chalet close to the pools and facilities.", amen: ["Bathtub + rain shower", ...ROOM_AMEN.slice(2)] },
      { id: "junior-suite", group: "suites", name: "Pelangi Junior Suite", size: 73.4, view: null, pic: "room3", club: true,
        beds: ["King"], bedNote: "King bed plus a single daybed", occ: null,
        text: "One-bedroom suite with a contemporary interior.", amen: ["The Club access", "Nespresso machine", "Bathtub + rain shower", "Wi‑Fi", "24h in-room dining"] },
      { id: "pelangi-suite", group: "suites", name: "Pelangi Suite", size: 97, view: "Two verandahs", pic: "lobby", club: true,
        beds: ["King"], bedNote: "King bed plus a single daybed", occ: null,
        text: "Bedroom, separate lounge and dining area, with two private verandahs.", amen: ["The Club access", "Nespresso machine", "Bathtub + rain shower", "Rituals amenities", "Wi‑Fi"] },
      { id: "duplex-suite", group: "suites", name: "Pelangi Duplex Suite", size: 92, view: null, pic: "suiteA", club: true,
        beds: ["King + twin"], bedNote: "King bed downstairs and a twin-bedded room upstairs", occ: null,
        text: "Two levels, open-plan living, high ceilings and tropical murals.", amen: ["The Club access", "Nespresso machine", "Bathtub + rain shower", "Wi‑Fi", "24h in-room dining"] },
      { id: "two-bedroom-suite", group: "suites", name: "Pelangi Two-Bedroom Suite", size: 204, view: null, pic: "suiteB", club: true,
        beds: ["King + twin"], bedNote: "King bed in the master bedroom, twin beds in the second", occ: null,
        text: "The largest suite: walk-in wardrobe, living and dining area, private pantry.", amen: ["The Club access", "Private pantry", "Walk-in wardrobe", "Nespresso machine", "Rituals amenities"] }
    ],

    // Horas en formato 24h; close > 24 = después de medianoche
    outlets: [
      { id: "spice-market", name: "Spice Market Restaurant", kind: "Restaurant", pic: "curry", reservable: true,
        hours: [[7, 23]], hoursText: "Daily 7:00–23:00",
        text: "All-day Malaysian dining built on heritage recipes and northern-state spices. Breakfast buffet 7:00–11:00." },
      { id: "pelangi-grill", name: "Pelangi Grill", kind: "Beachfront restaurant", pic: "grill", reservable: true,
        hours: [[7, 11], [17, 24]], hoursText: "Breakfast 7:00–11:00, dinner 17:00–24:00",
        text: "Seafood, Western plates and steaks from the grill, served facing Cenang Beach." },
      { id: "pelangi-lounge", name: "Pelangi Lounge", kind: "Lounge bar", pic: "barNight", reservable: true,
        hours: [[9, 25]], hoursText: "Daily 9:00–1:00",
        text: "Handcrafted drinks, light bites and a barista counter. Before dinner or for a nightcap." },
      { id: "kelapa-bar", name: "Kelapa Bar", kind: "Beach bar", pic: "cocktail", reservable: true,
        hours: [[14, 20]], hoursText: "Daily 14:00–20:00",
        text: "Cocktails, mocktails and draught beer on the sand. The place for sunset." },
      { id: "horizon-cafe", name: "Horizon Café", kind: "Poolside café", pic: "cafePool", reservable: false,
        hours: [[11, 19]], hoursText: "Daily 11:00–19:00",
        text: "Pastries, burgers, pizzas and a kids' menu by the pool." },
      { id: "cascade-pool-bar", name: "Cascade Pool Bar", kind: "Swim-up bar", pic: "bar", reservable: false,
        hours: [[12, 19]], hoursText: "Daily 12:00–19:00",
        text: "Drinks and snacks without leaving the water." },
      { id: "the-club", name: "The Club", kind: "Club lounge", pic: "lobby", reservable: false, clubOnly: true,
        hours: [[7, 21]], hoursText: "Daily 7:00–21:00, cocktails and canapés 17:00–19:00",
        text: "Private lounge for Club room and suite guests. Other guests can add Club Privilege to their stay." }
    ],

    spa: {
      hours: [10, 22],
      hoursText: "Daily 10:00–22:00",
      intro: "Malay and Asian wellness traditions, organic ingredients and herbs grown locally. Single and couple's treatment rooms in a garden setting.",
      groups: [
        { id: "signature", label: "Signature treatments", items: [
          { id: "therapeutic-massage", name: "Therapeutic Massage", text: "Muscle-relief massage for deep relaxation." },
          { id: "relieve", name: "Relieve", text: "Foot reflexology with a head and shoulder massage." },
          { id: "rejuvenate-renew", name: "Rejuvenate & Renew", text: "Scrub, buff and traditional lulur to soften the skin." },
          { id: "revive", name: "Revive", text: "Moisturising treatment to rehydrate the skin." },
          { id: "radiance-facial", name: "Radiance Facial", text: "Hydrating facial for a brighter complexion." }
        ]},
        { id: "rituals", label: "Ultimate spa rituals", items: [
          { id: "body-treat", name: "Body Treat", text: "Scrub, massage and wrap in one session." },
          { id: "after-sun-soother", name: "After Sun Soother", text: "Cucumber body wrap and aloe vera facial after a day in the sun." },
          { id: "heritage-experience", name: "Heritage Experience", text: "Fresh coconut scrub, traditional Urut Melayu massage and a mineral bath." },
          { id: "sheer-indulgence", name: "Sheer Indulgence", text: "Aromatherapy massage, Javanese lulur, frangipani-coconut wrap and a facial." }
        ]},
        { id: "offers", label: "Current spa offers", items: [
          { id: "malaysia-essence", name: "Malaysia Essence", text: "A spa ritual inspired by Malaysian heritage." },
          { id: "urut-melayu-early-bird", name: "Urut Melayu Early Bird", text: "Traditional Malay massage with rhythmic kneading, at the start of the day." },
          { id: "indulge-longer", name: "Indulge a Little Longer", text: "Extend your Pelangi Spa treatment." }
        ]}
      ]
    },

    venues: [
      { id: "grand-ballroom", name: "Pelangi Grand Ballroom", sqm: "624 m² + 716 m² annex", max: 450, text: "Pillarless, with daylight and integrated LED screens." },
      { id: "bougainvillea", name: "Bougainvillea Hall", sqm: "280 m²", max: 100, text: "100-inch LED screen and the adjoining VIP Orchid Lounge." },
      { id: "dewan-cenang", name: "Dewan Cenang", sqm: "214 m²", max: null, text: "Daylit hall that divides into Cenang 1, 2 and 3." },
      { id: "pelangi-1", name: "Pelangi I", sqm: null, max: 120, maxNote: "theatre", text: "Meetings and seminars." },
      { id: "pelangi-2", name: "Pelangi II", sqm: null, max: null, text: "Private meeting room with modern AV." }
    ],

    meetingPackages: [
      { id: "standard", name: "Standard meeting package", text: "Half or full day: coffee breaks with snacks, lunch, Wi‑Fi, AV, cordless microphone, laser pointer, water and stationery." },
      { id: "premium", name: "Premium meeting package", text: "Adds welcome coffee, espresso and tea service, extra breaks with juices, minibar, power bars and sweets." },
      { id: "coffee-addon", name: "Unlimited coffee add-on", text: "Welcome coffee and tea, then unlimited espresso during the meeting." }
    ],

    eventTypes: ["Conference", "Meeting", "Seminar or workshop", "Corporate retreat", "Incentive programme", "Gala or private dinner", "Beachfront gathering", "Social celebration", "Other"],

    perks: [
      { title: "Daily resort credit", text: "Credit each day for food and drinks or the spa." },
      { title: "Late check-out until 14:00", text: "Guaranteed on the offer." },
      { title: "Return airport transfer", text: "Complimentary with suite bookings." },
      { title: "Sundowner at Kelapa Bar", text: "One sunset drink on the beach." },
      { title: "Daily ice cream at Pelangi Lounge", text: "One treat a day." },
      { title: "Birthday treat", text: "When your stay includes your birthday." }
    ],

    facilities: [
      ["Beachfront on Cenang", "Direct access to the sand and the sunset side of the island."],
      ["Pools and swim-up bar", "Outdoor pools, a children's pool with waterslides and Cascade Pool Bar."],
      ["Pelangi Spa", "Garden spa open every day from 10:00 to 22:00."],
      ["The Club", "Private lounge for Club rooms and suites."],
      ["Meetings and events", "Five venues, from a 450-guest ballroom to a private boardroom."],
      ["Family time", "Family chalets, kids' menu and a pond with goats and ducks."]
    ],

    gallery: [
      { pic: "hero", cat: "Chalets", cap: "Chalets and pool among the palms" },
      { pic: "chaletCrop", cat: "Chalets", cap: "Timber chalet roofs" },
      { pic: "exterior", cat: "Chalets", cap: "Garden wing at dusk" },
      { pic: "room1", cat: "Chalets", cap: "Chalet bedroom" },
      { pic: "room3", cat: "Chalets", cap: "Suite bedroom" },
      { pic: "pool", cat: "Pools", cap: "Poolside pavilion" },
      { pic: "poolCrop", cat: "Pools", cap: "Main pool" },
      { pic: "lobby", cat: "Pools", cap: "Pool at night" },
      { pic: "beach", cat: "Beach", cap: "Cenang Beach" },
      { pic: "sunset", cat: "Beach", cap: "Sunset over the islands" },
      { pic: "waves", cat: "Beach", cap: "Andaman Sea" },
      { pic: "curry", cat: "Dining", cap: "Malaysian dishes at Spice Market" },
      { pic: "grill", cat: "Dining", cap: "From the grill at Pelangi Grill" },
      { pic: "restTable", cat: "Dining", cap: "Dinner service" },
      { pic: "cocktail", cat: "Dining", cap: "Sunset drinks at Kelapa Bar" },
      { pic: "latte", cat: "Dining", cap: "Barista counter at Pelangi Lounge" },
      { pic: "croissant", cat: "Dining", cap: "Pastries at Horizon Café" },
      { pic: "spa", cat: "Spa", cap: "Pelangi Spa" },
      { pic: "spaDetail", cat: "Spa", cap: "Treatment room details" },
      { pic: "diving", cat: "Island", cap: "Diving around Langkawi" },
      { pic: "waterfall", cat: "Island", cap: "Waterfalls inland" }
    ],

    nearby: [
      ["Laman Padi rice garden", "about 200 m"],
      ["Underwater World Langkawi", "about 1 km"],
      ["Cenang Mall", "about 1.5 km"],
      ["Langkawi International Airport", "about 7.7 km"]
    ]
  };
  window.PBR_DATA.rooms.forEach((r) => { r.gallery = ROOM_GALLERY[r.id] || [r.pic]; });
})();
