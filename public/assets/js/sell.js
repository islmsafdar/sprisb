// 3-step listing form: photos, product details, seller details, with live preview.
import { apiFetch } from "./api.js";
import { initLayout } from "./layout.js";
import { escapeHtml, formatPrice, categorySlug, fillStaticIcons } from "./ui.js";
import { getMains, childrenOf, catByName, catBySlug } from "./catalog.js";
import { categoryArt } from "./icons.js";
import { prepareImages } from "./image.js";
import { getAreas } from "./areas.js";

initLayout();
fillStaticIcons();

const form = document.getElementById("sell-form");
const statusEl = document.getElementById("status");
const submitBtn = document.getElementById("submit-btn");
const uploadBox = document.getElementById("upload-box");
const imagesInput = document.getElementById("images");
const cameraInput = document.getElementById("camera-input");
const previewsEl = document.getElementById("photo-previews");
const previewCard = document.getElementById("sell-preview-card");
const MAX_PHOTOS = 5;
let photos = [];
let step = 1;
let previewUrls = [];

function val(id) { return document.getElementById(id)?.value.trim() || ""; }

function setStatus(text, isError = false) {
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.className = "sell-status" + (isError ? " is-error" : "");
}

function showStep(n) {
  step = n;
  document.querySelectorAll(".sell-step-panel").forEach((el) => { el.hidden = Number(el.dataset.step) !== n; });
  document.querySelectorAll("[data-step-dot]").forEach((el) => {
    const s = Number(el.dataset.stepDot);
    el.classList.toggle("active", s === n);
    el.classList.toggle("done", s < n);
  });
}

function renderPreviews() {
  if (!previewsEl) return;
  for (const u of previewUrls) URL.revokeObjectURL(u);
  previewUrls = [];
  previewsEl.innerHTML = "";
  photos.forEach((file, i) => {
    const url = URL.createObjectURL(file);
    previewUrls.push(url);
    const el = document.createElement("div");
    el.className = "photo-preview" + (i === 0 ? " cover" : "");
    el.innerHTML = `<img src="${url}" alt="Photo ${i + 1}" loading="lazy">${i === 0 ? '<span class="cover-tag">Cover</span>' : ""}<button type="button" aria-label="Remove photo ${i + 1}">×</button>`;
    el.querySelector("button").addEventListener("click", () => { photos.splice(i, 1); renderPreviews(); updatePreview(); });
    previewsEl.appendChild(el);
  });
}

function addFiles(fileList) {
  const incoming = [...(fileList || [])].filter((f) => f.type.startsWith("image/"));
  if (!incoming.length) return;
  const room = MAX_PHOTOS - photos.length;
  if (room <= 0) { setStatus("You can add up to 5 photos.", true); return; }
  photos = [...photos, ...incoming.slice(0, room)];
  setStatus(incoming.length > room ? `Only the first ${MAX_PHOTOS} photos were added.` : "");
  renderPreviews();
  updatePreview();
}

function bindUpload() {
  uploadBox?.addEventListener("click", (e) => { if (!e.target.closest("button")) imagesInput?.click(); });
  uploadBox?.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); imagesInput?.click(); } });
  uploadBox?.addEventListener("dragover", (e) => { e.preventDefault(); uploadBox.classList.add("dragging"); });
  uploadBox?.addEventListener("dragleave", () => uploadBox.classList.remove("dragging"));
  uploadBox?.addEventListener("drop", (e) => { e.preventDefault(); uploadBox.classList.remove("dragging"); addFiles(e.dataTransfer?.files); });
  imagesInput?.addEventListener("change", () => { addFiles(imagesInput.files); imagesInput.value = ""; });
  cameraInput?.addEventListener("change", () => { addFiles(cameraInput.files); cameraInput.value = ""; });
  document.getElementById("gallery-btn")?.addEventListener("click", (e) => { e.stopPropagation(); imagesInput?.click(); });
  document.getElementById("camera-btn")?.addEventListener("click", (e) => { e.stopPropagation(); cameraInput?.click(); });
}

function updatePreview() {
  if (!previewCard) return;
  const title = val("title") || "Your item title";
  const price = val("price");
  const category = val("category");
  const condition = val("condition") || "Good Used";
  const city = val("city") || getAreas()[0]?.name || "";
  const area = val("area");
  const cover = previewUrls[0] || "";
  previewCard.innerHTML = `<div class="card">
    <div class="card-media">${cover
      ? `<img src="${cover}" alt="Cover preview">`
      : `<div class="media-placeholder">${categoryArt(categorySlug(category))}<span class="media-cat">${escapeHtml(title.slice(0, 28))}</span></div>`
    }<span class="card-badge">${escapeHtml(condition)}</span></div>
    <div class="card-body">
      <h3 class="card-title">${escapeHtml(title)}</h3>
      <div class="card-category">${escapeHtml(category || "Choose a category")}</div>
      <div class="card-price">${escapeHtml(formatPrice(price ? Number(price) : null))}</div>
      <div class="card-meta">${escapeHtml([area, city].filter(Boolean).join(", "))}</div>
      ${val("seller_name") ? `<div class="card-seller">Listed by ${escapeHtml(val("seller_name"))}</div>` : ""}
    </div>
  </div>`;
}

function validateStep(n) {
  if (n === 1 && !photos.length) { setStatus("Add at least one photo to continue.", true); return false; }
  if (n === 2) {
    if (val("title").length < 4) { setStatus("Please enter a title of at least 4 characters.", true); return false; }
    if (val("description").length < 10) { setStatus("Please add a short description (at least 10 characters).", true); return false; }
    if (!val("category")) { setStatus("Please choose a category.", true); return false; }
  }
  if (n === 3) {
    if (val("seller_name").length < 2) { setStatus("Please enter your name.", true); return false; }
    const digits = val("seller_phone").replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) { setStatus("Please enter a valid phone number (7–15 digits).", true); return false; }
  }
  setStatus("");
  return true;
}

function firstInvalidStep() {
  if (!photos.length) return 1;
  if (val("title").length < 4 || val("description").length < 10 || !val("category")) return 2;
  const digits = val("seller_phone").replace(/\D/g, "");
  if (val("seller_name").length < 2 || digits.length < 7 || digits.length > 15) return 3;
  return 0;
}

async function loadCategories() {
  const select = document.getElementById("category");
  if (!select) return;
  const chosen = select.value;
  const mains = getMains();
  const preset = new URLSearchParams(location.search.slice(1)).get("category");
  const build = (rows) => '<option value="">Choose a category</option>' + rows.map((m) => {
    const kids = childrenOf(m.slug);
    const opt = (name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`;
    if (!kids.length) return opt(m.name);
    return `<optgroup label="${escapeHtml(m.name)}">${opt(m.name)}${kids.map((s) => opt(s.name)).join("")}</optgroup>`;
  }).join("");
  select.innerHTML = build(mains);
  const matchChoice = (name) => name && (catByName(name) || catBySlug(name));
  if (chosen && matchChoice(chosen)) { select.value = chosen; updatePreview(); return; }
  if (preset) {
    const cat = catByName(preset) || catBySlug(preset);
    if (cat) { select.value = cat.name; updatePreview(); return; }
  }
  try {
    const res = await apiFetch("/api/categories");
    if (!res.mains?.length) return;
    const fresh = res.mains.map((m) => ({ ...m, children: (res.tree?.[m.slug] || []).map((s) => res.categories.find((c) => c.slug === s)).filter(Boolean) }));
    const list = fresh.flatMap((m) => [m.name, ...m.children.map((s) => s.name)]);
    const current = select.value;
    select.innerHTML = '<option value="">Choose a category</option>' + fresh.map((m) =>
      `<optgroup label="${escapeHtml(m.name)}"><option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>${
        m.children.map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join("")
      }</optgroup>`
    ).join("");
    if (current && list.includes(current)) select.value = current;
    else if (preset && list.some((n) => n.toLowerCase() === preset.toLowerCase())) {
      select.value = list.find((n) => n.toLowerCase() === preset.toLowerCase());
    }
  } catch {}
  updatePreview();
}

async function submitForm(e) {
  e.preventDefault();
  const bad = firstInvalidStep();
  if (bad) { showStep(bad); validateStep(bad); return; }
  submitBtn.disabled = true;
  setStatus("Preparing photos and submitting…");
  try {
    const { originals, thumbs } = await prepareImages(photos, MAX_PHOTOS);
    const payload = new FormData(form);
    payload.delete("images");
    for (const f of originals) payload.append("images", f, "photo.webp");
    for (const f of thumbs) payload.append("thumbs", f, "thumb.webp");
    if (!payload.get("whatsapp")) payload.set("whatsapp", String(payload.get("seller_phone") || ""));
    if (window.__TURNSTILE_SITE_KEY) {
      const token = window.turnstile?.getResponse?.() || "";
      if (!token) throw new Error("Please complete the spam check.");
      payload.set("cf-turnstile-response", token);
    }
    const result = await apiFetch("/api/listings", { method: "POST", body: payload });
    window.turnstile?.reset?.();
    form.reset();
    photos = [];
    renderPreviews();
    showStep(1);
    updatePreview();
    statusEl.innerHTML = `<strong>Submitted for review — #${escapeHtml(result.id || "")}</strong><p>Our team will check your ad before it appears publicly. For an immediate cash offer, send your photos on WhatsApp.</p><div class="sell-cta-row"><a class="btn btn-primary" href="/">Browse stock</a><button type="button" class="btn btn-outline" id="post-another-btn">Post another item</button></div>`;
    statusEl.className = "sell-success";
    submitBtn.disabled = false;
    document.getElementById("post-another-btn")?.addEventListener("click", () => {
      statusEl.textContent = "";
      statusEl.className = "sell-status";
      showStep(1);
    });
  } catch (err) {
    setStatus(err.message || "Could not submit your ad.", true);
    submitBtn.disabled = false;
  }
}

function initTurnstile() {
  const key = window.__TURNSTILE_SITE_KEY;
  const slot = document.getElementById("turnstile-slot");
  if (!key || !slot) return;
  const tryRender = () => {
    if (window.turnstile?.render && !slot.dataset.rendered) {
      window.turnstile.render(slot, { sitekey: key });
      slot.dataset.rendered = "1";
      return true;
    }
    return false;
  };
  if (!tryRender()) {
    const timer = setInterval(() => { if (tryRender()) clearInterval(timer); }, 200);
    setTimeout(() => clearInterval(timer), 10000);
  }
}

bindUpload();
initTurnstile();
document.querySelectorAll("[data-go-step]").forEach((btn) => btn.addEventListener("click", () => {
  const next = Number(btn.dataset.goStep);
  if (next > step && !validateStep(step)) return;
  showStep(next);
  window.scrollTo({ top: 0, behavior: "smooth" });
}));
function loadCities() {
  const select = document.getElementById("city");
  if (!select) return;
  const chosen = select.value;
  const areas = getAreas();
  select.innerHTML = areas.map((a) => `<option value="${escapeHtml(a.name)}">${escapeHtml(a.name)}</option>`).join("");
  if (chosen && areas.some((a) => a.name === chosen)) select.value = chosen;
}

loadCities();
form?.addEventListener("input", updatePreview);
form?.addEventListener("change", updatePreview);
form?.addEventListener("submit", submitForm);
loadCategories();
updatePreview();
