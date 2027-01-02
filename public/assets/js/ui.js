// Shared UI helpers — reference-style cards, category art and static design chrome.
import { icon, categoryArt } from "./icons.js";
import { getMains, getSubs, catBySlug, mainOf, mainNameFor, namesFor, categoryHref } from "./catalog.js";

const IMAGE_BASE = new URL("../../assets/images/", import.meta.url).href;
const MAIN_PHOTOS = {
  "home-appliances": "air-conditioners",
  "electronics-computing": "led-tv",
  furniture: "home-furniture",
  "power-tools-machinery": "generators-ups-solar",
  "lifestyle-other": "gym-fitness",
};
const MAIN_ICONS = {
  "home-appliances": "snowflake",
  "electronics-computing": "tv",
  furniture: "sofa",
  "power-tools-machinery": "bolt",
  "lifestyle-other": "sparkles",
};
const SUB_ICONS = {
  "air-conditioners": "snowflake", refrigerators: "fridge", "washing-machines": "washer",
  "kitchen-appliances": "box", "water-dispensers": "fridge", "heaters-geysers": "bolt",
  "fans-air-coolers": "snowflake", "vacuum-cleaners": "sparkles", "sewing-machines": "washer",
  "led-tv": "tv", "audio-sound": "box", "laptops-computers": "laptop",
  "computer-accessories": "laptop", "printers-scanners": "box", "mobiles-tablets": "smartphone",
  "cameras-gaming": "camera", "networking-smart-home": "map", "security-cameras": "camera",
  "home-furniture": "sofa", "sofas-living-room": "sofa", "beds-bedroom": "home",
  "dining-furniture": "box", "wardrobes-storage": "box", "office-furniture": "building",
  "kids-furniture": "home", "generators-ups-solar": "bolt", "power-tools-hardware": "wrench",
  "shop-restaurant-equipment": "box", "industrial-equipment": "wrench", "gym-fitness": "dumbbell",
  "bikes-scooters": "truck", "home-decor-lighting": "sparkles", "kitchenware-crockery": "box",
  "baby-kids-items": "heart", "books-music-hobbies": "book", "musical-instruments": "star",
  "medical-mobility": "shield", "garden-outdoor": "home", miscellaneous: "box",
};
const BRAND_LOGOS = [
  ["Samsung", "samsung.svg"], ["LG", "lg.svg"], ["Haier", "haier.png"],
  ["Dawlance", "dawlance.png"], ["Orient", "orient.png"], ["PEL", "pel.png"],
  ["Sony", "sony.svg"], ["TCL", "tcl.svg"], ["Panasonic", "panasonic.svg"],
  ["HP", "hp.svg"], ["Dell", "dell.svg"], ["Lenovo", "lenovo.svg"],
];

export function escapeHtml(value = "") {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatPrice(price, currency = "Rs") {
  if (price === null || price === undefined || price === "") return "Call for price";
  return `${currency} ${Number(price).toLocaleString("en-PK")}`;
}

export { getMains as mainCategories, getSubs as subCategories };

export const quickCategories = () => [
  ...getMains().map((c) => [c.name, c.slug, categoryHref(c.slug)]),
  ["All", "all", "/"],
];

export const filterChips = [
  ["All products", ""], ["New", "condition=New"], ["Like New", "condition=Like New"],
  ["Good Used", "condition=Good Used"], ["Under Rs 10,000", "max=10000"], ["Under Rs 25,000", "max=25000"],
];

export const sellChips = () => [
  ...getMains().map((c) => [c.name, c.slug]),
  ["Whole house", "bulk-house-clearance"], ["Whole office", "bulk-office-clearance"],
];

export function categoryIcon(name) {
  const cat = catBySlug(name) || mainOf(name);
  const slug = cat?.slug || String(name || "");
  return cat && !cat.parent_id ? (MAIN_ICONS[slug] || "box") : (SUB_ICONS[slug] || "box");
}

export function categorySlug(name) {
  const cat = mainOf(name) || catBySlug(name);
  return cat?.slug || "all";
}

export function fillStaticIcons(scope = document) {
  for (const el of scope.querySelectorAll("i[data-icon]")) {
    el.innerHTML = icon(el.dataset.icon, el.dataset.icon === "whatsapp" ? 21 : 18);
    el.style.display = "inline-flex";
  }
}

export function renderStaticSections() {
  fillStaticIcons();
  const chips = document.getElementById("filter-chips");
  if (chips) chips.innerHTML = filterChips.map(([label, q]) =>
    `<a class="chip ${q ? "" : "active"}" href="/${q ? "?" + q : ""}">${escapeHtml(label)}</a>`
  ).join("");

  const trust = document.querySelector(".trust-strip");
  if (trust) trust.innerHTML = [
    ["clock", "Same-day delivery", "Quick local handover"],
    ["truck", "Free pickup", "Across our service area"],
    ["tag", "Cash on collection", "Paid on the spot"],
    ["shield", "15 days checking", "On eligible used appliances"],
  ].map(([ic, title, sub]) => `<div class="trust-item">${icon(ic, 20)}<span><strong>${title}</strong><span>${sub}</span></span></div>`).join("");

  const sellItems = document.getElementById("sell-chips");
  if (sellItems) sellItems.innerHTML = sellChips().map(([label, slug]) =>
    `<a class="chip" href="/sell/${encodeURIComponent(slug)}">${escapeHtml(label)}</a>`
  ).join("");

  const marquee = document.getElementById("brand-marquee");
  if (marquee) {
    const items = [...BRAND_LOGOS, ...BRAND_LOGOS].map(([name, file]) =>
      `<span class="brand-chip"><img src="${IMAGE_BASE}brand/${file}" alt="${escapeHtml(name)}" class="brand-logo" loading="lazy" decoding="async"></span>`
    ).join("");
    marquee.innerHTML = `<div class="marquee-track">${items}${items}</div>`;
  }
}

// Frontpage displays ONLY main categories; stock sections aggregate their subcategories.
export function renderHomeCategories({ categories: categoryList = [], settings = {} }, items = [], { filtered = false, linkParams = "" } = {}) {
  const mains = (categoryList.length ? categoryList : getMains())
    .filter((c) => !c.parent_id && (!settings[c.slug] || settings[c.slug].show !== false));
  const quickBySlug = Object.fromEntries(quickCategories().map(([name, slug, href]) => [slug, { name, href }]));

  const qc = document.getElementById("quick-cats");
  if (qc) {
    const tiles = mains.map((c) => {
      const q = quickBySlug[c.slug];
      const photo = MAIN_PHOTOS[c.slug];
      const art = photo
        ? `<img src="${IMAGE_BASE}categories/${photo}.webp" alt="" class="quick-cat-img" loading="lazy" decoding="async">`
        : categoryArt(c.slug);
      return `<a class="quick-cat" href="${q?.href || categoryHref(c.slug)}" aria-label="${escapeHtml(c.name)}"><span class="quick-cat-art" data-cat="${escapeHtml(c.slug)}">${art}</span><span class="quick-cat-label">${escapeHtml(q?.name || c.name)}</span></a>`;
    });
    tiles.push(`<a class="quick-cat" href="/" aria-label="All categories"><span class="quick-cat-art" data-cat="all">${categoryArt("all")}</span><span class="quick-cat-label">All</span></a>`);
    qc.innerHTML = tiles.join("");
  }

  const groups = document.getElementById("category-groups");
  if (groups) {
    groups.innerHTML = `<div class="category-group">
      <h3>Shop by category</h3>
      <div class="category-grid">${mains.map((c) => `<a class="category-card" href="${categoryHref(c.slug)}">
        <span class="category-icon">${icon(MAIN_ICONS[c.slug] || "box", 20)}</span>
        <span><span class="category-name">${escapeHtml(c.name)}</span></span>
      </a>`).join("")}</div>
    </div>`;
  }

  const top = document.getElementById("stock-sections-top");
  const bottom = document.getElementById("stock-sections-bottom");
  const split = Math.min(3, mains.length);
  const section = (c) => {
    const cfg = settings[c.slug] || { count: 10 };
    const count = Math.min(24, Math.max(1, Math.round(Number(cfg.count) || 10)));
    const names = new Set(namesFor(c.slug));
    const matches = items.filter((i) => names.has(String(i.category || ""))).slice(0, count);
    return `<section id="stock-${escapeHtml(c.slug)}">
      <div class="section-head"><h2>${escapeHtml(c.name)}</h2><a class="section-link" href="/?category=${encodeURIComponent(c.slug)}${linkParams}">See all ${icon("chevronRight", 14)}</a></div>
      <div class="grid" data-stock="${escapeHtml(c.slug)}">${matches.length
        ? matches.map((i) => listingCard(i, { showCategory: false })).join("")
        : `<p class="muted" style="font-size:13px">${filtered ? "No matching items." : "More items coming soon."}</p>`}</div>
    </section>`;
  };
  if (top) top.innerHTML = mains.slice(0, split).map(section).join("");
  if (bottom) bottom.innerHTML = mains.slice(split).map(section).join("");
}

export function listingCard(item, { showCategory = true } = {}) {
  const esc = escapeHtml;
  const mainSlug = categorySlug(item.category);
  const art = categoryArt(mainSlug);
  const cover = item.thumb || item.images?.[0]?.url || item.images?.[0]?.thumb;
  const media = cover
    ? `<img src="${esc(cover)}" alt="${esc(item.title)}" loading="lazy" decoding="async">`
    : `<div class="media-placeholder" data-cat="${esc(mainSlug)}">${art}<span class="media-cat">${esc(item.title.slice(0, 28))}</span></div>`;
  const condition = ["New", "Like New", "Good Used", "For Parts / Repair"].includes(item.condition)
    ? item.condition : "Good Used";
  const location = [item.area, item.city].filter(Boolean).join(", ");
  return `<a class="card" href="/listing/${encodeURIComponent(item.slug)}">
    <div class="card-media">
      ${media}
      <span class="card-badge">${esc(condition)}</span>
    </div>
    <div class="card-body">
      <h3 class="card-title">${esc(item.title)}</h3>
      ${showCategory ? `<div class="card-category">${esc(item.category)}</div>` : ""}
      <div class="card-price">${esc(formatPrice(item.price))}</div>
      ${location ? `<div class="card-meta">${icon("pin", 12)}<span>${esc(location)}</span></div>` : ""}
      ${item.seller_name ? `<div class="card-seller">Listed by ${esc(item.seller_name)}</div>` : ""}
    </div>
  </a>`;
}
