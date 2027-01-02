// Main request router for the Cloudflare Worker (served from _worker.js at build time).
import { json, html, escapeHtml, withSecurityHeaders, siteUrl } from "./http.js";
import { handleAdminLogin, handleAdminLogout, requireAdmin } from "./auth.js";
import { getListings, getListingBySlug, createListing } from "./listings.js";
import { getAdminListings, updateListing, deleteListing } from "./admin.js";
import { ensureSeeded } from "./seed.js";
import {
  getTickerLines, handleAdminTicker, getCategorySettings, handleAdminCategorySettings,
  getSiteSettings, handleAdminSiteSettings, getPageSettings, handleAdminPageSettings,
  interpolateSite,
} from "./settings.js";

const STATIC_CACHE = "public, max-age=3600";

// Assets may normalize /index.html -> / and /sell.html -> /sell with a 307; follow internally
// so clean URLs like /buy and /sell always return HTML at their original path.
async function fetchAsset(env, request, path) {
  const origin = new URL(request.url).origin;
  let res = await env.ASSETS.fetch(new Request(new URL(path, origin)));
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    if (loc) {
      const next = new URL(loc, origin);
      if (next.origin === origin) res = await env.ASSETS.fetch(new Request(next));
    }
  }
  return res;
}

// Apply admin-editable SEO (Update Pages) and site identity to server-rendered HTML.
function applySeoToHtml(text, cfg, site, fallbackTitle = "") {
  const title = interpolateSite(cfg?.title || fallbackTitle || `Buy & Sell Used Goods | ${site.siteName}`, site);
  const description = interpolateSite(cfg?.description || site.footerTagline, site);
  let out = text.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  if (/<meta name="description"/i.test(out)) {
    out = out.replace(/<meta name="description"[^>]*>/i, `<meta name="description" content="${escapeHtml(description)}">`);
  } else {
    out = out.replace("</head>", `  <meta name="description" content="${escapeHtml(description)}">\n</head>`);
  }
  const extras = [];
  if (cfg?.tags) extras.push(`  <meta name="keywords" content="${escapeHtml(interpolateSite(cfg.tags, site))}">`);
  if (cfg?.image) {
    extras.push(`  <meta property="og:title" content="${escapeHtml(title)}">`);
    extras.push(`  <meta property="og:description" content="${escapeHtml(description)}">`);
    extras.push(`  <meta property="og:image" content="${escapeHtml(interpolateSite(cfg.image, site))}">`);
  }
  return extras.length ? out.replace("</head>", extras.join("\n") + "\n</head>") : out;
}

function appShell({ site, seo = {}, route = "/", title, description = "", head = "", status = 200 }) {
  const cfg = seo.pages?.[route] || {};
  const t = escapeHtml(interpolateSite(cfg.title || title || `${site.siteName} — Buy & Sell Used Goods`, site));
  const d = escapeHtml(interpolateSite(cfg.description || description || site.footerTagline, site));
  const keywords = cfg.tags ? `\n  <meta name="keywords" content="${escapeHtml(interpolateSite(cfg.tags, site))}">` : "";
  const ogImage = cfg.image ? `\n  <meta property="og:image" content="${escapeHtml(interpolateSite(cfg.image, site))}">` : "";
  return html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${t}</title>
  <meta name="description" content="${d}">${keywords}${ogImage}
  <link rel="icon" type="image/png" href="/assets/brand/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Lora:ital,wght@0,500;0,600;1,500&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/tokens.css">
  <link rel="stylesheet" href="/assets/css/patterns.css">
  <link rel="stylesheet" href="/assets/css/styles.css">
  ${head}
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/assets/js/app.js"></script>
</body>
</html>`, status, { "cache-control": "public, max-age=0, must-revalidate" });
}

function listingSeoHead(item, request, site) {
  const base = siteUrl(null, request);
  const title = `${item.title} — ${item.price ? `Rs ${Number(item.price).toLocaleString("en-PK")}` : "Call for price"} in ${item.city}`;
  const description = (item.description || "").slice(0, 155);
  const url = `${base}/listing/${encodeURIComponent(item.slug)}`;
  const cover = item.images?.[0]?.url ? `${base}${item.images[0].url}` : "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/buy` },
          { "@type": "ListItem", position: 2, name: item.category, item: `${base}/buy?category=${encodeURIComponent(item.category)}` },
          { "@type": "ListItem", position: 3, name: item.title, item: url },
        ],
      },
      {
        "@type": "Product",
        name: item.title,
        description,
        image: (item.images || []).map((i) => `${base}${i.url}`),
        category: item.category,
        offers: {
          "@type": "Offer",
          priceCurrency: item.currency || "PKR",
          price: item.price ?? undefined,
          availability: item.status === "sold" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          url,
        },
      },
    ],
  };
  return {
    title: `${title} | ${site.siteName}`,
    description,
    head: `<link rel="canonical" href="${escapeHtml(url)}">
  <meta property="og:type" content="product">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(url)}">
  ${cover ? `<meta property="og:image" content="${escapeHtml(cover)}">` : ""}
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`,
  };
}

function loginPage(message = "", site) {
  return html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Admin sign in | ${escapeHtml(site.siteName)}</title>
  <meta name="robots" content="noindex,nofollow">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Lora:ital,wght@0,500;0,600;1,500&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/tokens.css">
  <link rel="stylesheet" href="/assets/css/patterns.css">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <div id="app">
    <div data-chrome="top"></div>
    <main class="container page-content admin-login-wrap">
      <form id="admin-login-form" class="admin-login-card">
        <span class="eyebrow" style="color:var(--buy)">Moderation</span>
        <h1>Admin sign in</h1>
        <p class="muted">Enter the admin password to review listings.</p>
        <div class="field"><label for="admin-password">Password</label><input id="admin-password" name="password" type="password" required autocomplete="current-password" autofocus></div>
        <p id="admin-login-status" class="sell-status" aria-live="polite">${escapeHtml(message)}</p>
        <button type="submit" class="btn btn-primary">Sign in</button>
      </form>
    </main>
    <div data-chrome="bottom"></div>
  </div>
  <script type="module" src="/assets/js/admin-login.js"></script>
</body>
</html>`, 200, { "cache-control": "no-store" });
}

export async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const { pathname } = url;
  let response;

  try {
    await ensureSeeded(env, { seedDemo: true });
    const site = await getSiteSettings(env);
    const seo = await getPageSettings(env);
    // --- Admin auth (public endpoints) ---
    if (pathname === "/api/admin/login" && request.method === "POST") {
      response = await handleAdminLogin(request, env);
    } else if (pathname === "/api/admin/logout" && request.method === "POST") {
      response = handleAdminLogout();
    }
    // --- Public API ---
    else if (pathname === "/api/health") {
      await env.DB.prepare("SELECT 1").first();
      response = json({ ok: true, db: "up" });
    } else if (pathname === "/api/categories") {
      const { results } = await env.DB.prepare("SELECT id, name, slug FROM categories ORDER BY sort_order, name").all();
      response = json({ categories: results });
    } else if (pathname === "/api/ticker" && request.method === "GET") {
      response = json({ lines: await getTickerLines(env) });
    } else if (pathname === "/api/category-settings" && request.method === "GET") {
      response = json(await getCategorySettings(env));
    } else if (pathname === "/api/site-settings" && request.method === "GET") {
      response = json({ settings: site });
    } else if (pathname === "/api/page-settings" && request.method === "GET") {
      response = json(seo);
    } else if (pathname === "/api/listings" && request.method === "GET") {
      response = await getListings(request, env);
    } else if (pathname === "/api/listings" && request.method === "POST") {
      response = await createListing(request, env);
    } else if (pathname.startsWith("/api/listings/") && request.method === "GET") {
      const slug = decodeURIComponent(pathname.slice("/api/listings/".length));
      const item = await getListingBySlug(env, slug);
      response = item ? json(item) : json({ error: "Listing not found" }, 404);
    }
    // --- Admin API (authenticated) ---
    else if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
      const denied = await requireAdmin(request, env);
      if (denied) response = denied;
      else if (pathname === "/api/admin" || pathname === "/api/admin/") response = json({
        ok: true,
        authenticated: true,
        endpoints: [
          "/api/admin/session", "/api/admin/login", "/api/admin/logout",
          "/api/admin/listings", "/api/admin/ticker",
          "/api/admin/category-settings", "/api/admin/site-settings", "/api/admin/page-settings",
        ],
      });
      else if (pathname === "/api/admin/session") response = json({ ok: true, authenticated: true });
      else if (pathname === "/api/admin/ticker") response = await handleAdminTicker(request, env);
      else if (pathname === "/api/admin/category-settings") response = await handleAdminCategorySettings(request, env);
      else if (pathname === "/api/admin/site-settings") response = await handleAdminSiteSettings(request, env);
      else if (pathname === "/api/admin/page-settings") response = await handleAdminPageSettings(request, env);
      else if (pathname === "/api/admin/listings" && request.method === "GET") {
        response = await getAdminListings(request, env);
      } else if (pathname.startsWith("/api/admin/listings/")) {
        const id = pathname.slice("/api/admin/listings/".length);
        response = request.method === "PATCH" ? await updateListing(request, env, id)
          : request.method === "DELETE" ? await deleteListing(env, id)
          : json({ error: "Method not allowed" }, 405);
      } else response = json({ error: "Not found" }, 404);
    }
    // --- Protected admin page ---
    else if (pathname === "/admin" || pathname === "/admin/" || pathname === "/admin.html") {
      const denied = await requireAdmin(request, env);
      response = denied
        ? (denied.status === 503 ? loginPage("Admin authentication is not configured. Ask the site owner to set the ADMIN_PASSWORD secret.", site) : loginPage("", site))
        : await fetchAsset(env, request, "/admin.html");
      if (response.status === 200) {
        let text = await response.text();
        text = applySeoToHtml(interpolateSite(text, site), {}, site, `Admin | ${site.siteName}`);
        const h = new Headers(response.headers);
        h.delete("content-encoding");
        h.delete("content-length");
        h.delete("etag");
        h.set("cache-control", "no-store");
        response = new Response(text, { status: response.status, headers: h });
      }
    }
    // --- Images from R2 ---
    else if (pathname.startsWith("/img/")) {
      const key = decodeURIComponent(pathname.slice("/img/".length));
      if (key.startsWith("demo/")) {
        const file = key.slice("demo/".length);
        if (!/^[a-z0-9/-]+\.(webp|png|svg)$/.test(file) || file.includes("..")) {
          response = json({ error: "Invalid image" }, 400);
        } else {
          const asset = await env.ASSETS.fetch(new Request(new URL(`/assets/images/${file}`, request.url)));
          const headers = new Headers(asset.headers);
          headers.set("cache-control", "public, max-age=3600");
          response = new Response(asset.body, { status: asset.status, headers });
        }
      } else if (!/^img\/[a-f0-9-]+(-thumb)?\.(webp|png|jpg)$/.test(key)) {
        response = json({ error: "Invalid image" }, 400);
      } else {
        const obj = await env.BUCKET.get(key);
        response = obj
          ? new Response(obj.body, {
              headers: {
                "content-type": obj.httpMetadata?.contentType || "image/webp",
                "cache-control": "public, max-age=31536000, immutable",
              },
            })
          : new Response("Not found", { status: 404 });
      }
    }
    // --- SEO / dynamic pages ---
    else if (pathname === "/sitemap.xml") {
      const base = siteUrl(env, request);
      const { results: listings } = await env.DB.prepare(
        "SELECT slug, updated_at FROM listings WHERE status = 'live' ORDER BY created_at DESC LIMIT 50000"
      ).all();
      const { results: categories } = await env.DB.prepare("SELECT slug FROM categories").all();
      const urls = [
        { loc: `${base}/`, priority: "1.0" },
        ...categories.map((c) => ({ loc: `${base}/buy?category=${encodeURIComponent(c.slug)}`, priority: "0.7" })),
        ...listings.map((l) => ({ loc: `${base}/listing/${encodeURIComponent(l.slug)}`, lastmod: l.updated_at, priority: "0.8" })),
      ];
      const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls.map((u) => `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeHtml(u.lastmod)}</lastmod>` : ""}<priority>${u.priority}</priority></url>`).join("\n") +
        `\n</urlset>`;
      response = new Response(body, {
        status: 200,
        headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, s-maxage=300" },
      });
    } else if (pathname === "/robots.txt") {
      const base = siteUrl(env, request);
      response = new Response(
        `User-agent: *\nAllow: /\nDisallow: /admin*\nDisallow: /api/\nDisallow: /sell\n\nSitemap: ${base}/sitemap.xml\n`,
        { headers: { "content-type": "text/plain; charset=utf-8" } }
      );
    } else if (pathname === "/llms.txt" || pathname === "/llms-full.txt") {
      const base = siteUrl(env, request);
      const { results: categories } = await env.DB.prepare("SELECT name, slug FROM categories ORDER BY sort_order, name").all();
      const lines = [
        `${site.siteName} — used goods dealer in {{serviceArea}}, Pakistan.`,
        `Site: ${base}`,
        `Phone / WhatsApp: {{contactPhone}} ({{hours}})`,
        `Pickup: {{pickupArea}}`,
        `Buys used and new appliances, electronics, furniture, generators and full house/office clearances directly from owners.`,
        `Free doorstep pickup, same-day WhatsApp price ranges, cash on collection. 15-day checking warranty on eligible used appliances.`,
        `Free ad posting, no account needed: ${base}/sell`,
        `Categories (${categories.length}): ${categories.map((c) => `${c.name} (${base}/buy?category=${encodeURIComponent(c.slug)})`).join("; ")}`,
        ...(pathname === "/llms-full.txt"
          ? [`Pages: /buy, /sell, /prices, /locations, /guides, /faq, /about, /request, /contact, /terms, /privacy`]
          : []),
      ].map((line) => interpolateSite(line, site));
      response = new Response(lines.join("\n") + "\n", {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    } else if (pathname.startsWith("/listing/")) {
      const slug = decodeURIComponent(pathname.slice("/listing/".length));
      const item = await getListingBySlug(env, slug);
      response = item
        ? appShell({ site, seo, route: "", ...listingSeoHead(item, request, site), status: 200 })
        : appShell({ site, seo, route: "", title: `Listing not found | ${site.siteName}`, status: 404 });
    }
    // --- Clean URL rewrites (and Turnstile injection on /sell) ---
    else if (pathname === "/" || pathname === "/buy") {
      response = await fetchAsset(env, request, "/index.html");
      let text = await response.text();
      text = applySeoToHtml(interpolateSite(text, site), seo.pages?.["/buy"], site);
      const h = new Headers(response.headers);
      h.delete("content-encoding");
      h.delete("content-length");
      h.delete("etag");
      h.set("cache-control", "no-store");
      response = new Response(text, { status: response.status, headers: h });
    } else if (pathname === "/sell") {
      response = await fetchAsset(env, request, "/sell.html");
      let text = await response.text();
      text = applySeoToHtml(interpolateSite(text, site), seo.pages?.["/sell"], site);
      const siteKey = env.TURNSTILE_SITE_KEY || "";
      if (siteKey) {
        text = text.replace("</head>", `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>\n<script>window.__TURNSTILE_SITE_KEY=${JSON.stringify(siteKey)};</script>\n</head>`);
      }
      const sellHeaders = new Headers(response.headers);
      sellHeaders.delete("content-encoding");
      sellHeaders.delete("content-length");
      sellHeaders.delete("etag");
      sellHeaders.set("cache-control", "no-store");
      response = new Response(text, { status: response.status, headers: sellHeaders });
    }
    else if (pathname === "/add-product") {
      response = new Response(null, { status: 302, headers: { location: "/sell" } });
    }
    // --- Static asset requests must never fall back to the SPA shell ---
    else if (pathname.startsWith("/assets/") || pathname.startsWith("/favicon") || /\.[a-z0-9]{2,5}$/i.test(pathname)) {
      response = await env.ASSETS.fetch(request);
    }
    // --- SPA shell for known content routes ---
    else {
      const known = pathname === "/" || pathname === "/buy" || pathname === "/sell" || pathname === "/sell/" || pathname === "/add-product"
        || /^\/(buy|sell|listing)\/[^/]+$/.test(pathname)
        || /^\/(prices|locations|guides|reviews|request|contact|about|faq|terms|privacy|app|vendor-login|blog|case-studies|become-a-vendor|warranty-policy|how-it-works)(\/|$)/.test(pathname);
      const route = pathname.replace(/\/$/, "") || "/buy";
      response = known
        ? appShell({ site, seo, route })
        : appShell({ site, seo, route: "", title: `Page not found | ${site.siteName}`, description: "The page you requested could not be found.", status: 404 });
    }
  } catch (err) {
    console.error("Request failed:", err);
    response = json({ error: "Internal server error" }, 500);
  }

  const headers = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "DENY" };
  if (pathname.startsWith("/assets/")) headers["Cache-Control"] = STATIC_CACHE;
  return withSecurityHeaders(response, headers);
}
