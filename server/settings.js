// Admin-editable site settings (ticker, categories, site identity, page SEO) stored in D1.
import { json } from "./http.js";
import { requireAdmin } from "./auth.js";
import { COVERAGE_AREAS } from "../public/assets/js/areas.js";

// Legacy placeholders/numbers are migrated dynamically at render time so old saved
// settings and ticker lines follow the admin's current branding and contact details.
const LEGACY_BRAND = "Company" + "Name";
const LEGACY_PHONE = "0304 " + "3536659";
const LEGACY_WA = "9230" + "43536659";
const HELP_MESSAGE = "Assalam o Alaikum! I have a question.";
const SELL_MESSAGE = "Assalam o Alaikum! I want to sell an item to you. Can you give me a price?";

export const DEFAULT_TICKER_LINES = [
  "Free pickup across {{serviceArea}}",
  "Same-day cash offers",
  "15-day checking warranty on eligible stock",
  "Free ad posting — no account needed",
  "New stock added daily",
  "Call or WhatsApp {{contactPhone}}",
];

const TICKER_KEY = "ticker_lines";
const CATEGORY_SETTINGS_KEY = "category_settings";
const SITE_SETTINGS_KEY = "site_settings";
const PAGE_SETTINGS_KEY = "page_settings";
const AREAS_KEY = "areas";
export const DEFAULT_CATEGORY_COUNT = 10;
const MAX_CATEGORY_COUNT = 24;
const MAX_LINES = 12;
const MAX_LINE_LENGTH = 140;

export const DEFAULT_SITE_SETTINGS = {
  siteName: "Local Used Goods",
  tagline: "Buy · Sell · Free pickup",
  contactPhone: "",
  hours: "9 AM – 9 PM, seven days a week",
  pickupArea: "Free local pickup and delivery",
  footerTagline: "We buy your used goods for cash and sell quality used & new goods.",
  whatsappMessage: HELP_MESSAGE,
};

const SITE_FIELDS = Object.keys(DEFAULT_SITE_SETTINGS);

export const PAGE_LIST = [
  ["/", "Home"],
  ["/sell", "Sell to us"],
  ["/request", "Request a specific item"],
  ["/prices", "Price guides"],
  ["/warranty-policy", "15-day checking warranty"],
  ["/reviews", "Customer reviews"],
  ["/how-it-works", "How buying works"],
  ["/locations", "Areas we cover"],
  ["/locations/islamabad", "Islamabad"],
  ["/locations/rawalpindi", "Rawalpindi"],
  ["/about", "About us"],
  ["/guides", "Guides"],
  ["/blog", "Blog"],
  ["/case-studies", "Case studies"],
  ["/faq", "FAQ"],
  ["/contact", "Contact"],
  ["/terms", "Terms"],
  ["/privacy", "Privacy policy"],
  ["/llms.txt", "AI summary (llms.txt)"],
  ["/llms-full.txt", "Full reference (llms-full.txt)"],
];

export const PAGE_PATH_SET = new Set(PAGE_LIST.map(([p]) => p));
const PAGE_FIELDS = ["title", "description", "tags", "image", "footerLabel"];
const cleanText = (v, max = 300) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function normalizeSiteSettings(incoming) {
  const out = {};
  for (const key of SITE_FIELDS) {
    const value = cleanText(incoming?.[key], 160);
    out[key] = value || DEFAULT_SITE_SETTINGS[key];
  }
  let digits = out.contactPhone.replace(/\D/g, "");
  if (digits.startsWith("03") && digits.length === 11) digits = "92" + digits.slice(1);
  if (digits.length < 7 || digits.length > 15) digits = "";
  const serviceArea = out.pickupArea.replace(/^free\s+(?:doorstep\s+)?pickup\s+(?:across|in|within|for)\s+/i, "").trim() || out.pickupArea;
  const waUrl = (text) => digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : "/contact";
  return {
    ...out,
    phoneIntl: digits ? "+" + digits : "",
    whatsappDigits: digits,
    serviceArea,
    waUrl: waUrl(out.whatsappMessage),
    waHelpUrl: waUrl(HELP_MESSAGE),
    waSellUrl: waUrl(SELL_MESSAGE),
  };
}

// Replace admin-controlled placeholders (and legacy hardcoded values) in any text.
export function interpolateSite(value, settings) {
  const s = settings || normalizeSiteSettings({});
  const map = {
    siteName: s.siteName,
    tagline: s.tagline,
    contactPhone: s.contactPhone,
    phoneIntl: s.phoneIntl,
    whatsappDigits: s.whatsappDigits,
    whatsappMessage: s.whatsappMessage,
    hours: s.hours,
    pickupArea: s.pickupArea,
    serviceArea: s.serviceArea,
    footerTagline: s.footerTagline,
    waUrl: s.waUrl,
    waHelpUrl: s.waHelpUrl,
    waSellUrl: s.waSellUrl,
  };
  let text = String(value ?? "").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (m, k) =>
    k in map ? String(map[k] ?? "") : m
  );
  text = text.split(LEGACY_BRAND).join(s.siteName);
  if (s.contactPhone) {
    text = text.split(LEGACY_PHONE).join(s.contactPhone);
    text = text.split(LEGACY_PHONE.replace(" ", "")).join(s.contactPhone);
  }
  if (s.whatsappDigits) {
    text = text.split(LEGACY_WA).join(s.whatsappDigits);
    text = text.split("+" + LEGACY_WA).join(s.phoneIntl);
  }
  return text;
}

export function normalizePageSettings(incoming) {
  const src = incoming && typeof incoming === "object" ? incoming : {};
  const pages = {};
  for (const [path] of PAGE_LIST) {
    const entry = src.pages?.[path] || {};
    pages[path] = Object.fromEntries(PAGE_FIELDS.map((k) => [k, cleanText(entry[k], k === "description" ? 400 : 300)]));
  }
  const footer = {};
  for (const [key, val] of Object.entries(src.footer || {})) {
    if (typeof key !== "string" || key.length > 200) continue;
    if (val && typeof val === "object") {
      footer[key] = { show: val.show !== false, label: cleanText(val.label, 80) };
    } else if (typeof val === "boolean") {
      footer[key] = { show: val, label: "" };
    }
  }
  return { pages, footer };
}

// Keep the "Custom footer link label" field of Update Pages and the footer link
// manager in sync so either editor reflects the same label everywhere.
function syncPageFooterLabels(next, prev) {
  const prevPages = prev?.pages || {};
  const prevFooter = prev?.footer || {};
  for (const [path, cfg] of Object.entries(next.pages)) {
    if (cfg.footerLabel === (prevPages[path]?.footerLabel || "")) continue;
    for (const [key, f] of Object.entries(next.footer)) {
      const href = key.slice(key.lastIndexOf("|") + 1);
      if (href === path) next.footer[key] = { ...f, label: cfg.footerLabel };
    }
  }
  for (const [key, f] of Object.entries(next.footer)) {
    if (f.label === (prevFooter[key]?.label || "")) continue;
    const href = key.slice(key.lastIndexOf("|") + 1);
    if (href in next.pages) next.pages[href].footerLabel = f.label;
  }
}

const checkedDbs = new WeakMap();
let settingsEnsured = false;

function clampCount(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(MAX_CATEGORY_COUNT, Math.max(1, n)) : DEFAULT_CATEGORY_COUNT;
}

async function readSetting(env, key, fallback) {
  await ensureSettings(env);
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first();
  try { return row?.value ? JSON.parse(row.value) : fallback; } catch { return fallback; }
}

async function writeSetting(env, key, value) {
  await ensureSettings(env);
  await env.DB.prepare(
    "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
  ).bind(key, JSON.stringify(value)).run();
}

export function normalizeTickerLines(value) {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(/\r?\n/) : [];
  const lines = raw
    .map((s) => String(s ?? "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, MAX_LINES)
    .map((s) => s.slice(0, MAX_LINE_LENGTH));
  return lines.length ? lines : DEFAULT_TICKER_LINES.slice();
}

export async function ensureSettings(env) {
  // A Worker isolate talks to one D1 database; avoid repeating CREATE TABLE IF NOT EXISTS
  // even when the D1 binding exposes a fresh proxy object on each request.
  if (settingsEnsured || checkedDbs.has(env.DB)) return;
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))"
  ).run();
  await env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)")
    .bind(TICKER_KEY, JSON.stringify(DEFAULT_TICKER_LINES)).run();
  checkedDbs.set(env.DB, true);
  settingsEnsured = true;
}

// Returns the raw ticker lines (for the admin editor).
export async function getRawTickerLines(env) {
  await ensureSettings(env);
  const saved = await readSetting(env, TICKER_KEY, null);
  return Array.isArray(saved) && saved.length ? normalizeTickerLines(saved) : DEFAULT_TICKER_LINES.slice();
}

// Returns ticker lines with site placeholders resolved for public display.
export async function getTickerLines(env) {
  const site = await getSiteSettings(env);
  return (await getRawTickerLines(env)).map((line) => interpolateSite(line, site));
}

export async function saveTickerLines(env, value) {
  await ensureSettings(env);
  const lines = normalizeTickerLines(value);
  await writeSetting(env, TICKER_KEY, lines);
  return lines;
}

export async function getCategorySettings(env) {
  await ensureSettings(env);
  const [{ results: rows }, saved] = await Promise.all([
    env.DB.prepare("SELECT id, name, slug, parent_id FROM categories ORDER BY sort_order, name").all(),
    readSetting(env, CATEGORY_SETTINGS_KEY, {}),
  ]);
  const categories = (rows || []).filter((c) => !c.parent_id);
  const settings = {};
  for (const c of categories) {
    const entry = saved?.[c.slug] || {};
    settings[c.slug] = {
      name: c.name,
      show: entry.show !== false,
      count: clampCount(entry.count ?? DEFAULT_CATEGORY_COUNT),
    };
  }
  return { categories, settings, allCategories: rows || [] };
}

export async function saveCategorySettings(env, incoming) {
  const { categories } = await getCategorySettings(env);
  const saved = await readSetting(env, CATEGORY_SETTINGS_KEY, {});
  const validSlugs = new Set(categories.map((c) => c.slug));
  const next = { ...(saved && typeof saved === "object" ? saved : {}) };
  for (const [slug, cfg] of Object.entries(incoming || {})) {
    if (!validSlugs.has(slug) || !cfg || typeof cfg !== "object") continue;
    next[slug] = { show: cfg.show !== false, count: clampCount(cfg.count ?? DEFAULT_CATEGORY_COUNT) };
  }
  await writeSetting(env, CATEGORY_SETTINGS_KEY, next);
  return (await getCategorySettings(env)).settings;
}

export async function getSiteSettings(env) {
  const saved = await readSetting(env, SITE_SETTINGS_KEY, {});
  return normalizeSiteSettings(saved);
}

const slugifyArea = (name) => String(name || "").toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

export function normalizeAreas(value) {
  if (!Array.isArray(value)) return COVERAGE_AREAS;
  const seen = new Set();
  const out = [];
  for (const entry of value.slice(0, 20)) {
    const name = cleanText(entry?.name, 80);
    if (!name) continue;
    const slug = slugifyArea(entry?.slug || name);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    const blocks = [];
    for (const b of (Array.isArray(entry?.blocks) ? entry.blocks : []).slice(0, 25)) {
      const label = cleanText(Array.isArray(b) ? b[0] : b?.label, 80);
      const detail = cleanText(Array.isArray(b) ? b[1] : b?.detail, 200);
      if (label) blocks.push([label, detail]);
    }
    out.push({ name, slug, lead: cleanText(entry?.lead, 200), blocks });
  }
  return out.length ? out : COVERAGE_AREAS;
}

export async function getAreas(env) {
  const saved = await readSetting(env, AREAS_KEY, null);
  return normalizeAreas(saved);
}

export async function saveAreas(env, incoming) {
  const next = normalizeAreas(incoming);
  await writeSetting(env, AREAS_KEY, next);
  return next;
}

export async function handleAdminAreas(request, env) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (request.method === "GET") return json({ areas: await getAreas(env) });
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!Array.isArray(body?.areas)) return json({ error: "Expected an areas array" }, 400);
  return json({ areas: await saveAreas(env, body.areas) });
}

export async function saveSiteSettings(env, incoming) {
  const next = normalizeSiteSettings(incoming);
  await writeSetting(env, SITE_SETTINGS_KEY, Object.fromEntries(SITE_FIELDS.map((k) => [k, next[k]])));
  return next;
}

export async function handleAdminSiteSettings(request, env) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!body || typeof body !== "object") return json({ error: "Expected a settings object" }, 400);
  return json({ settings: await saveSiteSettings(env, body) });
}

export async function getPageSettings(env) {
  const saved = await readSetting(env, PAGE_SETTINGS_KEY, {});
  return normalizePageSettings(saved);
}

export async function savePageSettings(env, incoming) {
  const prev = await getPageSettings(env);
  const next = normalizePageSettings(incoming);
  syncPageFooterLabels(next, prev);
  await writeSetting(env, PAGE_SETTINGS_KEY, next);
  return next;
}

export async function handleAdminPageSettings(request, env) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!body || typeof body !== "object") return json({ error: "Expected a settings object" }, 400);
  return json({ settings: await savePageSettings(env, body) });
}

export async function handleAdminCategorySettings(request, env) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!body || !body.settings || typeof body.settings !== "object" || Array.isArray(body.settings)) {
    return json({ error: "Expected a settings object" }, 400);
  }
  return json({ settings: await saveCategorySettings(env, body.settings) });
}

export async function handleAdminTicker(request, env) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (request.method === "GET") return json({ lines: await getRawTickerLines(env) });
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!body || (typeof body.lines !== "string" && !Array.isArray(body.lines))) {
    return json({ error: "Expected a lines array or text" }, 400);
  }
  const saved = await saveTickerLines(env, body.lines);
  const site = await getSiteSettings(env);
  return json({ lines: saved.map((line) => interpolateSite(line, site)) });
}
