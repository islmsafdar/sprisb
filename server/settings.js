// Admin-editable site settings (news ticker) stored in D1.
import { json } from "./http.js";
import { requireAdmin } from "./auth.js";

export const DEFAULT_TICKER_LINES = [
  "Free pickup across Islamabad & Rawalpindi",
  "Same-day cash offers",
  "15-day checking warranty on eligible stock",
  "Free ad posting — no account needed",
  "New stock added daily",
  "Call or WhatsApp 0304 3536659",
];

const TICKER_KEY = "ticker_lines";
const CATEGORY_SETTINGS_KEY = "category_settings";
const SITE_SETTINGS_KEY = "site_settings";
const PAGE_SETTINGS_KEY = "page_settings";
export const DEFAULT_CATEGORY_COUNT = 10;
const MAX_CATEGORY_COUNT = 24;
const MAX_LINES = 12;
const MAX_LINE_LENGTH = 140;

export const DEFAULT_SITE_SETTINGS = {
  siteName: "CompanyName",
  tagline: "Buy · Sell · Free pickup",
  contactPhone: "0304 3536659",
  hours: "9 AM – 9 PM, seven days a week",
  pickupArea: "Free pickup across Islamabad & Rawalpindi",
  footerTagline: "We buy your used goods for cash and sell quality used & new goods — Islamabad & Rawalpindi.",
  whatsappMessage: "Assalam o Alaikum! I have a question.",
};

const SITE_FIELDS = Object.keys(DEFAULT_SITE_SETTINGS);

export const PAGE_LIST = [
  ["/buy", "Buy from us"],
  ["/sell", "Sell to us"],
  ["/add-product", "List your product yourself"],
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
  ["/become-a-vendor", "Become a vendor"],
  ["/vendor/login", "Vendor login"],
  ["/faq", "FAQ"],
  ["/contact", "Contact"],
  ["/terms", "Terms"],
  ["/privacy", "Privacy policy"],
  ["/llms.txt", "AI summary (llms.txt)"],
  ["/llms-full.txt", "Full reference (llms-full.txt)"],
];

const PAGE_FIELDS = ["title", "description", "tags", "image", "footerLabel"];
const cleanText = (v, max = 300) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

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

export function normalizeSiteSettings(incoming) {
  const out = {};
  for (const key of SITE_FIELDS) {
    const value = String(incoming?.[key] ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
    out[key] = value || DEFAULT_SITE_SETTINGS[key];
  }
  let digits = out.contactPhone.replace(/\D/g, "");
  if (digits.startsWith("03") && digits.length === 11) digits = "92" + digits.slice(1);
  if (!digits) digits = "923043536659";
  return { ...out, phoneIntl: "+" + digits, whatsappDigits: digits };
}
const checkedDbs = new WeakMap();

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
  if (checkedDbs.has(env.DB)) return;
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))"
  ).run();
  await env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)")
    .bind(TICKER_KEY, JSON.stringify(DEFAULT_TICKER_LINES)).run();
  checkedDbs.set(env.DB, true);
}

export async function getTickerLines(env) {
  await ensureSettings(env);
  const saved = await readSetting(env, TICKER_KEY, null);
  return Array.isArray(saved) && saved.length ? normalizeTickerLines(saved) : DEFAULT_TICKER_LINES.slice();
}

export async function saveTickerLines(env, value) {
  await ensureSettings(env);
  const lines = normalizeTickerLines(value);
  await writeSetting(env, TICKER_KEY, lines);
  return lines;
}

export async function getCategorySettings(env) {
  await ensureSettings(env);
  const [{ results: categories }, saved] = await Promise.all([
    env.DB.prepare("SELECT id, name, slug FROM categories ORDER BY sort_order, name").all(),
    readSetting(env, CATEGORY_SETTINGS_KEY, {}),
  ]);
  const settings = {};
  for (const c of categories) {
    const entry = saved?.[c.slug] || {};
    settings[c.slug] = {
      name: c.name,
      show: entry.show !== false,
      count: clampCount(entry.count ?? DEFAULT_CATEGORY_COUNT),
    };
  }
  return { categories, settings };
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
  const next = normalizePageSettings(incoming);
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
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!body || (typeof body.lines !== "string" && !Array.isArray(body.lines))) {
    return json({ error: "Expected a lines array or text" }, 400);
  }
  return json({ lines: await saveTickerLines(env, body.lines) });
}
