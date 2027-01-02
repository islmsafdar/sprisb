// Coverage areas. Admin-managed via /admin -> "Manage Service Areas" (stored in D1,
// injected into every HTML page as #areas-data). These two entries are the defaults
// used before an admin has saved any areas.
export const COVERAGE_AREAS = [
  {
    name: "Islamabad",
    slug: "islamabad",
    lead: "Sectors, societies and residential blocks across Islamabad.",
    blocks: [
      ["F sectors", "F-6, F-7, F-8, F-10, F-11 and nearby"],
      ["G sectors", "G-6 to G-13, including Aabpara and Markaz"],
      ["I sectors", "I-8, I-9, I-10, I-11 and surrounding areas"],
      ["DHA, PWD & nearby", "DHA Islamabad, PWD, Bahria Enclave, Ghauri Town"],
      ["Other Islamabad", "Naval Anchorage, Jinnah Garden, Soan Garden, Gulzar e Qaid"],
    ],
  },
  {
    name: "Rawalpindi",
    slug: "rawalpindi",
    lead: "Central Rawalpindi, Bahria Town, DHA and nearby cantonments.",
    blocks: [
      ["Saddar & central", "Saddar, Raja Bazaar, Committee Chowk, Chandni Chowk"],
      ["Satellite Town", "Satellite Town, New Town, Chaklala, Airport Housing Society"],
      ["Bahria Town", "Bahria Town Phases 1–8"],
      ["DHA Rawalpindi", "DHA Phases 1–4 and nearby"],
      ["Other Rawalpindi", "Westridge, Askari, Bahadurabad, Wahcantt and nearby"],
    ],
  },
];

let cached = null;
export function getAreas() {
  if (cached) return cached;
  try {
    const el = document.getElementById("areas-data");
    if (el) {
      const data = JSON.parse(el.textContent || "[]");
      if (Array.isArray(data) && data.length) return (cached = data);
    }
  } catch {}
  return (cached = COVERAGE_AREAS);
}

export function areaBySlug(slug) {
  return getAreas().find((a) => a.slug === String(slug || "").toLowerCase()) || null;
}
