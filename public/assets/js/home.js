// Homepage carousel + browse / search / filter / paginate listings.
import { apiFetch, fetchAllListings } from "./api.js";
import { initLayout } from "./layout.js";
import { renderStaticSections, renderHomeCategories, listingCard, escapeHtml } from "./ui.js";
import { bannerArt } from "./icons.js";

const BANNER_BASE = new URL("../../assets/images/banners/", import.meta.url).href;

initLayout();
renderStaticSections();
const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
if (window.__homeCarouselTimer) { clearInterval(window.__homeCarouselTimer); window.__homeCarouselTimer = null; }

// ---------- Offers carousel ----------
const track = document.getElementById("carousel-track");
const slides = [...(track?.querySelectorAll(".slide") || [])];
const dotsEl = document.getElementById("carousel-dots");
let slideIndex = 0;

for (const el of document.querySelectorAll("[data-banner]")) {
  const tone = el.dataset.banner;
  const img = document.createElement("img");
  img.src = `${BANNER_BASE}banner-${tone}.webp`;
  img.alt = "";
  img.className = "banner-art";
  img.loading = "eager";
  img.decoding = "async";
  img.addEventListener("error", () => img.outerHTML = bannerArt(tone), { once: true });
  el.replaceWith(img);
}

if (slides.length) {
  const dots = slides.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "carousel-dot" + (i === 0 ? " active" : "");
    b.setAttribute("aria-label", `Go to slide ${i + 1}`);
    b.setAttribute("aria-current", i === 0 ? "true" : "false");
    b.addEventListener("click", () => showSlide(i, true));
    dotsEl?.appendChild(b);
    return b;
  });

  function showSlide(i, reset = false) {
    slideIndex = (i + slides.length) % slides.length;
    if (track) track.style.transform = `translate3d(-${slideIndex * 100}%, 0, 0)`;
    slides.forEach((s, n) => s.setAttribute("aria-hidden", String(n !== slideIndex)));
    dots.forEach((d, n) => {
      d.classList.toggle("active", n === slideIndex);
      d.setAttribute("aria-current", n === slideIndex ? "true" : "false");
    });
    if (reset) restartCarousel();
  }
  function restartCarousel() {
    if (window.__homeCarouselTimer) clearInterval(window.__homeCarouselTimer);
    window.__homeCarouselTimer = null;
    if (reducedMotion) return;
    window.__homeCarouselTimer = setInterval(() => showSlide(slideIndex + 1), 6000);
  }
  document.getElementById("carousel-prev")?.addEventListener("click", () => showSlide(slideIndex - 1, true));
  document.getElementById("carousel-next")?.addEventListener("click", () => showSlide(slideIndex + 1, true));
  showSlide(0, true);
  const carousel = document.getElementById("hero-carousel");
  carousel?.addEventListener("mouseenter", () => { if (window.__homeCarouselTimer) { clearInterval(window.__homeCarouselTimer); window.__homeCarouselTimer = null; } });
  carousel?.addEventListener("mouseleave", restartCarousel);
  carousel?.addEventListener("focusin", () => { if (window.__homeCarouselTimer) { clearInterval(window.__homeCarouselTimer); window.__homeCarouselTimer = null; } });
  carousel?.addEventListener("focusout", restartCarousel);
}

// ---------- Listings ----------
const form = document.getElementById("filters");
const results = document.getElementById("results");
const pagination = document.getElementById("pagination");

function activeParams() {
  return new URLSearchParams(location.search.slice(1));
}

function sectionParams() {
  const params = activeParams();
  params.delete("page");
  params.delete("size");
  return params;
}

function pageButtons(totalPages, currentPage) {
  const pages = new Set([1, totalPages, currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2]
    .filter((p) => p >= 1 && p <= totalPages));
  const list = [...pages].sort((a, b) => a - b);
  const frag = document.createDocumentFragment();
  let prev = 0;
  for (const p of list) {
    if (p - prev > 1) {
      const dots = document.createElement("span");
      dots.className = "muted";
      dots.textContent = "…";
      frag.appendChild(dots);
    }
    const btn = document.createElement("button");
    btn.className = "btn-small" + (p === currentPage ? " active" : "");
    btn.textContent = String(p);
    btn.onclick = () => go({ page: String(p) });
    frag.appendChild(btn);
    prev = p;
  }
  return frag;
}

async function load() {
  const chipParams = activeParams();
  const query = chipParams.toString() ? "?" + chipParams.toString() : "?page=1";
  document.querySelectorAll("#filter-chips .chip").forEach((chip) => {
    const cp = new URLSearchParams((chip.getAttribute("href") || "").split("?")[1] || "");
    const active = [...cp].length
      ? [...cp].every(([k, v]) => chipParams.get(k) === v)
      : !chipParams.has("condition") && !chipParams.has("max");
    chip.classList.toggle("active", active);
    if (active) chip.setAttribute("aria-current", "true");
    else chip.removeAttribute("aria-current");
  });
  try {
    const { items, total, page, pages } = await apiFetch(`/api/listings${query}`);
    const heroCount = document.getElementById("hero-count");
    if (heroCount) heroCount.textContent = String(total);
    if (results) results.innerHTML = items.length
      ? items.map((item) => listingCard(item, { showCategory: true })).join("")
      : '<p class="muted">No listings found. Try clearing your filters.</p>';

    if (pagination) {
      pagination.innerHTML = "";
      if (pages > 1) pagination.appendChild(pageButtons(pages, page));
    }
  } catch (err) {
    if (results) results.innerHTML = `<p class="muted">${escapeHtml(err.message)}</p>`;
  }
}

let sectionsToken = 0;
async function loadSections() {
  const token = ++sectionsToken;
  const params = sectionParams();
  const filtered = params.toString().length > 0;
  const linkParams = new URLSearchParams(params);
  linkParams.delete("category");
  const linkSuffix = linkParams.toString() ? "&" + linkParams.toString() : "";
  try {
    const [{ items }, catData] = await Promise.all([
      fetchAllListings(params.toString()),
      apiFetch("/api/category-settings"),
    ]);
    if (token !== sectionsToken) return;
    renderHomeCategories(catData, items, { filtered, linkParams: linkSuffix });
    const under = document.getElementById("under-results");
    if (under) {
      const underLink = document.querySelector("#under-10000 .section-link");
      if (underLink) underLink.setAttribute("href", "/?max=10000" + linkSuffix);
      under.innerHTML = items.filter((i) => i.price > 0 && i.price <= 10000).slice(0, 12).map((i) => listingCard(i, { showCategory: true })).join("");
      const prev = document.getElementById("under-prev");
      const next = document.getElementById("under-next");
      const syncNav = () => {
        if (prev) prev.disabled = under.scrollLeft <= 2;
        if (next) next.disabled = under.scrollLeft + under.clientWidth >= under.scrollWidth - 2;
      };
      if (!under.dataset.navBound) {
        under.dataset.navBound = "1";
        const step = () => (under.querySelector(".card")?.getBoundingClientRect().width || 180) + 12;
        prev?.addEventListener("click", () => under.scrollBy({ left: -step(), behavior: "smooth" }));
        next?.addEventListener("click", () => under.scrollBy({ left: step(), behavior: "smooth" }));
        under.addEventListener("scroll", syncNav, { passive: true });
      }
      syncNav();
    }
  } catch {}
}

function go(overrides = {}) {
  const next = activeParams();
  next.delete("page");
  if (form) for (const [k, v] of new FormData(form)) if (v) next.set(k, String(v));
  for (const [k, v] of Object.entries(overrides)) {
    if (v === null || v === undefined || v === "") next.delete(k);
    else next.set(k, String(v));
  }
  const qs = next.toString();
  history.pushState({}, "", "/" + (qs ? "?" + qs : ""));
  load();
  loadSections();
}

// Quick filter chips are mutually exclusive condition/price filters.
document.getElementById("filter-chips")?.addEventListener("click", (e) => {
  const chip = e.target.closest("a.chip");
  if (!chip || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const cp = new URLSearchParams((chip.getAttribute("href") || "").split("?")[1] || "");
  go({ condition: null, max: null, ...Object.fromEntries(cp) });
});

if (form) form.addEventListener("submit", (e) => { e.preventDefault(); go(); });
window.__homeReload = () => { load(); loadSections(); };
if (!window.__homePopstateBound) {
  window.__homePopstateBound = true;
  window.addEventListener("popstate", () => window.__homeReload?.());
}
load();
loadSections();
