// Main request router for the Cloudflare Worker (served from _worker.js at build time).
import { json, withSecurityHeaders, siteUrl } from "./http.js";
import { requireAdmin } from "./auth.js";
import { getListings, getListingBySlug, createListing } from "./listings.js";
import { getAdminListings, updateListing, deleteListing } from "./admin.js";
import { renderListingPage, renderSitemap } from "./pages.js";
import { ensureSeeded } from "./seed.js";
import { getTickerLines, handleAdminTicker, getCategorySettings, handleAdminCategorySettings, getSiteSettings, handleAdminSiteSettings, getPageSettings, handleAdminPageSettings } from "./settings.js";

const STATIC_CACHE = "public, max-age=3600";

export async function handleRequest(request, env, ctx) {
  const { pathname } = new URL(request.url);
  let response;

  try {
    await ensureSeeded(env);
    // --- API ---
    if (pathname === "/api/health") {
      await env.DB.prepare("SELECT 1").first();
      response = json({ ok: true, db: "up" });
    } else if (pathname === "/api/categories") {
      const { results } = await env.DB.prepare("SELECT id, name, slug FROM categories ORDER BY sort_order, name").all();
      response = json({ categories: results });
    } else if (pathname === "/api/ticker" && request.method === "GET") {
      response = json({ lines: await getTickerLines(env) });
    } else if (pathname === "/api/admin/ticker") {
      response = await handleAdminTicker(request, env);
    } else if (pathname === "/api/category-settings" && request.method === "GET") {
      response = json(await getCategorySettings(env));
    } else if (pathname === "/api/admin/category-settings") {
      response = await handleAdminCategorySettings(request, env);
    } else if (pathname === "/api/site-settings" && request.method === "GET") {
      response = json({ settings: await getSiteSettings(env) });
    } else if (pathname === "/api/admin/site-settings") {
      response = await handleAdminSiteSettings(request, env);
    } else if (pathname === "/api/page-settings" && request.method === "GET") {
      response = json(await getPageSettings(env));
    } else if (pathname === "/api/admin/page-settings") {
      response = await handleAdminPageSettings(request, env);
    } else if (pathname === "/api/listings" && request.method === "GET") {
      response = await getListings(request, env);
    } else if (pathname === "/api/listings" && request.method === "POST") {
      response = await createListing(request, env);
    } else if (pathname.startsWith("/api/listings/") && request.method === "GET") {
      const slug = decodeURIComponent(pathname.slice("/api/listings/".length));
      const item = await getListingBySlug(env, slug);
      response = item ? json(item) : json({ error: "Listing not found" }, 404);
    } else if (pathname === "/api/admin/listings") {
      const denied = requireAdmin(request, env);
      response = denied || (request.method === "GET" ? await getAdminListings(request, env) : json({ error: "Method not allowed" }, 405));
    } else if (pathname.startsWith("/api/admin/listings/")) {
      const denied = requireAdmin(request, env);
      if (denied) response = denied;
      else {
        const id = pathname.slice("/api/admin/listings/".length);
        response = request.method === "PATCH" ? await updateListing(request, env, id)
          : request.method === "DELETE" ? await deleteListing(env, id)
          : json({ error: "Method not allowed" }, 405);
      }
    }
    // --- SEO / dynamic pages ---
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
      } else if (!/^img\/[a-zA-Z0-9_-]+\.(webp|png|jpg)$/.test(key)) {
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
    else if (pathname === "/sitemap.xml") {
      response = await renderSitemap(env);
    } else if (pathname === "/robots.txt") {
      const base = siteUrl(env);
      response = new Response(
        `User-agent: *\nAllow: /\nDisallow: /admin*\nDisallow: /api/\nDisallow: /sell\n\nSitemap: ${base}/sitemap.xml\n`,
        { headers: { "content-type": "text/plain; charset=utf-8" } }
      );
    } else if (pathname.startsWith("/listing/")) {
      response = await renderListingPage(env, decodeURIComponent(pathname.slice("/listing/".length)));
    }
    // --- Clean URL rewrites (and Turnstile site key injection on /sell) ---
    else if (pathname === "/buy") {
      response = await env.ASSETS.fetch(new Request(new URL("/index.html", request.url), request));
    } else if (pathname === "/sell") {
      response = await env.ASSETS.fetch(new Request(new URL("/sell.html", request.url)));
      const text = (await response.text()).replace("__TURNSTILE_SITE_KEY__", env.TURNSTILE_SITE_KEY || "");
      const sellHeaders = new Headers(response.headers);
      sellHeaders.delete("content-encoding");
      sellHeaders.delete("content-length");
      response = new Response(text, { status: response.status, headers: sellHeaders });
    } else if (pathname === "/admin") {
      response = await env.ASSETS.fetch(new Request(new URL("/admin.html", request.url)));
    }
    // --- Static assets ---
    else {
      response = await env.ASSETS.fetch(request);
    }
  } catch (err) {
    console.error("Request failed:", err);
    response = json({ error: "Internal server error" }, 500);
  }

  const headers = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "DENY" };
  if (pathname.startsWith("/assets/")) headers["Cache-Control"] = STATIC_CACHE;
  return withSecurityHeaders(response, headers);
}
