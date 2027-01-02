// Admin verification (Cloudflare Access JWT or signed password session),
// Turnstile, and IP-based rate limiting.

import { json } from "./http.js";

const COOKIE = "spr_isb_admin";
const TTL_SECONDS = 7 * 24 * 3600;

export function getClientIp(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

async function hashIp(value) {
  const data = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toHex(bytes) {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex) {
  return new Uint8Array(hex.match(/../g)?.map((b) => parseInt(b, 16)) || []);
}

async function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const aa = enc.encode(String(a));
  const bb = enc.encode(String(b));
  if (aa.length !== bb.length) {
    // Still perform work so timing does not reveal length directly.
    await crypto.subtle.digest("SHA-256", aa);
    return false;
  }
  let diff = 0;
  for (let i = 0; i < aa.length; i++) diff |= aa[i] ^ bb[i];
  return diff === 0;
}

async function sessionKey(env) {
  const secret = env.ADMIN_SESSION_SECRET || env.ADMIN_PASSWORD || "";
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`spr-isb-admin-session:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function createSession(env) {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const key = await sessionKey(env);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(exp)));
  return `${exp}.${toHex(sig)}`;
}

async function verifySession(token, env) {
  const [expStr, sigHex] = String(token || "").split(".");
  const exp = Number(expStr);
  if (!exp || !sigHex || exp < Math.floor(Date.now() / 1000)) return false;
  const key = await sessionKey(env);
  const expected = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(expStr));
  return constantTimeEqual(sigHex, toHex(expected));
}

function readCookies(request) {
  const out = {};
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

const certCache = new Map();

function decodeBase64Url(part) {
  const padded = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function accessPublicKeys(issuerHost) {
  if (certCache.has(issuerHost)) return certCache.get(issuerHost);
  const promise = (async () => {
    const res = await fetch(`https://${issuerHost}/cdn-cgi/access/certs`);
    if (!res.ok) return [];
    const data = await res.json();
    const keys = await Promise.all((data.keys || [])
      .filter((k) => k.kty === "RSA" && (!k.use || k.use === "sig"))
      .map((k) => crypto.subtle.importKey(
        "jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
      )));
    return keys;
  })();
  certCache.set(issuerHost, promise);
  try { return await promise; } catch { certCache.delete(issuerHost); return []; }
}

// Verify Cloudflare Access JWT signature, issuer, audience and expiry.
// Cloudflare Access policy must still be enforced on /admin* and /api/admin/*.
async function validAccessJwt(request, env) {
  const jwt = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!jwt) return false;
  try {
    const parts = jwt.split(".");
    if (parts.length !== 3) return false;
    const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));
    if (header.alg !== "RS256" || payload.aud !== env.CF_ACCESS_AUD) return false;
    if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return false;
    const issuer = new URL(payload.iss || "");
    if (issuer.protocol !== "https:" || !/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(issuer.host)) return false;
    const keys = await accessPublicKeys(issuer.host);
    const sig = decodeBase64Url(parts[2]);
    const body = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    for (const key of keys) {
      if (await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, body)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function adminEnabled(env) {
  return Boolean(env.CF_ACCESS_AUD || env.ADMIN_PASSWORD);
}

// Returns a Response to deny the request, or null when authorized.
export async function requireAdmin(request, env) {
  if (env.CF_ACCESS_AUD && (await validAccessJwt(request, env))) return null;
  if (env.ADMIN_PASSWORD && (await verifySession(readCookies(request)[COOKIE], env))) return null;
  if (!adminEnabled(env)) {
    return json({ error: "Admin authentication is not configured. Set ADMIN_PASSWORD or CF_ACCESS_AUD." }, 503);
  }
  return json({ error: "Unauthorized" }, 401);
}

export async function handleAdminLogin(request, env) {
  if (!env.ADMIN_PASSWORD) {
    return json({ error: "Admin password is not configured. Set the ADMIN_PASSWORD secret." }, 503);
  }
  if (!(await rateLimit(env.DB, `login:${getClientIp(request)}`, 10, 900))) {
    return json({ error: "Too many login attempts. Try again in 15 minutes." }, 429);
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  if (!(await constantTimeEqual(String(body?.password || ""), env.ADMIN_PASSWORD))) {
    return json({ error: "Incorrect password" }, 401);
  }
  const token = await createSession(env);
  return json(
    { ok: true },
    200,
    { "set-cookie": `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${TTL_SECONDS}` }
  );
}

export function handleAdminLogout() {
  return json({ ok: true }, 200, {
    "set-cookie": `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`,
  });
}

export async function verifyTurnstile(token, env, ip) {
  const secret = env?.TURNSTILE_SECRET || "";
  const siteKey = env?.TURNSTILE_SITE_KEY || "";
  // Enforce only when fully configured. Secret-without-sitekey would block all submissions.
  if (!secret || !siteKey) return true;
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
  // Prune only truly expired rows (longest window is 3600s) so one limiter's
  // cleanup never wipes another limiter's active records.
  await db.prepare("DELETE FROM rate_limits WHERE ts < ?").bind(Math.floor(Date.now() / 1000) - 7200).run();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM rate_limits WHERE ip_hash = ? AND ts >= ?")
    .bind(hash, since)
    .first();
  if ((row?.n || 0) >= limit) return false;
  await db.prepare("INSERT INTO rate_limits (ip_hash, ts) VALUES (?, ?)").bind(hash, Math.floor(Date.now() / 1000)).run();
  return true;
}
