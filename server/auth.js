// Admin verification, Turnstile, and IP-based rate limiting.

import { json } from "./http.js";

export function getClientIp(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

async function hashIp(ip) {
  const data = new TextEncoder().encode(String(ip));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyTurnstile(token, secret, ip) {
  if (!secret) return true; // local dev without Turnstile
  if (!token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token, remoteip: ip || "" }),
  });
  const data = await res.json();
  return Boolean(data.success);
}

export async function rateLimit(db, ip, limit = 3, windowSeconds = 3600) {
  const hash = await hashIp(ip);
  const since = Math.floor(Date.now() / 1000) - windowSeconds;
  await db.prepare("DELETE FROM rate_limits WHERE ts < ?").bind(since).run();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM rate_limits WHERE ip_hash = ? AND ts >= ?")
    .bind(hash, since)
    .first();
  if ((row?.n || 0) >= limit) return false;
  await db.prepare("INSERT INTO rate_limits (ip_hash, ts) VALUES (?, ?)").bind(hash, Math.floor(Date.now() / 1000)).run();
  return true;
}

// Cloudflare Access is the primary gate on /admin* and /api/admin/*.
// Set CF_ACCESS_AUD in wrangler vars/secrets to also verify the JWT here.
export function requireAdmin(request, env) {
  if (!env.CF_ACCESS_AUD) return null;
  const jwt = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!jwt) return json({ error: "Unauthorized" }, 401);
  try {
    const payload = JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (payload.aud !== env.CF_ACCESS_AUD) return json({ error: "Unauthorized" }, 401);
    return null;
  } catch {
    return json({ error: "Invalid token" }, 401);
  }
}
