// Admin moderation endpoints. All callers pass through requireAdmin() in router.js.

import { json } from "./http.js";

const STATUSES = ["pending", "live", "sold", "rejected"];

export async function getAdminStats(env) {
  const { results } = await env.DB.prepare("SELECT status, COUNT(*) AS n FROM listings GROUP BY status").all();
  const counts = { pending: 0, live: 0, sold: 0, rejected: 0, all: 0 };
  for (const row of results || []) {
    if (row.status in counts) counts[row.status] = row.n;
    counts.all += row.n;
  }
  return counts;
}

export async function getAdminListings(request, env) {
  const url = new URL(request.url);
  const status = url.searchParams.get("status") || "pending";
  if (status !== "all" && !STATUSES.includes(status)) return json({ error: "Invalid status" }, 400);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const page = Math.max(1, Math.min(100, Number(url.searchParams.get("page")) || 1));
  const limit = 50;

  const where = [];
  const binds = [];
  if (status !== "all") { where.push("status = ?"); binds.push(status); }
  if (/^#?\d+$/.test(q)) {
    where.push("id = ?");
    binds.push(Number(q.replace("#", "")));
  } else if (q) {
    const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    where.push("(title LIKE ? ESCAPE '\\' OR seller_name LIKE ? ESCAPE '\\' OR seller_phone LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\')");
    binds.push(like, like, like, like);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [countRow, { results }] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS n FROM listings ${clause}`).bind(...binds).first(),
    env.DB.prepare(
      `SELECT * FROM listings ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).bind(...binds, limit, (page - 1) * limit).all(),
  ]);
  const total = countRow?.n || 0;

  let imagesByListing = {};
  const ids = (results || []).map((r) => r.id);
  if (ids.length) {
    const ph = ids.map(() => "?").join(",");
    const { results: imgs } = await env.DB.prepare(
      `SELECT listing_id, r2_key, thumb_key, position FROM images WHERE listing_id IN (${ph}) ORDER BY position`
    ).bind(...ids).all();
    for (const img of imgs || []) {
      (imagesByListing[img.listing_id] ||= []).push({
        url: `/img/${img.r2_key}`,
        thumb: `/img/${img.thumb_key}`,
      });
    }
  }

  const items = (results || []).map((r) => ({ ...r, images: imagesByListing[r.id] || [] }));
  return json({ items, counts: await getAdminStats(env), page, total, pages: Math.ceil(total / limit) });
}

export async function updateListing(request, env, id) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return json({ error: "Invalid listing ID" }, 400);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  if (!body.status && body.featured === undefined) return json({ error: "Nothing to update" }, 400);
  if (body.status && !STATUSES.includes(body.status)) return json({ error: "Invalid status" }, 400);

  const sets = [];
  const binds = [];
  if (body.status) { sets.push("status = ?"); binds.push(body.status); }
  if (body.featured !== undefined) { sets.push("featured = ?"); binds.push(body.featured ? 1 : 0); }
  binds.push(numId);

  const res = await env.DB.prepare(`UPDATE listings SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`)
    .bind(...binds).run();
  return res.meta?.changes ? json({ ok: true, counts: await getAdminStats(env) }) : json({ error: "Listing not found" }, 404);
}

export async function deleteListing(env, id) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return json({ error: "Invalid listing ID" }, 400);
  const { results: images } = await env.DB.prepare("SELECT r2_key, thumb_key FROM images WHERE listing_id = ?").bind(numId).all();
  const res = await env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(numId).run();
  if (!res.meta?.changes) return json({ error: "Listing not found" }, 404);

  const keys = images.flatMap((i) => [i.r2_key, i.thumb_key]);
  for (const key of keys) if (key) await env.BUCKET.delete(key);
  return json({ ok: true, deletedImages: keys.length, counts: await getAdminStats(env) });
}
