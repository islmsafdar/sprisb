// Client entry point for the SPA shell served by the Worker on content routes.
import { renderPage } from "./pages.js";
import { renderProductPage } from "./product.js";
import { apiFetch } from "./api.js";

const root = document.getElementById("app");

async function boot() {
  if (!root) return;
  const { pathname, search } = location;
  if (pathname.startsWith("/listing/")) {
    const slug = decodeURIComponent(pathname.slice("/listing/".length));
    let item = null;
    try { item = await apiFetch(`/api/listings/${encodeURIComponent(slug)}`); } catch {}
    await renderProductPage(root, item);
  } else {
    await renderPage(root, pathname + search);
  }
}

boot().catch(() => {
  root.innerHTML = `<div data-chrome="top"></div><main class="container page-content"><h1>Something went wrong</h1><p class="muted">Please refresh the page or <a href="/buy">browse all stock</a>.</p></main><div data-chrome="bottom"></div>`;
  import("./layout.js").then((m) => m.initLayout());
});
