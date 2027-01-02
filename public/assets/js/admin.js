// Admin site management (page is gated by Cloudflare Access).
import { apiFetch } from "./api.js";
import { initLayout, loadTicker, applySiteSettings, applyPageSettings, footerCols, shopCats, priceGuides, legalLinks, footerLinkKey } from "./layout.js";
import { renderStaticSections, escapeHtml, formatPrice } from "./ui.js";

initLayout();
renderStaticSections();

const sectionToggles = [...document.querySelectorAll(".admin-toggle")];
for (const toggle of sectionToggles) {
  toggle.addEventListener("click", () => {
    const willOpen = toggle.getAttribute("aria-expanded") !== "true";
    for (const t of sectionToggles) {
      const open = t === toggle && willOpen;
      t.setAttribute("aria-expanded", String(open));
      const body = document.getElementById(t.getAttribute("aria-controls"));
      if (body) body.hidden = !open;
    }
  });
}

const list = document.getElementById("admin-list");
const pager = document.getElementById("admin-pager");
const searchInput = document.getElementById("admin-search");
const modal = document.getElementById("admin-modal");
const buttons = [...document.querySelectorAll(".tabs button")];
let current = "pending";
let page = 1;
let pages = 0;
let counts = {};
let searchTimer = 0;
let currentItems = [];

const waDigits = (s) => String(s || "").replace(/\D/g, "");
const waHref = (item) => {
  const d = waDigits(item.whatsapp || item.seller_phone);
  return d ? `https://wa.me/${d}` : "";
};

function closeModal() {
  if (modal) modal.hidden = true;
}

function openModal(item) {
  if (!modal) return;
  const wa = waHref(item);
  const photos = (item.images || []).map((i) => `<img src="${escapeHtml(i.url)}" alt="" loading="lazy">`).join("");
  modal.innerHTML = `<div class="admin-modal-card">
    <div class="admin-modal-head">
      <strong>Listing #${escapeHtml(item.id)} · ${escapeHtml(item.status)}</strong>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close details">×</button>
    </div>
    <div class="admin-modal-body">
      ${photos ? `<div class="admin-modal-photos">${photos}</div>` : ""}
      <h3>${escapeHtml(item.title)} — ${escapeHtml(formatPrice(item.price))}</h3>
      <p class="muted">${escapeHtml(item.category)} · ${escapeHtml(item.city)}${item.area ? ", " + escapeHtml(item.area) : ""} · ${escapeHtml(item.condition || "")} · ${item.featured ? "Featured" : "Not featured"}</p>
      <p class="admin-modal-desc">${escapeHtml(item.description || "No description provided.").replace(/\n/g, "<br>")}</p>
      <p><strong>Seller:</strong> ${escapeHtml(item.seller_name || "")} · <span class="mono">${escapeHtml(item.seller_phone || "")}</span>
        ${wa ? `<a class="btn-small" href="${escapeHtml(wa)}" target="_blank" rel="noopener">WhatsApp seller</a>` : ""}
        ${item.seller_phone ? `<a class="btn-small" href="tel:${encodeURIComponent(item.seller_phone)}">Call seller</a>` : ""}</p>
    </div>
  </div>`;
  modal.hidden = false;
  modal.querySelector("[data-close-modal]")?.addEventListener("click", closeModal);
}

modal?.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close-modal]")) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal && !modal.hidden) closeModal(); });

function renderTabs() {
  buttons.forEach((b) => {
    const status = b.dataset.status;
    b.classList.toggle("active", status === current);
    const n = counts[status];
    b.textContent = Number.isFinite(n) ? `${status[0].toUpperCase() + status.slice(1)} (${n})` : status[0].toUpperCase() + status.slice(1);
  });
}

function renderPager() {
  if (!pager) return;
  if (pages <= 1) { pager.innerHTML = ""; return; }
  pager.innerHTML = `
    <button type="button" class="btn-small" data-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>← Prev</button>
    <span class="muted">Page ${page} of ${pages}</span>
    <button type="button" class="btn-small" data-page="${page + 1}" ${page >= pages ? "disabled" : ""}>Next →</button>`;
}

async function load(status, nextPage = 1) {
  current = status;
  page = Math.max(1, nextPage);
  renderTabs();
  list.innerHTML = "<p class='muted'>Loading…</p>";
  if (pager) pager.innerHTML = "";
  try {
    const params = new URLSearchParams({ status, page: String(page) });
    if (searchInput?.value.trim()) params.set("q", searchInput.value.trim());
    const { items, counts: c, pages: totalPages } = await apiFetch(`/api/admin/listings?${params}`);
    counts = c || counts;
    pages = totalPages || 0;
    renderTabs();
    if (!items.length) {
      currentItems = [];
      list.innerHTML = `<p class="muted">${searchInput?.value.trim() ? "No matching listings." : `No ${status} listings.`}</p>`;
      return;
    }
    currentItems = items;
    list.innerHTML = items.map((item) => `
      <div class="admin-row" data-id="${item.id}">
        ${item.images?.[0]?.thumb ? `<img class="admin-row-thumb" src="${escapeHtml(item.images[0].thumb)}" alt="" loading="lazy">` : ""}
        <div>
          <strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(formatPrice(item.price))}${item.featured ? ' <span class="admin-featured-badge">Featured</span>' : ""}${item.status === "sold" ? ' <span class="admin-featured-badge">Sold · hidden from frontpage</span>' : ""}<br>
          <span class="muted">${escapeHtml(item.category)} · ${escapeHtml(item.city)} · ${escapeHtml(item.seller_name)} · ${escapeHtml(item.seller_phone || "")}</span>
        </div>
        <div class="admin-actions">
          <button class="btn-small" data-action="details">Details</button>
          ${waHref(item) ? `<a class="btn-small" href="${escapeHtml(waHref(item))}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
          ${item.status !== "live" ? '<button class="btn-small" data-action="live">Approve</button>' : ""}
          ${item.status === "live" ? `<button class="btn-small" data-action="feature">${item.featured ? "Unfeature" : "Feature"}</button>` : ""}
          ${item.status !== "sold" ? '<button class="btn-small" data-action="sold">Mark sold</button>' : ""}
          ${item.status !== "rejected" ? '<button class="btn-small" data-action="rejected">Reject</button>' : ""}
          <button class="btn-danger" data-action="delete">Delete</button>
        </div>
      </div>`).join("");
    renderPager();
  } catch (err) {
    list.innerHTML = `<p style="color:var(--critical)">${escapeHtml(err.message)}</p>`;
  }
}

list.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.closest(".admin-row").dataset.id;
  const action = btn.dataset.action;
  if (action === "details") {
    const item = currentItems.find((i) => String(i.id) === String(id));
    if (item) openModal(item);
    return;
  }
  const confirmMsg = action === "sold"
    ? `Mark listing #${id} as sold? It will be removed from the frontpage but stay in the Sold tab.`
    : `Set listing #${id} to ${action}?`;
  if (action !== "delete" && !confirm(confirmMsg)) return;
  if (action === "feature") {
    const row = btn.closest(".admin-row");
    const isFeatured = !!row.querySelector(".admin-featured-badge");
    btn.disabled = true;
    try {
      await apiFetch(`/api/admin/listings/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ featured: !isFeatured }),
      });
      load(current, page);
    } catch (err) { alert(err.message); btn.disabled = false; }
    return;
  }
  if (action === "delete" && !confirm(`Permanently delete listing #${id} and its images?`)) return;

  btn.disabled = true;
  try {
    if (action === "delete") await apiFetch(`/api/admin/listings/${id}`, { method: "DELETE" });
    else await apiFetch(`/api/admin/listings/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: action }),
    });
    load(current, page);
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
  }
});

buttons.forEach((b) => b.addEventListener("click", () => load(b.dataset.status, 1)));
pager?.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-page]");
  if (btn && !btn.disabled) load(current, Number(btn.dataset.page));
});
searchInput?.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => load(current, 1), 300);
});
searchInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { clearTimeout(searchTimer); load(current, 1); }
});
load("pending");

const tickerInput = document.getElementById("ticker-lines");
const tickerSave = document.getElementById("ticker-save-btn");
const tickerStatus = document.getElementById("ticker-status");

async function loadTickerText() {
  try {
    const { lines } = await apiFetch("/api/admin/ticker");
    tickerInput.value = (lines || []).join("\n");
  } catch (err) {
    tickerStatus.textContent = `Could not load ticker: ${err.message}`;
  }
}

tickerSave.addEventListener("click", async () => {
  const lines = tickerInput.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (!lines.length) {
    tickerStatus.textContent = "Enter at least one announcement.";
    return;
  }
  tickerSave.disabled = true;
  tickerStatus.textContent = "Saving…";
  try {
    const { lines: saved } = await apiFetch("/api/admin/ticker", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lines }),
    });
    tickerInput.value = saved.join("\n");
    tickerStatus.textContent = "Saved. Ticker updated across the site.";
    loadTicker();
  } catch (err) {
    tickerStatus.textContent = `Save failed: ${err.message}`;
  } finally {
    tickerSave.disabled = false;
  }
});

loadTickerText();

const catList = document.getElementById("admin-category-list");
const catSave = document.getElementById("cat-settings-save-btn");
const catStatus = document.getElementById("cat-settings-status");

async function loadCategorySettings() {
  try {
    const { categories, settings, allCategories = [] } = await apiFetch("/api/category-settings");
    const children = {};
    for (const c of allCategories) {
      if (c.parent_id) children[c.parent_id] = (children[c.parent_id] || 0) + 1;
    }
    catList.innerHTML = categories.map((c, i) => {
      const cfg = settings[c.slug] || { show: true, count: 10 };
      const subCount = children[c.id] || 0;
      return `<div class="admin-cat-row" data-slug="${escapeHtml(c.slug)}">
        <span class="admin-cat-num">${i + 1}.</span>
        <span class="admin-cat-name">${escapeHtml(c.name || c.slug)}${subCount ? ` <small class="muted">(${subCount} subcategories)</small>` : ""}</span>
        <label class="admin-cat-check"><input type="checkbox" data-cat-show ${cfg.show !== false ? "checked" : ""}><span>Show on frontpage</span></label>
        <label class="admin-cat-count"><input type="number" data-cat-count min="1" max="24" value="${cfg.count}"><span>items on frontpage</span></label>
      </div>`;
    }).join("");
  } catch (err) {
    catList.innerHTML = `<p style="color:var(--critical)">Could not load categories: ${escapeHtml(err.message)}</p>`;
  }
}

catSave.addEventListener("click", async () => {
  const settings = {};
  for (const row of catList.querySelectorAll(".admin-cat-row")) {
    const count = Math.min(24, Math.max(1, Math.round(Number(row.querySelector("[data-cat-count]")?.value) || 10)));
    settings[row.dataset.slug] = { show: row.querySelector("[data-cat-show]")?.checked !== false, count };
  }
  catSave.disabled = true;
  catStatus.textContent = "Saving…";
  try {
    await apiFetch("/api/admin/category-settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    catStatus.textContent = `Saved ${Object.keys(settings).length} categories.`;
  } catch (err) {
    catStatus.textContent = `Save failed: ${err.message}`;
  } finally {
    catSave.disabled = false;
  }
});

loadCategorySettings();

// ---------- Service areas ----------
const areaList = document.getElementById("admin-area-list");
const areaAddBtn = document.getElementById("area-add-btn");
const areaSaveBtn = document.getElementById("area-save-btn");
const areaStatus = document.getElementById("area-settings-status");

const slugify = (s) => String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

function areaRowMarkup(area = {}) {
  const blocks = (area.blocks || []).map((b) => `${b[0] || ""} | ${b[1] || ""}`).join("\n");
  return `<div class="admin-area-row" data-area-row>
    <div class="admin-area-grid">
      <label class="field"><span>City / area name</span><input data-area-name maxlength="80" value="${escapeHtml(area.name || "")}" placeholder="e.g. Islamabad"></label>
      <label class="field"><span>URL slug</span><input data-area-slug maxlength="60" value="${escapeHtml(area.slug || "")}" placeholder="auto from name"></label>
    </div>
    <label class="field"><span>Short lead</span><input data-area-lead maxlength="200" value="${escapeHtml(area.lead || "")}" placeholder="One-line description"></label>
    <label class="field"><span>Local blocks (one per line)</span><textarea data-area-blocks rows="4" placeholder="F sectors | F-6, F-7, F-8">${escapeHtml(blocks)}</textarea></label>
    <button type="button" class="btn-danger" data-remove-area>Remove area</button>
  </div>`;
}

function collectAreas() {
  return [...(areaList?.querySelectorAll("[data-area-row]") || [])].map((row) => {
    const name = row.querySelector("[data-area-name]").value.trim();
    const slug = slugify(row.querySelector("[data-area-slug]").value.trim() || name);
    const lead = row.querySelector("[data-area-lead]").value.trim();
    const blocks = row.querySelector("[data-area-blocks]").value.split(/\r?\n/)
      .map((line) => line.split("|").map((s) => s.trim()))
      .filter(([label]) => label)
      .map(([label, detail]) => [label.slice(0, 80), (detail || "").slice(0, 200)]);
    return { name, slug, lead, blocks };
  }).filter((a) => a.name && a.slug);
}

areaList?.addEventListener("click", (e) => {
  if (e.target.closest("[data-remove-area]")) e.target.closest("[data-area-row]")?.remove();
});
areaList?.addEventListener("change", (e) => {
  if (!e.target.matches("[data-area-name]")) return;
  const row = e.target.closest("[data-area-row]");
  const slugInput = row?.querySelector("[data-area-slug]");
  if (slugInput && !slugInput.value.trim()) slugInput.value = slugify(e.target.value);
});
areaAddBtn?.addEventListener("click", () => {
  areaList.insertAdjacentHTML("beforeend", areaRowMarkup());
  areaList.lastElementChild?.querySelector("[data-area-name]")?.focus();
});
areaSaveBtn?.addEventListener("click", async () => {
  const areas = collectAreas();
  if (!areas.length) { areaStatus.textContent = "Add at least one area."; return; }
  const slugs = new Set();
  let duplicate = false;
  for (const a of areas) {
    if (slugs.has(a.slug)) { duplicate = true; break; }
    slugs.add(a.slug);
  }
  if (duplicate) {
    areaStatus.textContent = "Each area needs a unique URL slug.";
    return;
  }
  areaSaveBtn.disabled = true;
  areaStatus.textContent = "Saving…";
  try {
    const { areas: saved } = await apiFetch("/api/admin/areas", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ areas }),
    });
    areaList.innerHTML = saved.map(areaRowMarkup).join("");
    areaStatus.textContent = `Saved ${saved.length} areas. Refresh any open page to see them.`;
  } catch (err) {
    areaStatus.textContent = `Save failed: ${err.message}`;
  } finally {
    areaSaveBtn.disabled = false;
  }
});

async function loadAreaSettings() {
  if (!areaList) return;
  try {
    const { areas } = await apiFetch("/api/admin/areas");
    areaList.innerHTML = areas.map(areaRowMarkup).join("");
  } catch (err) {
    areaList.innerHTML = `<p style="color:var(--critical)">Could not load areas: ${escapeHtml(err.message)}</p>`;
  }
}

loadAreaSettings();

const siteFields = {
  siteName: document.getElementById("site-name-input"),
  tagline: document.getElementById("site-tagline-input"),
  contactPhone: document.getElementById("site-phone-input"),
  hours: document.getElementById("site-hours-input"),
  pickupArea: document.getElementById("site-pickup-input"),
  footerTagline: document.getElementById("site-footer-tagline-input"),
  whatsappMessage: document.getElementById("site-wa-message-input"),
};
const siteSave = document.getElementById("site-settings-save-btn");
const siteStatus = document.getElementById("site-settings-status");

async function loadSiteForm() {
  try {
    const { settings } = await apiFetch("/api/site-settings");
    for (const [key, el] of Object.entries(siteFields)) el.value = settings?.[key] || "";
  } catch (err) {
    siteStatus.textContent = `Could not load site settings: ${err.message}`;
  }
}

siteSave.addEventListener("click", async () => {
  const payload = Object.fromEntries(Object.entries(siteFields).map(([key, el]) => [key, el.value.trim()]));
  siteSave.disabled = true;
  siteStatus.textContent = "Saving…";
  try {
    const { settings } = await apiFetch("/api/admin/site-settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    for (const [key, el] of Object.entries(siteFields)) el.value = settings?.[key] || el.value;
    applySiteSettings(settings);
    siteStatus.textContent = "Saved. Site name, tagline and contact updated.";
  } catch (err) {
    siteStatus.textContent = `Save failed: ${err.message}`;
  } finally {
    siteSave.disabled = false;
  }
});

loadSiteForm();

const pageSelect = document.getElementById("page-select");
const pageFields = {
  title: document.getElementById("page-title-input"),
  tags: document.getElementById("page-tags-input"),
  description: document.getElementById("page-desc-input"),
  image: document.getElementById("page-image-input"),
  footerLabel: document.getElementById("page-footer-label-input"),
};
const pageSave = document.getElementById("page-save-btn");
const pageStatus = document.getElementById("page-settings-status");
const footerList = document.getElementById("admin-footer-list");
const footerSave = document.getElementById("footer-save-btn");
const footerStatus = document.getElementById("footer-settings-status");
let pageData = { pages: {}, footer: {} };

const footerGroups = [
  ...footerCols.map((c) => [c.title.replace(/&amp;/g, "&"), c.links]),
  ["Shop by category", shopCats],
  ["Price guides", priceGuides],
  ["Legal", legalLinks],
];

function showPageFields() {
  const cfg = pageData.pages[pageSelect.value] || {};
  for (const [key, el] of Object.entries(pageFields)) el.value = cfg[key] || "";
}

function renderFooterLinks() {
  footerList.innerHTML = footerGroups.map(([group, links]) => `
    <div class="admin-footer-group">
      <div class="admin-footer-group-title">${escapeHtml(group)}</div>
      <div class="admin-footer-rows">${links.map(([label, href]) => {
        const key = footerLinkKey(label, href);
        const cfg = pageData.footer[key] || { show: true, label: "" };
        const plain = label.replace(/&amp;/g, "&");
        return `<div class="admin-footer-row" data-footer-key="${escapeHtml(key)}">
          <label class="admin-footer-check"><input type="checkbox" data-footer-show ${cfg.show !== false ? "checked" : ""}><span>${escapeHtml(plain)}</span></label>
          <span class="muted admin-footer-href">${escapeHtml(href)}</span>
          <input type="text" data-footer-label maxlength="80" placeholder="Custom label" value="${escapeHtml(cfg.label || "")}">
        </div>`;
      }).join("")}</div>
    </div>`).join("");
}

pageSelect.addEventListener("change", showPageFields);

pageSave.addEventListener("click", async () => {
  const path = pageSelect.value;
  pageData.pages[path] = Object.fromEntries(Object.entries(pageFields).map(([k, el]) => [k, el.value.trim()]));
  pageSave.disabled = true;
  pageStatus.textContent = "Saving…";
  try {
    const { settings } = await apiFetch("/api/admin/page-settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pageData),
    });
    pageData = settings;
    pageStatus.textContent = "Saved page SEO.";
    applyPageSettings(pageData);
  } catch (err) {
    pageStatus.textContent = `Save failed: ${err.message}`;
  } finally {
    pageSave.disabled = false;
  }
});

footerSave.addEventListener("click", async () => {
  for (const row of footerList.querySelectorAll(".admin-footer-row")) {
    pageData.footer[row.dataset.footerKey] = {
      show: row.querySelector("[data-footer-show]")?.checked !== false,
      label: row.querySelector("[data-footer-label]")?.value.trim() || "",
    };
  }
  footerSave.disabled = true;
  footerStatus.textContent = "Saving…";
  try {
    const { settings } = await apiFetch("/api/admin/page-settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pageData),
    });
    pageData = settings;
    renderFooterLinks();
    footerStatus.textContent = "Saved footer links.";
    applyPageSettings(pageData);
  } catch (err) {
    footerStatus.textContent = `Save failed: ${err.message}`;
  } finally {
    footerSave.disabled = false;
  }
});

async function loadPageData() {
  try {
    pageData = await apiFetch("/api/page-settings");
    const paths = Object.keys(pageData.pages || {});
    pageSelect.innerHTML = paths.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p === "/" ? "Home (/)" : p)}</option>`).join("");
    showPageFields();
    renderFooterLinks();
  } catch (err) {
    pageStatus.textContent = `Could not load pages: ${err.message}`;
  }
}

loadPageData();
