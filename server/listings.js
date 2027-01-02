// Public listing search, detail lookup, and creation (pending approval).

import { json, withSecurityHeaders, imageUrl, validateListing } from "./http.js";
import { verifyTurnstile, rateLimit, getClientIp } from "./auth.js";
import { putImage, deleteImages } from "./images.js";
import { ensureSeeded } from "./seed.js";

const PAGE_SIZE = 24;

// Category URLs use slugs (e.g. /buy?category=air-conditioners) while listings store names.
export async function resolveCategoryName(env, value) {
  const term = String(value || "").trim();
  if (!term) return "";
  const { results } = await env.DB.prepare("SELECT name, slug FROM categories").all();
  const match = (results || []).find((c) =>
    c.slug.toLowerCase() === term.toLowerCase() || c.name.toLowerCase() === term.toLowerCase()
  );
  return match ? match.name : term;
}

export async function getListings(request, env) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const category = await resolveCategoryName(env, url.searchParams.get("category"));
  const condition = (url.searchParams.get("condition") || "").trim().slice(0, 40);
  const city = (url.searchParams.get("city") || "").trim();
  const min = Number(url.searchParams.get("min")) || 0;
  const max = Number(url.searchParams.get("max")) || 0;
  const page = Math.max(1, Math.min(100, Number(url.searchParams.get("page")) || 1));
  const size = Math.max(1, Math.min(120, Number(url.searchParams.get("size")) || PAGE_SIZE));
  const sortParam = url.searchParams.get("sort");
  const sort = sortParam === "price_asc" ? "price ASC" : sortParam === "price_desc" ? "price DESC" : "featured DESC, created_at DESC";

  const where = ["status = 'live'"];
  const binds = [];
  if (category) { where.push("category = ?"); binds.push(category); }
  if (condition) { where.push("LOWER(condition) = ?"); binds.push(condition.toLowerCase()); }
  if (city && city !== "All") { where.push("city = ?"); binds.push(city); }
  if (q) { where.push("(title LIKE ? OR description LIKE ?)"); binds.push(`%${q}%`, `%${q}%`); }
  if (min > 0) { where.push("price >= ?"); binds.push(min); }
  if (max > 0) { where.push("price <= ?"); binds.push(max); }

  const clause = where.join(" AND ");
  const countRow = await env.DB.prepare(`SELECT COUNT(*) AS n FROM listings WHERE ${clause}`).bind(...binds).first();
  const { results } = await env.DB.prepare(
    `SELECT id, slug, title, price, category, city, area, condition, featured, created_at
     FROM listings WHERE ${clause} ORDER BY ${sort} LIMIT ? OFFSET ?`
  ).bind(...binds, size, (page - 1) * size).all();

  const ids = results.map((r) => r.id);
  let thumbs = {};
  if (ids.length) {
    const ph = ids.map(() => "?").join(",");
    const imgs = await env.DB.prepare(
      `SELECT listing_id, thumb_key FROM images WHERE listing_id IN (${ph}) AND position = 0`
    ).bind(...ids).all();
    thumbs = Object.fromEntries(imgs.results.map((i) => [i.listing_id, i.thumb_key]));
  }
  const items = results.map((r) => ({ ...r, thumb: imageUrl(env, thumbs[r.id]) }));
  const total = countRow?.n || 0;

  return withSecurityHeaders(json({
    items,
    total,
    page,
    pages: Math.ceil(total / PAGE_SIZE),
  }), { "cache-control": "public, s-maxage=30, stale-while-revalidate=120" });
}

export async function getListingBySlug(env, slug) {
  const row = await env.DB.prepare(
    `SELECT id, slug, title, description, category, city, area, condition, price, currency,
            seller_name, seller_phone, whatsapp, status, featured, created_at, updated_at
     FROM listings WHERE slug = ? AND status = 'live'`
  ).bind(slug).first();
  if (!row) return null;

  const { results: images } = await env.DB.prepare(
    "SELECT r2_key, thumb_key FROM images WHERE listing_id = ? ORDER BY position"
  ).bind(row.id).all();
  return {
    ...row,
    images: images.map((i) => ({ url: imageUrl(env, i.r2_key), thumb: imageUrl(env, i.thumb_key) })),
  };
}

export async function createListing(request, env) {
  const ip = getClientIp(request);
  let form;
  try { form = await request.formData(); } catch { return json({ error: "Invalid form submission." }, 400); }

  if (form.get("website")) return json({ error: "Invalid submission." }, 400); // honeypot
  if (!(await verifyTurnstile(form.get("cf-turnstile-response"), env, ip))) {
    return json({ error: "Please complete the spam check." }, 400);
  }
  if (!(await rateLimit(env.DB, ip))) {
    return json({ error: "Too many submissions. Try again later." }, 429);
  }

  const { value, error } = validateListing(Object.fromEntries(
    ["title", "description", "category", "city", "area", "condition", "price", "seller_name", "seller_phone", "whatsapp"]
      .map((k) => [k, form.get(k)])
  ));
  if (error) return json({ error }, 400);

  await ensureSeeded(env);
  const { results: cats } = await env.DB.prepare("SELECT id, name, slug FROM categories").all();
  const matchedCat = cats.find((c) =>
    c.name.toLowerCase() === value.category.toLowerCase() || c.slug.toLowerCase() === value.category.toLowerCase()
  );
  if (!matchedCat) return json({ error: "Choose a valid category." }, 400);
  value.category = matchedCat.name;

  const files = form.getAll("images").filter((f) => f instanceof File && f.size > 0).slice(0, 6);
  const uploaded = [];
  try {
    for (const [i, file] of files.entries()) {
      const { key, ext } = await putImage(env.BUCKET, file);
      const thumbKey = key.replace(/\.(\w+)$/, `-thumb.$1`);
      const thumbFile = form.getAll("thumbs")[i];
      let bytes;
      if (thumbFile instanceof File && thumbFile.size > 0) {
        if (thumbFile.size > 1024 * 1024) throw new Error("Each thumbnail must be under 1 MB.");
        bytes = new Uint8Array(await thumbFile.arrayBuffer());
        const isWebp = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
        const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
        const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        if (!isWebp && !isPng && !isJpg) throw new Error("Invalid thumbnail image.");
      } else {
        const obj = await env.BUCKET.get(key);
        bytes = new Uint8Array(await obj.arrayBuffer());
      }
      await env.BUCKET.put(thumbKey, bytes, { httpMetadata: { contentType: `image/${ext}` } });
      uploaded.push({ key, thumbKey, position: i });
    }

    const info = await env.DB.prepare(
      `INSERT INTO listings (slug, title, description, category, city, area, condition, price, currency,
                             seller_name, seller_phone, whatsapp, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    ).bind(
      value.slug, value.title, value.description, value.category, value.city, value.area,
      value.condition, value.price, value.currency, value.seller_name, value.seller_phone, value.whatsapp
    ).run();

    const listingId = info.meta?.last_row_id;
    for (const img of uploaded) {
      await env.DB.prepare("INSERT INTO images (listing_id, r2_key, thumb_key, position) VALUES (?, ?, ?, ?)")
        .bind(listingId, img.key, img.thumbKey, img.position).run();
    }
    return json({ ok: true, id: listingId, status: "pending" }, 201);
  } catch (err) {
    await deleteImages(env.BUCKET, uploaded.flatMap((i) => [i.key, i.thumbKey]));
    return json({ error: err.message || "Upload failed." }, 400);
  }
}
