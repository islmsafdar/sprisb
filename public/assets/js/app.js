// Client entry point for the SPA shell served by the Worker on content routes.
import { renderPage } from "./pages.js";
import { renderProductPage } from "./product.js";
import { apiFetch } from "./api.js";
import { loadSiteSettings, loadPageSettings } from "./layout.js";

const root = document.getElementById("app");

async function boot() {
  if (!root) return;
  // Load admin-managed identity/SEO before rendering so every link and title is correct on first paint.
  await loadSiteSettings();
  await loadPageSettings();
  const { pathname, search } = location;
  if (pathname.startsWith("/listing/")) {
    let slug = "";
    try { slug = decodeURIComponent(pathname.slice("/listing/".length)); } catch { slug = ""; }
    let item = null;
    if (slug) { try { item = await apiFetch(`/api/listings/${encodeURIComponent(slug)}`); } catch {} }
    await renderProductPage(root, item);
  } else {
    await renderPage(root, pathname + search);
  }
}

boot().catch(() => {
  root.innerHTML = `<div data-chrome="top"></div><main class="container page-content"><h1>Something went wrong</h1><p class="muted">Please refresh the page or <a href="/">browse all stock</a>.</p></main><div data-chrome="bottom"></div>`;
  import("./layout.js").then((m) => m.initLayout());
});
