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
