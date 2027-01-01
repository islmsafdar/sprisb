// Admin moderation queue (page is gated by Cloudflare Access).
import { apiFetch } from "./api.js";
import { initLayout, loadTicker } from "./layout.js";
import { renderStaticSections, escapeHtml, formatPrice } from "./ui.js";

initLayout();
renderStaticSections();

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
    const { lines } = await apiFetch("/api/ticker");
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
