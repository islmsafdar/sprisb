// Admin sign-in form.
import { initLayout } from "./layout.js";

initLayout();

const form = document.getElementById("admin-login-form");
const statusEl = document.getElementById("admin-login-status");

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true;
  statusEl.textContent = "Signing in…";
  statusEl.className = "sell-status";
  try {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: form.password.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Sign in failed");
    location.replace("/admin");
  } catch (err) {
    statusEl.textContent = err.message;
    statusEl.className = "sell-status is-error";
    btn.disabled = false;
  }
});
