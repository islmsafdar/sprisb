// Admin moderation endpoints. Cloudflare Access gates /api/admin* at the edge.

import { json } from "./http.js";

const STATUSES = ["pending", "live", "sold", "rejected"];

export async function getAdminListings(request, env) {
  const status = new URL(request.url).searchParams.get("status") || "pending";
  if (!STATUSES.includes(status)) return json({ error: "Invalid status" }, 400);

  const { results } = await env.DB.prepare(
    `SELECT id, slug, title, price, category, city, seller_name, seller_phone, status, featured, created_at
     FROM listings WHERE status = ? ORDER BY created_at DESC LIMIT 100`
  ).bind(status).all();
  return json({ items: results });
}

export async function updateListing(request, env, id) {
  const body = await request.json();
  if (!body.status && body.featured === undefined) return json({ error: "Nothing to update" }, 400);
  if (body.status && !STATUSES.includes(body.status)) return json({ error: "Invalid status" }, 400);

  const sets = [];
  const binds = [];
  if (body.status) { sets.push("status = ?"); binds.push(body.status); }
  if (body.featured !== undefined) { sets.push("featured = ?"); binds.push(body.featured ? 1 : 0); }
  binds.push(Number(id));

  const res = await env.DB.prepare(`UPDATE listings SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`)
    .bind(...binds).run();
  return res.meta?.changes ? json({ ok: true }) : json({ error: "Listing not found" }, 404);
}

export async function deleteListing(env, id) {
  const numId = Number(id);
  const { results: images } = await env.DB.prepare("SELECT r2_key, thumb_key FROM images WHERE listing_id = ?").bind(numId).all();
  const res = await env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(numId).run();
  if (!res.meta?.changes) return json({ error: "Listing not found" }, 404);

  const keys = images.flatMap((i) => [i.r2_key, i.thumb_key]);
  for (const key of keys) if (key) await env.BUCKET.delete(key);
  return json({ ok: true, deletedImages: keys.length });
}
