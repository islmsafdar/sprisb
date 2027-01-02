// Listing detail page: gallery, condition, price, WhatsApp/call actions and related stock.
import { initLayout } from "./layout.js";
import { escapeHtml, fillStaticIcons, formatPrice, listingCard } from "./ui.js";
import { icon } from "./icons.js";
import { apiFetch } from "./api.js";
import { getSiteSettings, applySiteToDom } from "./site.js";
import { mainOf, categoryHref } from "./catalog.js";

const WA_BASE = "https://wa.me/";

function galleryHtml(item) {
  const imgs = (item.images || [])
    .map((i) => ({ url: i.url || i.thumb, thumb: i.thumb || i.url }))
    .filter((i) => i.url);
  if (!imgs.length) {
    const main = mainOf(item.category);
    return `<div class="detail-gallery"><div class="detail-main"><div class="media-placeholder" data-cat="${escapeHtml(main?.slug || "all")}">${icon("box", 48)}<span class="media-cat">${escapeHtml(item.title.slice(0, 36))}</span></div></div></div>`;
  }
  return `<div class="detail-gallery">
    <div class="detail-main"><img id="detail-main-img" src="${escapeHtml(imgs[0].url)}" alt="${escapeHtml(item.title)}" loading="eager" decoding="async"></div>
    ${imgs.length > 1 ? `<div class="detail-thumbs">${imgs.map((i, n) =>
      `<button type="button" class="detail-thumb${n === 0 ? " active" : ""}" data-src="${escapeHtml(i.url)}" aria-label="Show photo ${n + 1}"><img src="${escapeHtml(i.thumb)}" alt="" loading="lazy" decoding="async"></button>`
    ).join("")}</div>` : ""}
  </div>`;
}

export async function renderProductPage(root, item) {
  if (!item) {
    root.innerHTML = `<div data-chrome="top"></div>
      <main class="container page-content content-page">
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Listing not found</span></nav>
        <header class="page-hero"><span class="eyebrow">404</span><h1>Listing not found</h1><p class="page-lead">This item may have been sold or removed. Browse current stock instead.</p>
        <div class="sell-cta-row"><a class="btn btn-primary" href="/">Browse all stock</a><a class="btn btn-outline" href="/sell">Sell your item</a></div></header>
      </main><div data-chrome="bottom"></div>`;
    initLayout();
    fillStaticIcons(root);
    document.title = `Listing not found | ${getSiteSettings().siteName}`;
    return;
  }

  const esc = escapeHtml;
  const site = getSiteSettings();
  const waDigits = String(item.whatsapp || item.seller_phone || "").replace(/\D/g, "");
  const waNumber = /^92\d{9}$/.test(waDigits) ? waDigits : /^3\d{9}$/.test(waDigits) ? "92" + waDigits : "";
  const waHref = waNumber
    ? `${WA_BASE}${waNumber}?text=${encodeURIComponent(`Assalam o Alaikum! Is "${item.title}" still available?`)}`
    : site.waUrl;
  const phoneDigits = String(item.seller_phone || "").replace(/[^+\d]/g, "");
  const callHref = phoneDigits ? `tel:${phoneDigits}` : site.telUrl;
  const sold = item.status === "sold";
  const location = [item.area, item.city].filter(Boolean).join(", ");
  const main = mainOf(item.category);
  const catHref = categoryHref(item.category);
  const condition = ["New", "Like New", "Good Used", "For Parts / Repair"].includes(item.condition) ? item.condition : "Good Used";

  let related = [];
  try {
    const res = await apiFetch(`/api/listings?category=${encodeURIComponent(item.category)}&size=7`);
    related = (res.items || []).filter((i) => i.slug !== item.slug).slice(0, 6);
  } catch {}

  root.innerHTML = `<div data-chrome="top"></div>
    <main class="container page-content detail-page">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a><span aria-hidden="true">/</span>
        ${main ? `<a href="${catHref}">${esc(main.name)}</a><span aria-hidden="true">/</span>` : ""}
        <a href="${catHref}">${esc(item.category)}</a><span aria-hidden="true">/</span>
        <span aria-current="page">${esc(item.title)}</span>
      </nav>
      <div class="detail-layout">
        <div class="detail-left">
          ${galleryHtml(item)}
          <section class="detail-block">
            <h2>Description</h2>
            <p class="detail-description">${esc(item.description || "No description provided. Contact the seller for details.").replace(/\n/g, "<br>")}</p>
          </section>
        </div>
        <aside class="detail-right">
          <div class="detail-summary">
            ${sold ? '<div class="detail-sold-banner"><strong>Sold</strong><span>This item is no longer available. Browse similar stock or ask us to source one.</span></div>' : ""}
            <span class="badge-kicker detail-condition">${sold ? "Sold" : esc(condition)}</span>
            <h1>${esc(item.title)}</h1>
            <p class="detail-price${sold ? " is-sold" : ""}">${esc(formatPrice(item.price, item.currency || "Rs"))}</p>
            <p class="detail-location">${icon("pin", 14)}<span>${esc(location || "{{serviceArea}}")}</span><span class="dot-sep">·</span><a href="${catHref}">${esc(item.category)}</a></p>
            ${item.seller_name ? `<p class="detail-seller">Listed by <strong>${esc(item.seller_name)}</strong></p>` : ""}
            <div class="detail-actions">
              ${sold
                ? `<a class="btn btn-primary" href="${catHref}">Browse similar stock</a>`
                : `<a class="btn btn-success" href="${waHref}" target="_blank" rel="noopener">${icon("whatsapp", 20)} WhatsApp seller</a>
                   <a class="btn btn-primary" href="${callHref}">${icon("phone", 18)} Call seller</a>`}
            </div>
            <p class="detail-note">${sold
              ? "This listing was marked sold and is kept for reference. We can help find a similar item."
              : `Inspect before paying. Eligible used appliances sold by us include a <a href="/warranty-policy">15-day checking warranty</a>. Seller contact details are displayed publicly on this listing.`}</p>
          </div>
          <div class="detail-meta-box">
            <div><span>Condition</span><strong>${esc(condition)}</strong></div>
            <div><span>Category</span><a href="${catHref}">${esc(item.category)}</a></div>
            <div><span>Area</span><strong>${esc(location || "—")}</strong></div>
            ${!sold && phoneDigits ? `<div><span>Phone</span><a href="${esc(callHref)}">${esc(item.seller_phone)}</a></div>` : ""}
            <div><span>Listed</span><strong>${esc(String(item.created_at || "").slice(0, 10) || "Recently")}</strong></div>
          </div>
          <div class="detail-help">
            <span class="eyebrow">Need help?</span>
            <p>Our team can help arrange viewing, delivery or find a similar item.</p>
            <a class="btn btn-outline" data-site-wa data-help-wa data-wa-text="Assalam o Alaikum! I have a question about &quot;${esc(item.title)}&quot;." href="{{waUrl}}" target="_blank" rel="noopener">Message {{siteName}}</a>
          </div>
        </aside>
      </div>
      ${related.length ? `<section class="detail-related"><div class="section-head"><h2>More in ${esc(item.category)}</h2><a class="section-link" href="${catHref}">See all ${icon("arrowRight", 14)}</a></div><div class="grid">${related.map((i) => listingCard(i, { showCategory: false })).join("")}</div></section>` : ""}
    </main><div data-chrome="bottom"></div>`;

  applySiteToDom(root);
  initLayout();
  fillStaticIcons(root);

  // Build the WhatsApp link with item-specific text at click time so it works
  // even if admin settings arrive after this page was rendered.
  root.querySelector("[data-help-wa]")?.addEventListener("click", (e) => {
    const digits = getSiteSettings().whatsappDigits;
    if (!digits) return;
    e.preventDefault();
    window.open(`${WA_BASE}${digits}?text=${encodeURIComponent(e.currentTarget.dataset.waText || "")}`, "_blank", "noopener");
  });

  root.querySelectorAll(".detail-thumb").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mainImg = root.querySelector("#detail-main-img");
      if (mainImg) mainImg.src = btn.dataset.src;
      root.querySelectorAll(".detail-thumb").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  // Canonical title, description, Open Graph and JSON-LD are server-rendered
  // with SITE_URL in listingSeoHead; do not overwrite document.title here.
}
