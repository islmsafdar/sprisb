// Shared HTTP + formatting helpers (server-side ES module).

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}

export function html(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", ...headers },
  });
}

export function xml(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: { "content-type": "application/xml; charset=utf-8", ...headers },
  });
}

export function withSecurityHeaders(response, extra = {}) {
  const h = new Headers(response.headers);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("X-Frame-Options", "DENY");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h });
}

export function escapeHtml(value = "") {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70);
}

export function formatPrice(price, currency = "PKR") {
  if (price === null || price === undefined || price === "") return "Call for price";
  const n = Number(price);
  if (!Number.isFinite(n) || n <= 0) return "Call for price";
  return `${currency} ${n.toLocaleString("en-PK")}`;
}

export function imageUrl(env, key) {
  return key ? `/img/${key}` : "";
}

export function siteUrl(env, request) {
  const fallback = request ? new URL(request.url).origin : "";
  return (env.SITE_URL || fallback).replace(/\/$/, "");
}

export function validateListing(input) {
  const title = String(input.title || "").trim();
  const description = String(input.description || "").trim();
  const category = String(input.category || "").trim();
  const city = String(input.city || "Islamabad").trim();
  const sellerName = String(input.seller_name || "").trim();
  const sellerPhone = String(input.seller_phone || "").trim();
  const whatsapp = String(input.whatsapp || "").trim();
  const priceRaw = String(input.price ?? "").replace(/[^0-9]/g, "");

  if (title.length < 4 || title.length > 120) return { error: "Title must be 4-120 characters." };
  if (description.length < 10 || description.length > 5000) return { error: "Description must be 10-5000 characters." };
  if (!category || category.length > 60) return { error: "Choose a category." };
  if (!city || city.length > 60) return { error: "Choose a city." };
  if (!sellerName || sellerName.length > 80) return { error: "Enter your name." };
  const phoneDigits = sellerPhone.replace(/\D/g, "");
  if (phoneDigits.length < 7 || phoneDigits.length > 15) return { error: "Enter a valid phone number." };
  const waDigits = whatsapp.replace(/\D/g, "");
  if (waDigits && (waDigits.length < 7 || waDigits.length > 15)) return { error: "Enter a valid WhatsApp number." };
  if (priceRaw && Number(priceRaw) > 1_000_000_000) return { error: "Price is too large." };
  const price = priceRaw ? Number(priceRaw) : null;
  if (price !== null && (!Number.isFinite(price) || price <= 0)) return { error: "Enter a valid price." };

  return {
    value: {
      slug: `${slugify(title)}-${crypto.randomUUID().slice(0, 6)}`,
      title,
      description,
      category,
      city,
      area: String(input.area || "").trim().slice(0, 80) || null,
      condition: String(input.condition || "").trim().slice(0, 40) || null,
      price,
      currency: "PKR",
      seller_name: sellerName,
      seller_phone: sellerPhone.slice(0, 30) || null,
      whatsapp: whatsapp.slice(0, 30) || null,
    },
  };
}
