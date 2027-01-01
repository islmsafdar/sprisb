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
const MAX_LINES = 12;
const MAX_LINE_LENGTH = 140;
const checkedDbs = new WeakMap();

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
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(TICKER_KEY).first();
  try {
    const parsed = row?.value ? JSON.parse(row.value) : null;
    if (Array.isArray(parsed) && parsed.length) return normalizeTickerLines(parsed);
  } catch {}
  return DEFAULT_TICKER_LINES.slice();
}

export async function saveTickerLines(env, value) {
  await ensureSettings(env);
  const lines = normalizeTickerLines(value);
  await env.DB.prepare(
    "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
  ).bind(TICKER_KEY, JSON.stringify(lines)).run();
  return lines;
}

export async function handleAdminTicker(request, env) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!body || (typeof body.lines !== "string" && !Array.isArray(body.lines))) {
    return json({ error: "Expected a lines array or text" }, 400);
  }
  return json({ lines: await saveTickerLines(env, body.lines) });
}
