// Admin-editable site identity (shared by all client modules).
// Values are loaded from /api/site-settings; tokens in copy resolve from them.
const LEGACY_BRAND = "Company" + "Name";
const LEGACY_PHONE = "0304 " + "3536659";
const LEGACY_WA = "9230" + "43536659";
const HELP_MESSAGE = "Assalam o Alaikum! I have a question.";
const SELL_MESSAGE = "Assalam o Alaikum! I want to sell an item to you. Can you give me a price?";

const DEFAULT_SITE = {
  siteName: "Local Used Goods",
  tagline: "Buy · Sell · Free pickup",
  contactPhone: "",
  hours: "9 AM – 9 PM, seven days a week",
  pickupArea: "Free local pickup and delivery",
  footerTagline: "We buy your used goods for cash and sell quality used & new goods.",
  whatsappMessage: HELP_MESSAGE,
};

function build(settings) {
  const out = { ...DEFAULT_SITE, ...(settings || {}) };
  let digits = String(out.contactPhone || "").replace(/\D/g, "");
  if (digits.startsWith("03") && digits.length === 11) digits = "92" + digits.slice(1);
  if (digits.length < 7 || digits.length > 15) digits = "";
  const serviceArea = String(out.pickupArea || "")
    .replace(/^free\s+(?:doorstep\s+)?pickup\s+(?:across|in|within|for)\s+/i, "")
    .trim() || out.pickupArea;
  const waUrl = (text) => digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : "/contact";
  return {
    ...out,
    phoneIntl: digits ? "+" + digits : "",
    whatsappDigits: digits,
    serviceArea,
    waUrl: waUrl(out.whatsappMessage || HELP_MESSAGE),
    waHelpUrl: waUrl(HELP_MESSAGE),
    waSellUrl: waUrl(SELL_MESSAGE),
    telUrl: digits ? "tel:" + digits : "/contact",
  };
}

let current = build({});

export function getSiteSettings() {
  return current;
}

export function setSiteSettings(settings) {
  current = build(settings);
  return current;
}

// Resolve {{siteName}}, {{contactPhone}}, {{pickupArea}}, {{waSellUrl}}, etc.,
// plus legacy hardcoded branding/phone values in saved copy and ticker lines.
export function siteText(value, settings = current) {
  const map = { ...settings };
  let text = String(value ?? "").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (m, k) =>
    k in map ? String(map[k] ?? "") : m
  );
  text = text.split(LEGACY_BRAND).join(settings.siteName);
  if (settings.contactPhone) {
    text = text.split(LEGACY_PHONE).join(settings.contactPhone);
    text = text.split(LEGACY_PHONE.replace(" ", "")).join(settings.contactPhone);
  }
  if (settings.whatsappDigits) {
    text = text.split(LEGACY_WA).join(settings.whatsappDigits);
    text = text.split("+" + LEGACY_WA).join(settings.phoneIntl);
  }
  return text;
}

// Safely interpolate tokens in DOM text nodes and URL/label attributes.
const ATTRS = new Set(["href", "src", "alt", "title", "aria-label", "placeholder", "content"]);

export function applySiteToDom(root = document.body) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.includes("{{")) return NodeFilter.FILTER_REJECT;
      const tag = node.parentElement?.tagName;
      return tag === "SCRIPT" || tag === "STYLE" ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    },
  });
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (const node of texts) {
    const next = siteText(node.nodeValue);
    if (next !== node.nodeValue) node.nodeValue = next;
  }
  for (const el of root.querySelectorAll?.("*") || []) {
    for (const attr of ATTRS) {
      const val = el.getAttribute(attr);
      if (val && val.includes("{{")) el.setAttribute(attr, siteText(val));
    }
  }
}
