// Inline SVG icons (Lucide-style) + brand mark + CSS/SVG category art. No external image files.
const paths = {
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.34-4.34"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"/>',
  whatsapp: "", // full-fill glyph rendered by waGlyph() (32x32 viewBox)
  plus: '<path d="M5 12h14M12 5v14"/>',
  menu: '<path d="M4 5h16M4 12h16M4 19h16"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  truck: '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  bag: '<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
  smartphone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 17l.7 1.8L21.5 19l-1.8.7L19 21.5l-.7-1.8L16.5 19l1.8-.7L19 17Z"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  laptop: '<rect width="18" height="12" x="3" y="4" rx="2"/><path d="M2 20h20"/>',
  tv: '<rect width="20" height="14" x="2" y="4" rx="2"/><path d="M8 22h8M12 18v4"/>',
  snowflake: '<path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07"/>',
  fridge: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M4 10h16M8 6h1M8 14h1"/>',
  washer: '<rect x="3" y="2" width="18" height="20" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M7 6h.01M11 6h.01"/>',
  sofa: '<path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3"/><path d="M2 13a2 2 0 0 1 4 0v3h12v-3a2 2 0 0 1 4 0v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5Z"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>',
  dumbbell: '<path d="M6.5 6.5 17.5 17.5M3 10l7-7M11 21l7-7M2 14l4 4M18 6l4 4"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/>',
  box: '<path d="m21 8-9-5-9 5 9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10Z"/><path d="M9 22V12h6v10"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
};

export function icon(name, size = 18, cls = "") {
  if (name === "whatsapp") return waGlyph(size, cls);
  const stroke = paths[name] ? `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="icon ${cls}" aria-hidden="true">${paths[name]}</svg>` : "";
  return stroke;
}

export function waGlyph(size = 24, cls = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" width="${size}" height="${size}" viewBox="2 2 28 28" class="icon ${cls}" aria-hidden="true"><path d="M16.004 3C9.377 3 4 8.373 4 15c0 2.386.7 4.607 1.902 6.475L4 29l7.72-1.86A11.94 11.94 0 0 0 16.004 27C22.63 27 28 21.627 28 15S22.63 3 16.004 3Zm0 21.818a9.77 9.77 0 0 1-4.98-1.363l-.357-.212-4.583 1.104 1.127-4.47-.233-.367A9.77 9.77 0 0 1 5.182 15c0-5.965 4.856-10.818 10.822-10.818S26.818 9.035 26.818 15 21.97 24.818 16.004 24.818Z"/><path d="M21.61 17.61c-.303-.152-1.797-.887-2.076-.988-.279-.101-.482-.152-.686.152-.203.303-.786.988-.964 1.191-.177.203-.355.228-.658.076-.303-.152-1.278-.471-2.434-1.503-.9-.803-1.508-1.795-1.685-2.098-.177-.303-.019-.467.133-.618.136-.136.303-.355.455-.532.152-.177.202-.303.303-.507.101-.203.05-.38-.025-.532-.076-.152-.686-1.653-.94-2.264-.248-.596-.5-.515-.686-.524l-.584-.01c-.203 0-.532.076-.81.38-.279.303-1.064 1.04-1.064 2.535 0 1.495 1.089 2.94 1.241 3.143.152.203 2.144 3.274 5.195 4.592.726.313 1.292.5 1.733.64.728.232 1.39.199 1.913.121.583-.087 1.797-.735 2.05-1.445.253-.71.253-1.318.177-1.445-.076-.126-.279-.202-.582-.354Z"/></svg>`;
}

// Simple category glyph used inside CSS-tinted category circles and listing placeholders.
const catIcons = {
  "air-conditioners": "snowflake", "refrigerators": "fridge", "washing-machines": "washer",
  "kitchen-appliances": "box", "led-tv": "tv", "laptops-computers": "laptop",
  "mobiles-tablets": "smartphone", "cameras-gaming": "camera", "home-furniture": "sofa",
  "office-furniture": "building", "generators-ups-solar": "bolt", "gym-fitness": "dumbbell",
  "all": "grid", "water-dispensers": "fridge", "heaters-geysers": "bolt", "fans-air-coolers": "snowflake",
  "vacuum-cleaners": "sparkles", "sewing-machines": "washer", "audio-sound": "box",
  "computer-accessories": "laptop", "printers-scanners": "box", "networking-smart-home": "map",
  "security-cameras": "camera", "sofas-living-room": "sofa", "beds-bedroom": "home",
  "dining-furniture": "box", "wardrobes-storage": "box", "kids-furniture": "home",
  "power-tools-hardware": "wrench", "shop-restaurant-equipment": "box", "industrial-equipment": "wrench",
  "bikes-scooters": "truck", "home-decor-lighting": "sparkles", "kitchenware-crockery": "box",
  "baby-kids-items": "heart", "books-music-hobbies": "book", "musical-instruments": "star",
  "medical-mobility": "shield", "garden-outdoor": "home", "miscellaneous": "box",
};

export function categoryArt(slug) {
  const name = catIcons[slug] || "box";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="cat-art" aria-hidden="true">${paths[name]}</svg>`;
}

// Raw inner SVG paths for a category glyph (used by generated placeholder artwork).
export function categoryIconPaths(slug) {
  return paths[catIcons[slug] || "box"];
}

// Decorative SVG/CSS scene for hero carousel slides (vector only, no image assets).
export function bannerArt(tone) {
  const scenes = {
    buy: `<rect width="800" height="340" fill="#1f2c3a"/><circle cx="650" cy="90" r="190" fill="#2f4253"/><circle cx="650" cy="90" r="140" fill="#3b5264"/><rect x="470" y="150" width="220" height="120" rx="14" fill="#cfd9e2"/><rect x="485" y="168" width="190" height="80" rx="8" fill="#8cb5cf"/><path d="M485 230l60-45 50 35 50-40 30 25v33H485Z" fill="#5e90b3"/><rect x="440" y="268" width="280" height="14" rx="7" fill="#445b6d"/>`,
    warranty: `<rect width="800" height="340" fill="#223039"/><circle cx="640" cy="160" r="170" fill="#30444b"/><path d="M620 45l120 45v85c0 72-50 118-120 140-70-22-120-68-120-140V90l120-45Z" fill="#3c5b56"/><path d="m580 165 28 28 60-62" stroke="#9fd9b6" stroke-width="18" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    list: `<rect width="800" height="340" fill="#3a272b"/><circle cx="650" cy="170" r="175" fill="#523538"/><rect x="500" y="70" width="180" height="220" rx="18" fill="#f1e6e3"/><rect x="520" y="95" width="140" height="115" rx="10" fill="#c6a39f"/><rect x="520" y="225" width="100" height="12" rx="6" fill="#b08d89"/><rect x="520" y="247" width="140" height="10" rx="5" fill="#d4c0bc"/><circle cx="640" cy="255" r="20" fill="#8e3b46"/>`,
    pickup: `<rect width="800" height="340" fill="#26352c"/><circle cx="640" cy="170" r="175" fill="#344c3c"/><rect x="470" y="160" width="190" height="95" rx="12" fill="#d6e2d8"/><rect x="490" y="178" width="90" height="60" rx="6" fill="#8fbd9e"/><rect x="660" y="120" width="90" height="135" rx="10" fill="#bfd1c1"/><circle cx="520" cy="260" r="20" fill="#15211a"/><circle cx="640" cy="260" r="20" fill="#15211a"/>`,
  };
  return `<svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMid slice" class="banner-art" aria-hidden="true">${scenes[tone] || scenes.buy}</svg>`;
}
