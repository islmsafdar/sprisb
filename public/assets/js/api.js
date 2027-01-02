// Shared API client.
export async function apiFetch(path, options = {}) {
  const res = await fetch(path, options);
  let data;
  try { data = await res.json(); } catch { data = {}; }
  if (res.status === 401 && path.startsWith("/api/admin/") && path !== "/api/admin/login") {
    window.location.href = "/admin";
    throw new Error("Session expired. Please sign in again.");
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Fetch every page of live listings so homepage sections and price guides
// never silently ignore older stock.
export async function fetchAllListings(params = "") {
  const base = new URLSearchParams(params);
  base.set("size", "120");
  let items = [];
  let total = 0;
  for (let page = 1; page <= 500; page++) {
    const q = new URLSearchParams(base);
    q.set("page", String(page));
    const data = await apiFetch(`/api/listings?${q.toString()}`);
    items = items.concat(data.items || []);
    total = data.total || 0;
    if (items.length >= total || !(data.items || []).length) break;
  }
  return { items, total };
}
