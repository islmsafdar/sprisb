// Theme toggle: default dark (matching the reference), switch to light, persisted in localStorage.
import { icon } from "./icons.js";

const KEY = "isp-theme";
export function currentTheme() {
  try { return localStorage.getItem(KEY) === "light" ? "light" : "dark"; }
  catch { return "dark"; }
}

export function applyTheme(mode) {
  const isDark = mode !== "light";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = isDark ? "dark" : "light";
  for (const btn of document.querySelectorAll("[data-theme-toggle]")) {
    btn.innerHTML = icon(isDark ? "moon" : "sun", 18);
    btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    btn.setAttribute("title", isDark ? "Light mode" : "Dark mode");
    btn.setAttribute("aria-pressed", String(isDark));
  }
}

export function initTheme() {
  applyTheme(currentTheme());
  if (window.__themeClickBound) return;
  window.__themeClickBound = true;
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-theme-toggle]");
    if (!btn) return;
    const next = currentTheme() === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch {}
    applyTheme(next);
  });
}
