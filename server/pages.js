// Server-rendered SEO pages: listing detail + sitemap.xml.

import { html, xml, escapeHtml, formatPrice, siteUrl } from "./http.js";
import { getListingBySlug } from "./listings.js";

export async function renderListingPage(env, slug) {
  const item = await getListingBySlug(env, slug);
  if (!item) return html("<h1>Listing not found</h1><p><a href='/buy'>Back to listings</a></p>", 404);

  const title = `${item.title} — ${formatPrice(item.price, item.currency)} in ${item.city}`;
  const description = (item.description || "").slice(0, 155);
  const url = `${siteUrl(env)}/listing/${encodeURIComponent(item.slug)}`;
  const cover = item.images?.[0]?.url || "";
  const esc = escapeHtml;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl(env) },
          { "@type": "ListItem", position: 2, name: item.category, item: `${siteUrl(env)}/buy?category=${encodeURIComponent(item.category)}` },
          { "@type": "ListItem", position: 3, name: item.title, item: url },
        ],
      },
      {
        "@type": "Product",
        name: item.title,
        description,
        image: item.images.map((i) => i.url),
        category: item.category,
        offers: {
          "@type": "Offer",
          priceCurrency: item.currency,
          price: item.price ?? undefined,
          availability: item.status === "sold" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          url,
        },
      },
    ],
  };

  const imagesHtml = (item.images || []).map((i, n) =>
    `<img src="${esc(i.url)}" alt="${esc(item.title)} — photo ${n + 1}" loading="${n === 0 ? "eager" : "lazy"}" ${n === 0 ? 'fetchpriority="high"' : ''} style="max-width:100%;border-radius:8px;">`
  ).join("");

  const body = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)} | My Classifieds</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:type" content="product">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
  ${cover ? `<meta property="og:image" content="${esc(cover)}">` : ""}
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <header><a href="/buy">← Back to listings</a></header>
  <main>
    <nav aria-label="Breadcrumb"><a href="/buy">Home</a> › <a href="/buy?category=${encodeURIComponent(item.category)}">${esc(item.category)}</a> › ${esc(item.title)}</nav>
    <article>
      <h1>${esc(item.title)}</h1>
      <p class="price">${esc(formatPrice(item.price, item.currency))}</p>
      <p>${esc(item.city)}${item.area ? ` · ${esc(item.area)}` : ""} · ${esc(item.category)}${item.condition ? ` · ${esc(item.condition)}` : ""}</p>
      <div class="gallery">${imagesHtml}</div>
      <p>${esc(item.description).replace(/\n/g, "<br>")}</p>
      <aside class="seller">
        <h2>Seller</h2>
        <p>${esc(item.seller_name)}</p>
        ${item.seller_phone ? `<p>Phone: <a href="tel:${esc(item.seller_phone)}">${esc(item.seller_phone)}</a></p>` : ""}
        ${item.whatsapp ? `<p>WhatsApp: ${esc(item.whatsapp)}</p>` : ""}
      </aside>
    </article>
  </main>
  <footer><p>Contact details are displayed publicly. <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></p></footer>
</body>
</html>`;

  return html(body, 200, { "cache-control": "public, s-maxage=60, stale-while-revalidate=300" });
}

export async function renderSitemap(env) {
  const { results: listings } = await env.DB.prepare(
    "SELECT slug, updated_at FROM listings WHERE status = 'live' ORDER BY created_at DESC LIMIT 50000"
  ).all();
  const { results: categories } = await env.DB.prepare("SELECT slug FROM categories").all();
  const base = siteUrl(env);
  const urls = [
    { loc: `${base}/`, priority: "1.0" },
    ...categories.map((c) => ({ loc: `${base}/buy?category=${encodeURIComponent(c.slug)}`, priority: "0.7" })),
    ...listings.map((l) => ({ loc: `${base}/listing/${encodeURIComponent(l.slug)}`, lastmod: l.updated_at, priority: "0.8" })),
  ];
  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeHtml(u.lastmod)}</lastmod>` : ""}<priority>${u.priority}</priority></url>`).join("\n") +
    `\n</urlset>`;
  return xml(xmlBody, 200, { "cache-control": "public, s-maxage=300" });
}
