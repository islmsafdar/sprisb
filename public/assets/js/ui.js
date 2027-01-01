// Shared UI helpers — reference-style cards, categories and static design chrome.
import { icon, categoryArt } from "./icons.js";

const IMAGE_BASE = new URL("../../assets/images/", import.meta.url).href;
const CATEGORY_PHOTOS = new Set([
  "air-conditioners", "refrigerators", "washing-machines", "kitchen-appliances",
  "led-tv", "laptops-computers", "mobiles-tablets", "cameras-gaming",
  "home-furniture", "office-furniture", "generators-ups-solar", "gym-fitness",
]);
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

export const categories = [
  { name: "Air Conditioners", slug: "air-conditioners", icon: "snowflake", group: "Home Appliances" },
  { name: "Refrigerators & Freezers", slug: "refrigerators", icon: "fridge", group: "Home Appliances" },
  { name: "Washing Machines", slug: "washing-machines", icon: "washer", group: "Home Appliances" },
  { name: "Kitchen Appliances", slug: "kitchen-appliances", icon: "box", group: "Home Appliances" },
  { name: "Water Dispensers & Coolers", slug: "water-dispensers", icon: "fridge", group: "Home Appliances" },
  { name: "Heaters & Geysers", slug: "heaters-geysers", icon: "bolt", group: "Home Appliances" },
  { name: "Fans & Air Coolers", slug: "fans-air-coolers", icon: "snowflake", group: "Home Appliances" },
  { name: "Vacuum Cleaners & Home Care", slug: "vacuum-cleaners", icon: "sparkles", group: "Home Appliances" },
  { name: "Sewing & Laundry Machines", slug: "sewing-machines", icon: "washer", group: "Home Appliances" },
  { name: "LED TVs & Entertainment", slug: "led-tv", icon: "tv", group: "Electronics & Computing" },
  { name: "Audio, Speakers & Home Theatre", slug: "audio-sound", icon: "box", group: "Electronics & Computing" },
  { name: "Laptops & Computers", slug: "laptops-computers", icon: "laptop", group: "Electronics & Computing" },
  { name: "Computer Accessories & Monitors", slug: "computer-accessories", icon: "laptop", group: "Electronics & Computing" },
  { name: "Printers, Scanners & Copiers", slug: "printers-scanners", icon: "box", group: "Electronics & Computing" },
  { name: "Mobiles & Tablets", slug: "mobiles-tablets", icon: "smartphone", group: "Electronics & Computing" },
  { name: "Cameras, Gaming & Gadgets", slug: "cameras-gaming", icon: "camera", group: "Electronics & Computing" },
  { name: "Networking & Smart Home", slug: "networking-smart-home", icon: "map", group: "Electronics & Computing" },
  { name: "CCTV & Security Systems", slug: "security-cameras", icon: "camera", group: "Electronics & Computing" },
  { name: "Home Furniture", slug: "home-furniture", icon: "sofa", group: "Furniture" },
  { name: "Sofas & Living Room", slug: "sofas-living-room", icon: "sofa", group: "Furniture" },
  { name: "Beds & Bedroom Furniture", slug: "beds-bedroom", icon: "home", group: "Furniture" },
  { name: "Dining Tables & Chairs", slug: "dining-furniture", icon: "box", group: "Furniture" },
  { name: "Wardrobes & Storage", slug: "wardrobes-storage", icon: "box", group: "Furniture" },
  { name: "Office Furniture", slug: "office-furniture", icon: "building", group: "Furniture" },
  { name: "Kids & Nursery Furniture", slug: "kids-furniture", icon: "home", group: "Furniture" },
  { name: "Generators, UPS & Solar", slug: "generators-ups-solar", icon: "bolt", group: "Power, Tools & Machinery" },
  { name: "Power Tools & Hardware", slug: "power-tools-hardware", icon: "wrench", group: "Power, Tools & Machinery" },
  { name: "Shop & Restaurant Equipment", slug: "shop-restaurant-equipment", icon: "box", group: "Power, Tools & Machinery" },
  { name: "Industrial & Commercial Machinery", slug: "industrial-equipment", icon: "wrench", group: "Power, Tools & Machinery" },
  { name: "Gym & Fitness Equipment", slug: "gym-fitness", icon: "dumbbell", group: "Lifestyle & Other" },
  { name: "Bikes, Scooters & E-Bikes", slug: "bikes-scooters", icon: "truck", group: "Lifestyle & Other" },
  { name: "Home Decor & Lighting", slug: "home-decor-lighting", icon: "sparkles", group: "Lifestyle & Other" },
  { name: "Kitchenware & Crockery", slug: "kitchenware-crockery", icon: "box", group: "Lifestyle & Other" },
  { name: "Baby & Kids Items", slug: "baby-kids-items", icon: "heart", group: "Lifestyle & Other" },
  { name: "Books, Music & Hobbies", slug: "books-music-hobbies", icon: "book", group: "Lifestyle & Other" },
  { name: "Musical Instruments", slug: "musical-instruments", icon: "star", group: "Lifestyle & Other" },
  { name: "Medical & Mobility Equipment", slug: "medical-mobility", icon: "shield", group: "Lifestyle & Other" },
  { name: "Garden & Outdoor", slug: "garden-outdoor", icon: "home", group: "Lifestyle & Other" },
  { name: "Miscellaneous & Other Items", slug: "miscellaneous", icon: "box", group: "Lifestyle & Other" },
];

export const quickCategories = [
  ["ACs", "air-conditioners", "/buy/air-conditioners"],
  ["Fridges", "refrigerators", "/buy/refrigerators"],
  ["Washers", "washing-machines", "/buy/washing-machines"],
  ["Kitchen", "kitchen-appliances", "/buy/kitchen-appliances"],
  ["TVs", "led-tv", "/buy/led-tv"],
  ["Laptops", "laptops-computers", "/buy/laptops-computers"],
  ["Mobiles", "mobiles-tablets", "/buy/mobiles-tablets"],
  ["Gaming", "cameras-gaming", "/buy/cameras-gaming"],
  ["Furniture", "home-furniture", "/buy/home-furniture"],
  ["Office", "office-furniture", "/buy/office-furniture"],
  ["Power", "generators-ups-solar", "/buy/generators-ups-solar"],
  ["Fitness", "gym-fitness", "/buy/gym-fitness"],
  ["All", "all", "/buy"],
];

export const filterChips = [
  ["All products", ""], ["New", "condition=New"], ["Like New", "condition=Like New"],
  ["Good Used", "condition=Good Used"], ["Under Rs 10,000", "max=10000"], ["Under Rs 25,000", "max=25000"],
];

export const sellChips = [
  ["ACs", "air-conditioners"], ["Fridges", "refrigerators"], ["Washers", "washing-machines"],
  ["Kitchen", "kitchen-appliances"], ["TVs", "led-tv"], ["Laptops", "laptops-computers"],
  ["Mobiles", "mobiles-tablets"], ["Gaming", "cameras-gaming"], ["Furniture", "home-furniture"],
  ["Office", "office-furniture"], ["Power", "generators-ups-solar"], ["Fitness", "gym-fitness"],
  ["Whole house", "bulk-house-clearance"], ["Whole office", "bulk-office-clearance"],
];

export function categoryIcon(name) {
  return categories.find((c) => c.name.toLowerCase() === String(name || "").toLowerCase())?.icon || "box";
}

export function categorySlug(name) {
  return categories.find((c) => c.name.toLowerCase() === String(name || "").toLowerCase())?.slug || "all";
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
    `<a class="chip ${q ? "" : "active"}" href="/buy${q ? "?" + q : ""}">${escapeHtml(label)}</a>`
  ).join("");

  const trust = document.querySelector(".trust-strip");
  if (trust) trust.innerHTML = [
    ["clock", "Same-day delivery", "Quick local handover"],
    ["truck", "Free pickup", "Across the twin cities"],
    ["tag", "Cash on collection", "Paid on the spot"],
    ["shield", "15 days checking", "On eligible used appliances"],
  ].map(([ic, title, sub]) => `<div class="trust-item">${icon(ic, 20)}<span><strong>${title}</strong><span>${sub}</span></span></div>`).join("");

  const sellItems = document.getElementById("sell-chips");
  if (sellItems) sellItems.innerHTML = sellChips.map(([label, slug]) =>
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

export function renderHomeCategories({ categories: categoryList = [], settings = {} }, items = [], { filtered = false, linkParams = "" } = {}) {
  const enabled = categoryList.filter((c) => !settings[c.slug] || settings[c.slug].show !== false);
  const quickBySlug = Object.fromEntries(quickCategories.map(([name, slug, href]) => [slug, { name, href }]));
  const uiMeta = (c) =>
    categories.find((x) => x.slug === c.slug) ||
    categories.find((x) => x.name.toLowerCase() === String(c.name || "").toLowerCase());
  const canonicalSlug = (c) => uiMeta(c)?.slug || c.slug;

  const qc = document.getElementById("quick-cats");
  if (qc) {
    const tiles = enabled.map((c) => {
      const slug = canonicalSlug(c);
      const q = quickBySlug[slug];
      const art = CATEGORY_PHOTOS.has(slug)
        ? `<img src="${IMAGE_BASE}categories/${slug}.webp" alt="" class="quick-cat-img" loading="lazy" decoding="async">`
        : categoryArt(slug);
      return `<a class="quick-cat" href="${q?.href || `/buy/${encodeURIComponent(slug)}`}" aria-label="${escapeHtml(c.name)}"><span class="quick-cat-art" data-cat="${escapeHtml(slug)}">${art}</span><span class="quick-cat-label">${escapeHtml(q?.name || c.name)}</span></a>`;
    });
    tiles.push(`<a class="quick-cat" href="/buy" aria-label="All categories"><span class="quick-cat-art" data-cat="all">${categoryArt("all")}</span><span class="quick-cat-label">All</span></a>`);
    qc.innerHTML = tiles.join("");
  }

  const groups = document.getElementById("category-groups");
  if (groups) {
    const byGroup = {};
    for (const c of enabled) {
      const group = uiMeta(c)?.group || "Browse by category";
      (byGroup[group] ||= []).push(c);
    }
    groups.innerHTML = Object.entries(byGroup).map(([group, list]) => `
      <div class="category-group">
        <h3>${escapeHtml(group)}</h3>
        <div class="category-grid">
          ${list.map((c) => `<a class="category-card" href="/buy/${encodeURIComponent(canonicalSlug(c))}">
            <span class="category-icon">${icon(uiMeta(c)?.icon || "box", 20)}</span>
            <span><span class="category-name">${escapeHtml(c.name)}</span></span>
          </a>`).join("")}
        </div>
      </div>`).join("");
  }

  const top = document.getElementById("stock-sections-top");
  const bottom = document.getElementById("stock-sections-bottom");
  const split = Math.min(3, enabled.length);
  const section = (c) => {
    const cfg = settings[c.slug] || { count: 10 };
    const count = Math.min(24, Math.max(1, Math.round(Number(cfg.count) || 10)));
    const matches = items.filter((i) => String(i.category || "").toLowerCase() === String(c.name || "").toLowerCase()).slice(0, count);
    return `<section id="stock-${escapeHtml(c.slug)}">
      <div class="section-head"><h2>${escapeHtml(c.name)}</h2><a class="section-link" href="/buy?category=${encodeURIComponent(c.name)}${linkParams}">See all ${icon("chevronRight", 14)}</a></div>
      <div class="grid" data-stock="${escapeHtml(c.name)}">${matches.length
        ? matches.map((i) => listingCard(i, { showCategory: false })).join("")
        : `<p class="muted" style="font-size:13px">${filtered ? "No matching items." : "More items coming soon."}</p>`}</div>
    </section>`;
  };
  if (top) top.innerHTML = enabled.slice(0, split).map(section).join("");
  if (bottom) bottom.innerHTML = enabled.slice(split).map(section).join("");
}

export function listingCard(item, { showCategory = true } = {}) {
  const esc = escapeHtml;
  const art = categoryArt(categorySlug(item.category));
  const cover = item.thumb || item.images?.[0]?.url || item.images?.[0]?.thumb;
  const media = cover
    ? `<img src="${esc(cover)}" alt="${esc(item.title)}" loading="lazy" decoding="async">`
    : `<div class="media-placeholder" data-cat="${esc(categorySlug(item.category))}">${art}<span class="media-cat">${esc(item.title.slice(0, 28))}</span></div>`;
  const condition = ["New", "Like New", "Good Used", "For Parts / Repair"].includes(item.condition)
    ? item.condition : item.condition === "Used" ? "Good Used" : "Good Used";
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
