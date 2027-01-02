// Main request router for the Cloudflare Worker (served from _worker.js at build time).
import { json, html, escapeHtml, withSecurityHeaders, siteUrl } from "./http.js";
import { handleAdminLogin, handleAdminLogout, requireAdmin } from "./auth.js";
import { getListings, getListingBySlug, createListing } from "./listings.js";
import { getAdminListings, updateListing, deleteListing } from "./admin.js";
import { ensureSeeded } from "./seed.js";
import { getCategoryCatalog, mainSlugForCategory } from "./categories.js";
import {
  getTickerLines, handleAdminTicker, getCategorySettings, handleAdminCategorySettings,
  getSiteSettings, handleAdminSiteSettings, getPageSettings, handleAdminPageSettings,
  getAreas, handleAdminAreas, interpolateSite,
} from "./settings.js";

const STATIC_CACHE = "public, max-age=3600";
const HOME = "/";
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

// Assets may normalize /index.html -> / and /sell.html -> /sell with a 307; follow internally
// so clean URLs always return HTML at their original path.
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

function redirect(request, path, status = 301) {
  const dest = new URL(path, request.url);
  return new Response(null, { status, headers: { location: dest.pathname + dest.search } });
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

function injectPageData(text, catalog, areas) {
  const data = JSON.stringify({
    all: catalog.all, mains: catalog.mains, subs: catalog.subs, tree: catalog.tree,
  }).replace(/</g, "\\u003c");
  const areaData = JSON.stringify(areas || []).replace(/</g, "\\u003c");
  return text.replace("</body>", `<script id="catalog-data" type="application/json">${data}</script>\n<script id="areas-data" type="application/json">${areaData}</script>\n</body>`);
}

function appShell({ site, seo = {}, route = HOME, title, description = "", head = "", status = 200 }) {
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

function listingSeoHead(item, request, site, catalog, env) {
  const base = siteUrl(env, request);
  const main = mainSlugForCategory(catalog, item.category);
  const sold = item.status === "sold";
  const title = `${sold ? "Sold: " : ""}${item.title} — ${item.price ? `Rs ${Number(item.price).toLocaleString("en-PK")}` : "Call for price"} in ${item.city}`;
  const description = (item.description || "").slice(0, 155);
  const url = `${base}/listing/${encodeURIComponent(item.slug)}`;
  const cover = item.images?.[0]?.url ? `${base}${item.images[0].url}` : "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}${HOME}` },
          { "@type": "ListItem", position: 2, name: item.category, item: `${base}/buy/${encodeURIComponent(main || item.category)}` },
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

const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return null; } };

export async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const { pathname } = url;
  let response;

  // Lazy helpers: static assets and images should not trigger D1 reads.
  let sitePromise, seoPromise, catalogPromise, areasPromise, seededPromise;
  const site = () => (sitePromise ||= getSiteSettings(env));
  const seo = () => (seoPromise ||= getPageSettings(env));
  const catalog = () => (catalogPromise ||= (async () => { await ensureSeeded(env); return getCategoryCatalog(env); })());
  const areas = () => (areasPromise ||= getAreas(env));
  const ready = () => (seededPromise ||= ensureSeeded(env, { seedDemo: true }));

  try {
    // --- Canonical clean URLs: home is only "/" ---
    if (pathname === "/buy" || pathname === "/buy/" || pathname === "/index.html") {
      response = redirect(request, HOME);
    } else if (pathname === "/sell.html") {
      response = redirect(request, "/sell");
    } else if (pathname === "/add-product") {
      response = redirect(request, "/sell", 302);
    } else if (pathname.length > 1 && pathname.endsWith("/") && !pathname.startsWith("/api/")) {
      response = redirect(request, pathname.slice(0, -1) + url.search);
    }
    // --- Admin auth (public endpoints) ---
    else if (pathname === "/api/admin/login" && request.method === "POST") {
      response = await handleAdminLogin(request, env);
    } else if (pathname === "/api/admin/logout" && request.method === "POST") {
      response = handleAdminLogout();
    }
    // --- Public API ---
    else if (pathname === "/api/health") {
      await env.DB.prepare("SELECT 1").first();
      response = json({ ok: true, db: "up" });
    } else if (pathname === "/api/categories") {
      const c = await catalog();
      response = json({ categories: c.all, mains: c.mains, subs: c.subs, tree: c.tree });
    } else if (pathname === "/api/areas") {
      response = json({ areas: await areas() });
    } else if (pathname === "/api/ticker" && request.method === "GET") {
      response = json({ lines: await getTickerLines(env) });
    } else if (pathname === "/api/category-settings" && request.method === "GET") {
      response = json(await getCategorySettings(env));
    } else if (pathname === "/api/site-settings" && request.method === "GET") {
      response = json({ settings: await site() });
    } else if (pathname === "/api/page-settings" && request.method === "GET") {
      response = json(await seo());
    } else if (pathname === "/api/listings" && request.method === "GET") {
      response = await getListings(request, env);
    } else if (pathname === "/api/listings" && request.method === "POST") {
      response = await createListing(request, env);
    } else if (pathname.startsWith("/api/listings/") && request.method === "GET") {
      const slug = safeDecode(pathname.slice("/api/listings/".length));
      if (slug === null) response = json({ error: "Invalid listing slug" }, 400);
      else {
        const item = await getListingBySlug(env, slug);
        response = item ? json(item) : json({ error: "Listing not found" }, 404);
      }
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
          "/api/admin/listings", "/api/admin/ticker", "/api/admin/areas",
          "/api/admin/category-settings", "/api/admin/site-settings", "/api/admin/page-settings",
        ],
      });
      else if (pathname === "/api/admin/session") response = json({ ok: true, authenticated: true });
      else if (pathname === "/api/admin/ticker") response = await handleAdminTicker(request, env);
      else if (pathname === "/api/admin/areas") response = await handleAdminAreas(request, env);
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
      const s = await site();
      const denied = await requireAdmin(request, env);
      response = denied
        ? (denied.status === 503 ? loginPage("Admin authentication is not configured. Ask the site owner to set the ADMIN_PASSWORD secret.", s) : loginPage("", s))
        : await fetchAsset(env, request, "/admin.html");
      if (response.status === 200) {
        let text = await response.text();
        // Do not inject catalog or interpolate on the login page (it has no data-chrome="bottom")
        if (!denied) {
          text = injectPageData(applySeoToHtml(interpolateSite(text, s), {}, s, `Admin | ${s.siteName}`), await catalog(), await areas());
        }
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
      const key = safeDecode(pathname.slice("/img/".length));
      if (key === null) response = json({ error: "Invalid image" }, 400);
      else if (key.startsWith("demo/")) {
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
      const cats = await catalog();
      const urls = [
        { loc: `${base}${HOME}`, priority: "1.0" },
        ...cats.all.map((c) => ({ loc: `${base}/buy/${encodeURIComponent(c.slug)}`, priority: "0.7" })),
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
      const s = await site();
      const cats = await catalog();
      const lines = [
        `${s.siteName} — used goods dealer in {{serviceArea}}, Pakistan.`,
        `Site: ${base}`,
        `Phone / WhatsApp: {{contactPhone}} ({{hours}})`,
        `Pickup: {{pickupArea}}`,
        `Buys used and new appliances, electronics, furniture, generators and full house/office clearances directly from owners.`,
        `Free doorstep pickup, same-day WhatsApp price ranges, cash on collection. 15-day checking warranty on eligible used appliances.`,
        `Free ad posting, no account needed: ${base}/sell`,
        `Categories (${cats.mains.length} main, ${cats.subs.length} sub): ${cats.mains.map((m) => `${m.name} (${base}/buy/${encodeURIComponent(m.slug)})`).join("; ")}`,
        ...(pathname === "/llms-full.txt"
          ? [`Pages: /, /sell, /prices, /locations, /guides, /faq, /about, /request, /contact, /terms, /privacy`]
          : []),
      ].map((line) => interpolateSite(line, s));
      response = new Response(lines.join("\n") + "\n", {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    } else if (pathname.startsWith("/listing/")) {
      const slug = safeDecode(pathname.slice("/listing/".length));
      const [s, se, c] = await Promise.all([site(), seo(), catalog()]);
      if (slug === null) {
        const shell = appShell({ site: s, seo: se, route: "", title: `Listing not found | ${s.siteName}`, status: 404 });
        response = new Response(injectPageData(await shell.text(), c, await areas()), { status: 404, headers: shell.headers });
      } else {
        const item = await getListingBySlug(env, slug);
        const shell = item
          ? appShell({ site: s, seo: se, route: "", ...listingSeoHead(item, request, s, c, env), status: 200 })
          : appShell({ site: s, seo: se, route: "", title: `Listing not found | ${s.siteName}`, status: 404 });
        response = new Response(injectPageData(await shell.text(), c, await areas()), { status: shell.status, headers: shell.headers });
      }
    }
    // --- Home / sell pages ---
    else if (pathname === HOME) {
      const [s, se, c] = await Promise.all([site(), seo(), catalog()]);
      await ready();
      let text = await (await fetchAsset(env, request, "/index.html")).text();
      text = injectPageData(applySeoToHtml(interpolateSite(text, s), se.pages?.[HOME], s), c, await areas());
      response = new Response(text, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      });
    } else if (pathname === "/sell") {
      const [s, se, c] = await Promise.all([site(), seo(), catalog()]);
      await ready();
      let text = await (await fetchAsset(env, request, "/sell.html")).text();
      text = injectPageData(applySeoToHtml(interpolateSite(text, s), se.pages?.["/sell"], s), c, await areas());
      const siteKey = env.TURNSTILE_SITE_KEY || "";
      if (siteKey) {
        text = text.replace("</head>", `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>\n<script>window.__TURNSTILE_SITE_KEY=${JSON.stringify(siteKey)};</script>\n</head>`);
      }
      response = new Response(text, {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      });
    }
    // --- Static asset requests must never fall back to the SPA shell ---
    else if (pathname.startsWith("/assets/") || pathname.startsWith("/favicon") || /\.[a-z0-9]{2,5}$/i.test(pathname)) {
      response = await env.ASSETS.fetch(request);
    }
    // --- SPA shell for known content routes ---
    else {
      const known = /^\/(sell|listing|buy)\/[^/]+$/.test(pathname)
        || /^\/(prices|locations|guides|reviews|request|contact|about|faq|terms|privacy|blog|case-studies|warranty-policy|how-it-works)(\/|$)/.test(pathname);
      const route = pathname.replace(/\/$/, "") || HOME;
      const [s, se, c] = await Promise.all([site(), seo(), catalog()]);
      const shell = known
        ? appShell({ site: s, seo: se, route })
        : appShell({ site: s, seo: se, route: "", title: `Page not found | ${s.siteName}`, description: "The page you requested could not be found.", status: 404 });
      response = new Response(injectPageData(await shell.text(), c, await areas()), { status: shell.status, headers: shell.headers });
    }
  } catch (err) {
    console.error("Request failed:", err);
    response = json({ error: "Internal server error" }, 500);
  }

  const headers = { ...SECURITY_HEADERS };
  if (pathname.startsWith("/assets/")) headers["Cache-Control"] = STATIC_CACHE;
  return withSecurityHeaders(response, headers);
}
