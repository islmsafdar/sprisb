// Category catalog injected by the Worker from D1 (#catalog-data).
// Single source of truth for main/sub category hierarchy on the client.

const ALIASES = {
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

const DATA = (() => {
  try {
    const el = document.getElementById("catalog-data");
    const parsed = el ? JSON.parse(el.textContent) : {};
    const all = Array.isArray(parsed.all) ? parsed.all : [];
    const bySlug = Object.fromEntries(all.map((c) => [String(c.slug).toLowerCase(), c]));
    const byName = Object.fromEntries(all.map((c) => [String(c.name).toLowerCase(), c]));
    const mains = all.filter((c) => !c.parent_id);
    const subs = all.filter((c) => c.parent_id);
    const children = {};
    for (const c of subs) (children[c.parent_id] ||= []).push(c);
    const tree = Object.fromEntries(mains.map((m) => [m.slug, (children[m.id] || []).map((s) => s.slug)]));
    return { all, mains, subs, bySlug, byName, tree };
  } catch { return { all: [], mains: [], subs: [], bySlug: {}, byName: {}, tree: {} }; }
})();

export const catalog = DATA;
export const getMains = () => DATA.mains;
export const getSubs = () => DATA.subs;
export const getAllCategories = () => DATA.all;

export function resolveSlug(value) {
  const term = String(value || "").trim().toLowerCase();
  if (!term) return "";
  if (ALIASES[term] && DATA.bySlug[ALIASES[term]]) return DATA.bySlug[ALIASES[term]].slug;
  if (DATA.bySlug[term]) return DATA.bySlug[term].slug;
  if (DATA.byName[term]) return DATA.byName[term].slug;
  const fuzzy = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return DATA.all.find((c) => fuzzy(c.name) === term)?.slug || "";
}

export function catBySlug(slug) {
  const key = resolveSlug(slug);
  return key ? DATA.bySlug[key] : null;
}

export function catByName(name) {
  return DATA.byName[String(name || "").toLowerCase()] || null;
}

export function isMain(cat) {
  return Boolean(cat && !cat.parent_id);
}

export function childrenOf(mainSlug) {
  return (DATA.tree[mainSlug] || []).map((s) => DATA.bySlug[s]).filter(Boolean);
}

export function mainOf(value) {
  const slug = resolveSlug(value);
  if (!slug) return null;
  const cat = DATA.bySlug[slug];
  if (!cat.parent_id) return cat;
  return DATA.all.find((c) => c.id === cat.parent_id) || null;
}

// All category names covered by a main category (main + its subcategories),
// or the single name when given a subcategory.
export function namesFor(value) {
  const slug = resolveSlug(value);
  if (!slug) return [];
  const cat = DATA.bySlug[slug];
  if (!cat.parent_id) return [cat.name, ...childrenOf(cat.slug).map((c) => c.name)];
  return [cat.name];
}

export function mainNameFor(categoryName) {
  return mainOf(categoryName)?.name || categoryName || "";
}

export function categoryHref(value) {
  const slug = resolveSlug(value);
  return slug ? `/buy/${encodeURIComponent(slug)}` : "/";
}
