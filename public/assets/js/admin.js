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
const buttons = [...document.querySelectorAll(".tabs button")];
let current = "pending";

async function load(status) {
  current = status;
  buttons.forEach((b) => b.classList.toggle("active", b.dataset.status === status));
  list.innerHTML = "<p class='muted'>Loading…</p>";
  try {
    const { items } = await apiFetch(`/api/admin/listings?status=${status}`);
    if (!items.length) { list.innerHTML = `<p class="muted">No ${status} listings.</p>`; return; }
    list.innerHTML = items.map((item) => `
      <div class="admin-row" data-id="${item.id}">
        <div>
          <strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(formatPrice(item.price))}<br>
          <span class="muted">${escapeHtml(item.category)} · ${escapeHtml(item.city)} · ${escapeHtml(item.seller_name)} · ${escapeHtml(item.seller_phone || "")}</span>
        </div>
        <div class="admin-actions">
          ${status !== "live" ? '<button class="btn-small" data-action="live">Approve</button>' : ""}
          ${status !== "sold" ? '<button class="btn-small" data-action="sold">Mark sold</button>' : ""}
          ${status !== "rejected" ? '<button class="btn-small" data-action="rejected">Reject</button>' : ""}
          <button class="btn-danger" data-action="delete">Delete</button>
        </div>
      </div>`).join("");
  } catch (err) {
    list.innerHTML = `<p style="color:var(--critical)">${escapeHtml(err.message)}</p>`;
  }
}

list.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.closest(".admin-row").dataset.id;
  const action = btn.dataset.action;
  if (action !== "delete" && !confirm(`Set listing #${id} to ${action}?`)) return;
  if (action === "delete" && !confirm(`Permanently delete listing #${id} and its images?`)) return;

  btn.disabled = true;
  try {
    if (action === "delete") await apiFetch(`/api/admin/listings/${id}`, { method: "DELETE" });
    else await apiFetch(`/api/admin/listings/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: action }),
    });
    load(current);
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
  }
});

buttons.forEach((b) => b.addEventListener("click", () => load(b.dataset.status)));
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
    const { categories, settings } = await apiFetch("/api/category-settings");
    catList.innerHTML = categories.map((c, i) => {
      const cfg = settings[c.slug] || { show: true, count: 10 };
      return `<div class="admin-cat-row" data-slug="${escapeHtml(c.slug)}">
        <span class="admin-cat-num">${i + 1}.</span>
        <span class="admin-cat-name">${escapeHtml(c.name || c.slug)}</span>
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
    pageSelect.innerHTML = paths.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p === "/buy" ? "Home (/buy)" : p)}</option>`).join("");
    showPageFields();
    renderFooterLinks();
  } catch (err) {
    pageStatus.textContent = `Could not load pages: ${err.message}`;
  }
}

loadPageData();
