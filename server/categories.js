// Canonical category hierarchy: 5 main categories with nested subcategories.
// Stored in D1 (`categories.parent_id`) and injected into HTML as #catalog-data.

export const MAIN_CATEGORIES = [
  ["Home Appliances", "home-appliances", "air-conditioners"],
  ["Electronics & Computing", "electronics-computing", "led-tv"],
  ["Furniture", "furniture", "home-furniture"],
  ["Power, Tools & Machinery", "power-tools-machinery", "generators-ups-solar"],
  ["Lifestyle & Other", "lifestyle-other", "gym-fitness"],
];

// [name, slug, parentSlug, icon]
export const SUBCATEGORIES = [
  ["Air Conditioners", "air-conditioners", "home-appliances", "snowflake"],
  ["Refrigerators & Freezers", "refrigerators", "home-appliances", "fridge"],
  ["Washing Machines", "washing-machines", "home-appliances", "washer"],
  ["Kitchen Appliances", "kitchen-appliances", "home-appliances", "box"],
  ["Water Dispensers & Coolers", "water-dispensers", "home-appliances", "fridge"],
  ["Heaters & Geysers", "heaters-geysers", "home-appliances", "bolt"],
  ["Fans & Air Coolers", "fans-air-coolers", "home-appliances", "snowflake"],
  ["Vacuum Cleaners & Home Care", "vacuum-cleaners", "home-appliances", "sparkles"],
  ["Sewing & Laundry Machines", "sewing-machines", "home-appliances", "washer"],
  ["LED TVs & Entertainment", "led-tv", "electronics-computing", "tv"],
  ["Audio, Speakers & Home Theatre", "audio-sound", "electronics-computing", "box"],
  ["Laptops & Computers", "laptops-computers", "electronics-computing", "laptop"],
  ["Computer Accessories & Monitors", "computer-accessories", "electronics-computing", "laptop"],
  ["Printers, Scanners & Copiers", "printers-scanners", "electronics-computing", "box"],
  ["Mobiles & Tablets", "mobiles-tablets", "electronics-computing", "smartphone"],
  ["Cameras, Gaming & Gadgets", "cameras-gaming", "electronics-computing", "camera"],
  ["Networking & Smart Home", "networking-smart-home", "electronics-computing", "map"],
  ["CCTV & Security Systems", "security-cameras", "electronics-computing", "camera"],
  ["Home Furniture", "home-furniture", "furniture", "sofa"],
  ["Sofas & Living Room", "sofas-living-room", "furniture", "sofa"],
  ["Beds & Bedroom Furniture", "beds-bedroom", "furniture", "home"],
  ["Dining Tables & Chairs", "dining-furniture", "furniture", "box"],
  ["Wardrobes & Storage", "wardrobes-storage", "furniture", "box"],
  ["Office Furniture", "office-furniture", "furniture", "building"],
  ["Kids & Nursery Furniture", "kids-furniture", "furniture", "home"],
  ["Generators, UPS & Solar", "generators-ups-solar", "power-tools-machinery", "bolt"],
  ["Power Tools & Hardware", "power-tools-hardware", "power-tools-machinery", "wrench"],
  ["Shop & Restaurant Equipment", "shop-restaurant-equipment", "power-tools-machinery", "box"],
  ["Industrial & Commercial Machinery", "industrial-equipment", "power-tools-machinery", "wrench"],
  ["Gym & Fitness Equipment", "gym-fitness", "lifestyle-other", "dumbbell"],
  ["Bikes, Scooters & E-Bikes", "bikes-scooters", "lifestyle-other", "truck"],
  ["Home Decor & Lighting", "home-decor-lighting", "lifestyle-other", "sparkles"],
  ["Kitchenware & Crockery", "kitchenware-crockery", "lifestyle-other", "box"],
  ["Baby & Kids Items", "baby-kids-items", "lifestyle-other", "heart"],
  ["Books, Music & Hobbies", "books-music-hobbies", "lifestyle-other", "book"],
  ["Musical Instruments", "musical-instruments", "lifestyle-other", "star"],
  ["Medical & Mobility Equipment", "medical-mobility", "lifestyle-other", "shield"],
  ["Garden & Outdoor", "garden-outdoor", "lifestyle-other", "home"],
  ["Miscellaneous & Other Items", "miscellaneous", "lifestyle-other", "box"],
];

export const MAIN_ICONS = Object.fromEntries(MAIN_CATEGORIES.map(([name, slug, art]) => [slug, { name, icon: art }]));
export const SUB_ICONS = Object.fromEntries(SUBCATEGORIES.map(([name, slug, parent, icon]) => [slug, { name, parent, icon }]));

// Legacy slug aliases so older links keep working.
export const CATEGORY_ALIASES = {
  ac: "air-conditioners", acs: "air-conditioners", fridge: "refrigerators", fridges: "refrigerators",
  washers: "washing-machines", kitchen: "kitchen-appliances", led: "led-tv", "led-tvs": "led-tv",
  tvs: "led-tv", tv: "led-tv", laptops: "laptops-computers", mobiles: "mobiles-tablets",
  gaming: "cameras-gaming", cameras: "cameras-gaming", furniture: "home-furniture",
  office: "office-furniture", power: "generators-ups-solar", fitness: "gym-fitness",
  gym: "gym-fitness", "baby-kids": "baby-kids-items", "books-stationery": "books-music-hobbies",
  clothing: "miscellaneous", pets: "miscellaneous", "building-materials": "power-tools-hardware",
  appliances: "home-appliances", electronics: "electronics-computing",
  "power-tools": "power-tools-machinery", lifestyle: "lifestyle-other",
};

export async function getCategoryRows(env) {
  await ensureCategoryColumn(env);
  const { results } = await env.DB.prepare(
    "SELECT id, name, slug, parent_id, sort_order FROM categories ORDER BY sort_order, name"
  ).all();
  return results || [];
}

export async function ensureCategoryColumn(env) {
  if (!ensureCategoryColumn.ok) {
    try {
      await env.DB.prepare("ALTER TABLE categories ADD COLUMN parent_id INTEGER").run();
    } catch { /* column already exists */ }
    ensureCategoryColumn.ok = true;
  }
}

export function buildCatalog(rows) {
  const all = rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, parent_id: r.parent_id ?? null }));
  const bySlug = Object.fromEntries(all.map((c) => [c.slug.toLowerCase(), c]));
  const byName = Object.fromEntries(all.map((c) => [c.name.toLowerCase(), c]));
  const mains = all.filter((c) => !c.parent_id);
  const subs = all.filter((c) => c.parent_id);
  const children = {};
  for (const c of subs) (children[c.parent_id] ||= []).push(c);
  const tree = Object.fromEntries(mains.map((m) => [m.slug, (children[m.id] || []).map((s) => s.slug)]));
  return { all, mains, subs, tree, bySlug, byName };
}

export async function getCategoryCatalog(env) {
  return buildCatalog(await getCategoryRows(env));
}

export function resolveCategorySlug(catalog, value) {
  const term = String(value || "").trim().toLowerCase();
  if (!term) return "";
  const alias = CATEGORY_ALIASES[term];
  if (alias && catalog.bySlug[alias]) return catalog.bySlug[alias].slug;
  if (catalog.bySlug[term]) return catalog.bySlug[term].slug;
  if (catalog.byName[term]) return catalog.byName[term].slug;
  const fuzzy = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const found = catalog.all.find((c) => fuzzy(c.name) === term);
  if (found) return found.slug;
  return "";
}

// Returns all category names that belong to the given main or sub category.
export function categoryNames(catalog, value) {
  const slug = resolveCategorySlug(catalog, value);
  if (!slug) return [];
  const cat = catalog.bySlug[slug];
  if (!cat.parent_id) {
    const childNames = (catalog.tree[slug] || []).map((s) => catalog.bySlug[s]?.name).filter(Boolean);
    return [cat.name, ...childNames];
  }
  return [cat.name];
}

export function mainSlugForCategory(catalog, slugOrName) {
  const slug = resolveCategorySlug(catalog, slugOrName);
  if (!slug) return "";
  const cat = catalog.bySlug[slug];
  if (!cat.parent_id) return cat.slug;
  const parent = catalog.all.find((c) => c.id === cat.parent_id);
  return parent?.slug || "";
}
