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
  { name: "Air Conditioners", slug: "air-conditioners", icon: "snowflake", group: "Home Appliances", count: "15 in stock" },
  { name: "Refrigerators & Freezers", slug: "refrigerators", icon: "fridge", group: "Home Appliances", count: "66 in stock" },
  { name: "Washing Machines", slug: "washing-machines", icon: "washer", group: "Home Appliances", count: "36 in stock" },
  { name: "Kitchen Appliances", slug: "kitchen-appliances", icon: "box", group: "Home Appliances", count: "35 in stock" },
  { name: "Water Dispensers & Coolers", slug: "water-dispensers", icon: "fridge", group: "Home Appliances", count: "2 in stock" },
  { name: "Heaters & Geysers", slug: "heaters-geysers", icon: "bolt", group: "Home Appliances", count: "16 in stock" },
  { name: "Fans & Air Coolers", slug: "fans-air-coolers", icon: "snowflake", group: "Home Appliances", count: "9 in stock" },
  { name: "Vacuum Cleaners & Home Care", slug: "vacuum-cleaners", icon: "sparkles", group: "Home Appliances", count: "2 in stock" },
  { name: "Sewing & Laundry Machines", slug: "sewing-machines", icon: "washer", group: "Home Appliances", count: "1 in stock" },
  { name: "LED TVs & Entertainment", slug: "led-tv", icon: "tv", group: "Electronics & Computing", count: "25 in stock" },
  { name: "Audio, Speakers & Home Theatre", slug: "audio-sound", icon: "box", group: "Electronics & Computing", count: "10 in stock" },
  { name: "Laptops & Computers", slug: "laptops-computers", icon: "laptop", group: "Electronics & Computing", count: "65 in stock" },
  { name: "Computer Accessories & Monitors", slug: "computer-accessories", icon: "laptop", group: "Electronics & Computing", count: "2 in stock" },
  { name: "Printers, Scanners & Copiers", slug: "printers-scanners", icon: "box", group: "Electronics & Computing", count: "6 in stock" },
  { name: "Mobiles & Tablets", slug: "mobiles-tablets", icon: "smartphone", group: "Electronics & Computing", count: "15 in stock" },
  { name: "Cameras, Gaming & Gadgets", slug: "cameras-gaming", icon: "camera", group: "Electronics & Computing", count: "11 in stock" },
  { name: "Networking & Smart Home", slug: "networking-smart-home", icon: "map", group: "Electronics & Computing", count: "5 in stock" },
  { name: "CCTV & Security Systems", slug: "security-cameras", icon: "camera", group: "Electronics & Computing", count: "2 in stock" },
  { name: "Home Furniture", slug: "home-furniture", icon: "sofa", group: "Furniture", count: "82 in stock" },
  { name: "Sofas & Living Room", slug: "sofas-living-room", icon: "sofa", group: "Furniture", count: "54 in stock" },
  { name: "Beds & Bedroom Furniture", slug: "beds-bedroom", icon: "home", group: "Furniture", count: "42 in stock" },
  { name: "Dining Tables & Chairs", slug: "dining-furniture", icon: "box", group: "Furniture", count: "19 in stock" },
  { name: "Wardrobes & Storage", slug: "wardrobes-storage", icon: "box", group: "Furniture", count: "5 in stock" },
  { name: "Office Furniture", slug: "office-furniture", icon: "building", group: "Furniture", count: "13 in stock" },
  { name: "Kids & Nursery Furniture", slug: "kids-furniture", icon: "home", group: "Furniture", count: "10 in stock" },
  { name: "Generators, UPS & Solar", slug: "generators-ups-solar", icon: "bolt", group: "Power, Tools & Machinery", count: "7 in stock" },
  { name: "Power Tools & Hardware", slug: "power-tools-hardware", icon: "wrench", group: "Power, Tools & Machinery", count: "4 in stock" },
  { name: "Shop & Restaurant Equipment", slug: "shop-restaurant-equipment", icon: "box", group: "Power, Tools & Machinery", count: "2 in stock" },
  { name: "Industrial & Commercial Machinery", slug: "industrial-equipment", icon: "wrench", group: "Power, Tools & Machinery", count: "6 in stock" },
  { name: "Gym & Fitness Equipment", slug: "gym-fitness", icon: "dumbbell", group: "Lifestyle & Other", count: "12 in stock" },
  { name: "Bikes, Scooters & E-Bikes", slug: "bikes-scooters", icon: "truck", group: "Lifestyle & Other", count: "15 in stock" },
  { name: "Home Decor & Lighting", slug: "home-decor-lighting", icon: "sparkles", group: "Lifestyle & Other", count: "3 in stock" },
  { name: "Kitchenware & Crockery", slug: "kitchenware-crockery", icon: "box", group: "Lifestyle & Other", count: "5 in stock" },
  { name: "Baby & Kids Items", slug: "baby-kids-items", icon: "heart", group: "Lifestyle & Other", count: "7 in stock" },
  { name: "Books, Music & Hobbies", slug: "books-music-hobbies", icon: "book", group: "Lifestyle & Other", count: "2 in stock" },
  { name: "Musical Instruments", slug: "musical-instruments", icon: "star", group: "Lifestyle & Other", count: "5 in stock" },
  { name: "Medical & Mobility Equipment", slug: "medical-mobility", icon: "shield", group: "Lifestyle & Other", count: "2 in stock" },
  { name: "Garden & Outdoor", slug: "garden-outdoor", icon: "home", group: "Lifestyle & Other", count: "3 in stock" },
  { name: "Miscellaneous & Other Items", slug: "miscellaneous", icon: "box", group: "Lifestyle & Other", count: "34 in stock" },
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
  const qc = document.getElementById("quick-cats");
  if (qc) qc.innerHTML = quickCategories.map(([name, slug, href]) =>
    `<a class="quick-cat" href="${href}" aria-label="${escapeHtml(name)}"><span class="quick-cat-art" data-cat="${slug}">${CATEGORY_PHOTOS.has(slug) ? `<img src="${IMAGE_BASE}categories/${slug}.webp" alt="" class="quick-cat-img" loading="lazy" decoding="async">` : categoryArt(slug)}</span><span class="quick-cat-label">${name}</span></a>`
  ).join("");

  const chips = document.getElementById("filter-chips");
  if (chips) chips.innerHTML = filterChips.map(([label, q]) =>
    `<a class="chip ${q ? "" : "active"}" href="/buy${q ? "?" + q : ""}">${escapeHtml(label)}</a>`
  ).join("");

  const groups = document.getElementById("category-groups");
  if (groups) {
    const byGroup = {};
    for (const c of categories) (byGroup[c.group] ||= []).push(c);
    groups.innerHTML = Object.entries(byGroup).map(([group, list]) => `
      <div class="category-group">
        <h3>${escapeHtml(group)}</h3>
        <div class="category-grid">
          ${list.map((c) => `<a class="category-card" href="/buy/${encodeURIComponent(c.slug)}">
            <span class="category-icon">${icon(c.icon, 20)}</span>
            <span><span class="category-name">${escapeHtml(c.name)}</span><span class="category-count">${escapeHtml(c.count)}</span></span>
          </a>`).join("")}
        </div>
      </div>`).join("");
  }

  const trust = document.querySelector(".trust-strip");
  if (trust) trust.innerHTML = [
    ["clock", "Same-day quote", "Price range on WhatsApp"],
    ["truck", "Free pickup", "Across the twin cities"],
    ["tag", "Cash on collection", "Paid on the spot"],
    ["shield", "15-day checking", "On eligible used appliances"],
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
      <button type="button" class="card-fav" aria-label="Save">${icon("heart", 18)}</button>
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

// Favourite toggle without navigating to the listing (delegated once for dynamically rendered cards).
if (!window.__cardFavBound) {
  window.__cardFavBound = true;
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".card-fav");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const saved = btn.getAttribute("aria-pressed") === "true";
    btn.setAttribute("aria-pressed", String(!saved));
    btn.setAttribute("aria-label", saved ? "Save" : "Saved");
  });
}
