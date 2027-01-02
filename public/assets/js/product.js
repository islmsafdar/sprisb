// Listing detail page: gallery, condition, price, WhatsApp/call actions, JSON-LD and related stock.
import { initLayout } from "./layout.js";
import { categories, escapeHtml, fillStaticIcons, formatPrice, listingCard } from "./ui.js";
import { icon } from "./icons.js";
import { apiFetch } from "./api.js";
import { getSiteSettings, applySiteToDom } from "./site.js";

const WA_BASE = "https://wa.me/";
const siteWaHref = (text) => {
  const digits = getSiteSettings().whatsappDigits;
  return digits ? `${WA_BASE}${digits}?text=${encodeURIComponent(text)}` : "/contact";
};

function categorySlug(name) {
  return categories.find((c) => c.name.toLowerCase() === String(name || "").toLowerCase())?.slug || "all";
}

function galleryHtml(item) {
  const imgs = (item.images || [])
    .map((i) => ({ url: i.url || i.thumb, thumb: i.thumb || i.url }))
    .filter((i) => i.url);
  if (!imgs.length) {
    return `<div class="detail-gallery"><div class="detail-main"><div class="media-placeholder" data-cat="${escapeHtml(categorySlug(item.category))}">${icon("box", 48)}<span class="media-cat">${escapeHtml(item.title.slice(0, 36))}</span></div></div></div>`;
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
        <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/buy">Home</a><span aria-hidden="true">/</span><span aria-current="page">Listing not found</span></nav>
        <header class="page-hero"><span class="eyebrow">404</span><h1>Listing not found</h1><p class="page-lead">This item may have been sold or removed. Browse current stock instead.</p>
        <div class="sell-cta-row"><a class="btn btn-primary" href="/buy">Browse all stock</a><a class="btn btn-outline" href="/sell">Sell your item</a></div></header>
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
  const location = [item.area, item.city].filter(Boolean).join(", ");
  const catHref = `/buy/${categorySlug(item.category)}`;
  const condition = ["New", "Like New", "Good Used", "For Parts / Repair"].includes(item.condition) ? item.condition : "Good Used";

  let related = [];
  try {
    const res = await apiFetch(`/api/listings?category=${encodeURIComponent(item.category)}&size=7`);
    related = (res.items || []).filter((i) => i.slug !== item.slug).slice(0, 6);
  } catch {}

  root.innerHTML = `<div data-chrome="top"></div>
    <main class="container page-content detail-page">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/buy">Home</a><span aria-hidden="true">/</span>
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
            <span class="badge-kicker detail-condition">${esc(condition)}</span>
            <h1>${esc(item.title)}</h1>
            <p class="detail-price">${esc(formatPrice(item.price, item.currency || "Rs"))}</p>
            <p class="detail-location">${icon("pin", 14)}<span>${esc(location || "{{serviceArea}}")}</span><span class="dot-sep">·</span><a href="${catHref}">${esc(item.category)}</a></p>
            ${item.seller_name ? `<p class="detail-seller">Listed by <strong>${esc(item.seller_name)}</strong></p>` : ""}
            <div class="detail-actions">
              <a class="btn btn-success" href="${waHref}" target="_blank" rel="noopener">${icon("whatsapp", 20)} WhatsApp seller</a>
              <a class="btn btn-primary" href="${callHref}">${icon("phone", 18)} Call seller</a>
            </div>
            <p class="detail-note">Inspect before paying. Eligible used appliances sold by us include a <a href="/warranty-policy">15-day checking warranty</a>. Seller contact details are displayed publicly on this listing.</p>
          </div>
          <div class="detail-meta-box">
            <div><span>Condition</span><strong>${esc(condition)}</strong></div>
            <div><span>Category</span><a href="${catHref}">${esc(item.category)}</a></div>
            <div><span>Area</span><strong>${esc(location || "—")}</strong></div>
            ${phoneDigits ? `<div><span>Phone</span><a href="${esc(callHref)}">${esc(item.seller_phone)}</a></div>` : ""}
            <div><span>Listed</span><strong>${esc(String(item.created_at || "").slice(0, 10) || "Recently")}</strong></div>
          </div>
          <div class="detail-help">
            <span class="eyebrow">Need help?</span>
            <p>Our team can help arrange viewing, delivery or find a similar item.</p>
            <a class="btn btn-outline" href="${siteWaHref(`Assalam o Alaikum! I have a question about "${item.title}".`)}" target="_blank" rel="noopener">Message {{siteName}}</a>
          </div>
        </aside>
      </div>
      ${related.length ? `<section class="detail-related"><div class="section-head"><h2>More in ${esc(item.category)}</h2><a class="section-link" href="${catHref}">See all ${icon("arrowRight", 14)}</a></div><div class="grid">${related.map((i) => listingCard(i, { showCategory: false })).join("")}</div></section>` : ""}
    </main><div data-chrome="bottom"></div>`;

  applySiteToDom(root);
  initLayout();
  fillStaticIcons(root);

  root.querySelectorAll(".detail-thumb").forEach((btn) => {
    btn.addEventListener("click", () => {
      const main = root.querySelector("#detail-main-img");
      if (main) main.src = btn.dataset.src;
      root.querySelectorAll(".detail-thumb").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${window.location.origin}/buy` },
        { "@type": "ListItem", position: 2, name: item.category, item: `${window.location.origin}${catHref}` },
        { "@type": "ListItem", position: 3, name: item.title, item: `${window.location.origin}/listing/${encodeURIComponent(item.slug)}` },
      ] },
      { "@type": "Product", name: item.title, description: (item.description || "").slice(0, 155),
        image: (item.images || []).map((i) => i.url || i.thumb).filter(Boolean), category: item.category,
        offers: { "@type": "Offer", priceCurrency: item.currency || "PKR", price: item.price ?? undefined,
          availability: "https://schema.org/InStock" } },
    ],
  };
  let tag = document.getElementById("demo-jsonld");
  if (!tag) { tag = document.createElement("script"); tag.id = "demo-jsonld"; tag.type = "application/ld+json"; document.head.appendChild(tag); }
  tag.textContent = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
  document.title = `${item.title} — ${formatPrice(item.price, item.currency || "Rs")} | CompanyName`;
}
