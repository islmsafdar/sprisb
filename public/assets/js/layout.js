// Shared site chrome: utility bar, sticky header, mega menus, mobile drawer, footer.
import { icon, waGlyph } from "./icons.js";
import { initTheme } from "./theme.js";

const BRAND_BASE = new URL("../../assets/brand/", import.meta.url).href;
const DEFAULT_SITE = {
  siteName: "CompanyName",
  tagline: "Buy · Sell · Free pickup",
  contactPhone: "0304 3536659",
  hours: "9 AM – 9 PM, seven days a week",
  pickupArea: "Free pickup across Islamabad & Rawalpindi",
  footerTagline: "We buy your used goods for cash and sell quality used & new goods — Islamabad & Rawalpindi.",
  whatsappMessage: "Assalam o Alaikum! I have a question.",
  phoneIntl: "+923043536659",
  whatsappDigits: "923043536659",
};
let siteSettings = { ...DEFAULT_SITE };
const waUrl = () => `https://wa.me/${siteSettings.whatsappDigits}?text=${encodeURIComponent(siteSettings.whatsappMessage)}`;
const telUrl = () => `tel:${siteSettings.phoneIntl}`;
const tickerItems = [
  "Free pickup across Islamabad & Rawalpindi",
  "Same-day cash offers",
  "15-day checking warranty on eligible stock",
  "Free ad posting — no account needed",
  "New stock added daily",
  "Call or WhatsApp 0304 3536659",
];
const tickerMarkup = (items = tickerItems) => {
  const group = (hidden) => `<span class="ticker-group"${hidden ? ' aria-hidden="true"' : ""}>${
    items.map((t) => `<span>${escapeText(t)}</span><span class="ticker-sep" aria-hidden="true">✦</span>`).join("")
  }</span>`;
  return `<div class="ticker-track">${group(false)}${group(true)}</div>`;
};
const escapeText = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export async function loadTicker() {
  try {
    const res = await fetch("/api/ticker", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!Array.isArray(data.lines) || !data.lines.length) return;
    const el = document.querySelector(".news-ticker");
    if (el) el.innerHTML = tickerMarkup(data.lines);
  } catch {}
}

export function applySiteSettings(settings) {
  siteSettings = { ...DEFAULT_SITE, ...(settings || {}) };
  const s = siteSettings;
  const wa = waUrl();
  const tel = telUrl();
  const text = (sel, value) => document.querySelectorAll(sel).forEach((el) => { el.textContent = value; });
  const attr = (sel, name, value) => document.querySelectorAll(sel).forEach((el) => el.setAttribute(name, value));
  text("[data-site-name]", s.siteName);
  text("[data-site-tagline]", s.tagline);
  text("[data-site-phone]", s.contactPhone);
  text("[data-site-hours]", s.hours);
  text("[data-site-pickup]", " · " + s.pickupArea);
  text("[data-site-footer-tagline]", s.footerTagline);
  attr("[data-site-tel]", "href", tel);
  attr("[data-site-wa]", "href", wa);
  attr("[data-site-home-label]", "aria-label", `${s.siteName} home`);
}

export async function loadSiteSettings() {
  try {
    const res = await fetch("/api/site-settings", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data.settings) applySiteSettings(data.settings);
  } catch {}
}

export function applyFooterSettings(footer = {}) {
  for (const li of document.querySelectorAll("footer [data-footer-key]")) {
    const cfg = footer[li.dataset.footerKey];
    if (!cfg) continue;
    li.hidden = cfg.show === false;
    const a = li.querySelector("a");
    if (a && cfg.label) a.textContent = cfg.label;
  }
  for (const group of document.querySelectorAll("footer .footer-col, footer .footer-browse-row")) {
    const links = [...group.querySelectorAll("[data-footer-key]")];
    group.hidden = links.length > 0 && links.every((li) => li.hidden);
  }
}

export function applyPageSettings({ pages = {}, footer = {} } = {}) {
  const route = (history.state?.demoRoute || location.pathname || "/buy").split("?")[0];
  const cfg = pages[route];
  const setMeta = (attrs, content) => {
    if (!content) return;
    let el = [...document.head.querySelectorAll("meta")].find((m) =>
      Object.entries(attrs).every(([k, v]) => m.getAttribute(k) === v)
    );
    if (!el) {
      el = document.createElement("meta");
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };
  if (cfg?.title) document.title = cfg.title;
  if (cfg?.description) setMeta({ name: "description" }, cfg.description);
  if (cfg?.tags) setMeta({ name: "keywords" }, cfg.tags);
  if (cfg?.image) {
    setMeta({ property: "og:image" }, cfg.image);
    setMeta({ name: "twitter:image" }, cfg.image);
    setMeta({ property: "og:title" }, cfg.title || document.title);
    setMeta({ property: "og:description" }, cfg.description || cfg.image);
  }
  applyFooterSettings(footer);
}

export async function loadPageSettings() {
  try {
    const res = await fetch("/api/page-settings", { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    applyPageSettings(data);
    return data;
  } catch { return null; }
}

export const menus = {
  buy: {
    label: "Buy from us", icon: "bag", all: "Browse all stock", allHref: "/buy",
    columns: [
      { title: "Appliances", links: [
        ["Air conditioners", "/buy/air-conditioners"],
        ["Refrigerators", "/buy/refrigerators"],
        ["Washing machines", "/buy/washing-machines"],
        ["Kitchen appliances", "/buy/kitchen-appliances"],
      ] },
      { title: "Electronics & more", links: [
        ["LED TVs", "/buy/led-tv"],
        ["Laptops & computers", "/buy/laptops-computers"],
        ["Mobiles & tablets", "/buy/mobiles-tablets"],
        ["Furniture", "/buy/home-furniture"],
      ] },
    ],
    feature: { kicker: "Checked stock", title: "Buy used with fewer unknowns", text: "Clear condition grades, real checks and a 15-day checking warranty on eligible appliances.", href: "/buy" },
  },
  sell: {
    label: "Sell to us", icon: "tag", all: "See everything we buy", allHref: "/sell",
    columns: [
      { title: "Popular items", links: [
        ["List your product yourself", "/add-product", "Free, no account"],
        ["Sell an air conditioner", "/sell/air-conditioners"],
        ["Sell a refrigerator", "/sell/refrigerators"],
        ["Sell a washing machine", "/sell/washing-machines"],
        ["Sell electronics", "/sell/led-tv"],
      ] },
      { title: "Bigger jobs", links: [
        ["Home furniture", "/sell/home-furniture"],
        ["Office furniture", "/sell/office-furniture"],
        ["House clearance", "/sell", "Free site visit"],
        ["Office clearance", "/sell", "Free site visit"],
        ["See everything we buy", "/sell"],
      ] },
    ],
    feature: { kicker: "Cash on collection", title: "One buyer. One clear process.", text: "Send photos, receive a same-day range, then choose a free collection time that suits you.", href: "/sell" },
  },
  prices: {
    label: "Price guides", icon: "book", all: "All price guides", allHref: "/prices",
    columns: [
      { title: "Appliance prices", links: [
        ["AC price guide", "/prices/air-conditioners"], ["Refrigerator prices", "/prices/refrigerators"],
        ["Washing machine prices", "/prices/washing-machines"], ["Kitchen appliance prices", "/prices/kitchen-appliances"],
      ] },
      { title: "Electronics prices", links: [
        ["LED TV prices", "/prices/led-tv"], ["Laptop prices", "/prices/laptops-computers"],
        ["Mobile & tablet prices", "/prices/mobiles-tablets"], ["All price guides", "/prices"],
      ] },
    ],
    feature: { kicker: "Know before you sell", title: "Realistic local price ranges", text: "Understand what affects a quote before sending your photos—condition, age, brand and working status.", href: "/prices" },
  },
  coverage: {
    label: "Coverage", icon: "map", all: "All covered areas", allHref: "/locations",
    columns: [
      { title: "Islamabad", links: [
        ["F sectors", "/locations/islamabad", "F-6 to F-11"], ["G sectors", "/locations/islamabad", "G-6 to G-13"],
        ["I sectors", "/locations/islamabad"], ["DHA, PWD & nearby", "/locations/islamabad"],
      ] },
      { title: "Rawalpindi", links: [
        ["Saddar & central", "/locations/rawalpindi"], ["Bahria Town", "/locations/rawalpindi"],
        ["DHA Rawalpindi", "/locations/rawalpindi"], ["All covered areas", "/locations"],
      ] },
    ],
    feature: { kicker: "Twin-cities service", title: "Pickup and delivery, close to home", text: "A focused service area helps us quote faster, collect reliably and stay accountable after delivery.", href: "/locations" },
  },
  guides: {
    label: "Guides", icon: "info", all: "All guides", allHref: "/guides",
    columns: [
      { title: "Learn", links: [
        ["Buying & selling guides", "/guides"], ["Blog & articles", "/blog", "Updated regularly"],
        ["Case studies", "/case-studies", "Real jobs, real numbers"], ["How it works", "/how-it-works"],
        ["Condition & checking", "/warranty-policy"], ["Customer reviews", "/reviews"],
      ] },
      { title: "Get help", links: [
        ["Frequently asked questions", "/faq"], ["Request a specific item", "/request"],
        ["About our business", "/about"], ["Contact us", "/contact"],
        ["Become a vendor", "/become-a-vendor", "Buy & sell with us"], ["Vendor login", "/vendor/login"],
      ] },
    ],
    feature: { kicker: "Helpful, not salesy", title: "Make a better buying or selling decision", text: "Plain-language help on condition, warranties, preparation, pricing and how our process works.", href: "/guides" },
  },
};

function renderMenu(key, m) {
  return `<div class="nav-item" data-menu="${key}">
    <button type="button" class="nav-trigger" aria-expanded="false" aria-haspopup="true" aria-controls="mega-${key}">${m.label}${icon("chevronDown", 14)}</button>
    <div class="mega" id="mega-${key}" data-mega="${key}">
      <div>
        <div class="mega-head">
          <span class="mega-title"><span class="mega-badge">${icon(m.icon, 16)}</span>${m.label}</span>
          <a href="${m.allHref}">${m.all} ${icon("arrowRight", 14)}</a>
        </div>
        <div class="mega-body">
          ${m.columns.map((c) => `<div class="mega-col"><p class="eyebrow">${c.title}</p><ul>${c.links.map(([l, href, note]) => `<li><a href="${href}"><span class="dot"></span>${l}${note ? `<span class="mega-sub">${note}</span>` : ""}</a></li>`).join("")}</ul></div>`).join("")}
          <a class="mega-feature surface-${key === "sell" ? "success" : key === "prices" || key === "guides" ? "gold" : "buy"}" href="${m.feature.href}">
            <span class="badge-kicker">${m.feature.kicker}</span>
            <strong>${m.feature.title}</strong>
            <span>${m.feature.text}</span>
            <span class="mega-feature-link">Learn more ${icon("arrowRight", 14)}</span>
          </a>
        </div>
      </div>
    </div>
  </div>`;
}

function topChrome() {
  const route = (history.state?.demoRoute || location.pathname || "/buy").split("?")[0];
  const isAdmin = route === "/admin" || route.startsWith("/admin/");
  const drawerMenu = {
    buy: [
      ["Browse all stock", "/buy"],
      ["Air conditioners", "/buy/air-conditioners"],
      ["Refrigerators", "/buy/refrigerators"],
      ["Washing machines", "/buy/washing-machines"],
      ["LED TVs", "/buy/led-tv"],
      ["Laptops & computers", "/buy/laptops-computers"],
    ],
    sell: [
      ["Sell to us", "/sell"],
      ["List a product yourself", "/add-product"],
      ["Sell an air conditioner", "/sell/air-conditioners"],
      ["Sell a refrigerator", "/sell/refrigerators"],
    ],
    prices: [["All price guides", "/prices"]],
    coverage: [
      ["All covered areas", "/locations"],
      ["Islamabad", "/locations/islamabad"],
      ["Rawalpindi", "/locations/rawalpindi"],
    ],
    guides: [
      ["All guides", "/guides"],
      ["How it works", "/how-it-works"],
      ["FAQ", "/faq"],
      ["Contact us", "/contact"],
    ],
  };
  return `
  <div class="utility-bar">
    <div class="container utility-inner">
      <a class="utility-phone" data-site-tel href="${telUrl()}">${icon("phone", 14)} <span class="mono" data-site-phone>${siteSettings.contactPhone}</span><span class="hide-sm" style="font-weight:400;color:var(--on-ink-soft)"> · Call or WhatsApp</span></a>
      <span class="utility-hours"><span class="status-dot"></span><span data-site-hours>${siteSettings.hours}</span> <span class="hide-md" data-site-pickup> · ${siteSettings.pickupArea}</span></span>
      <span class="utility-actions">
        <a class="utility-link" data-site-wa href="${waUrl()}" target="_blank" rel="noopener">Ask Us →</a>
        <button type="button" class="utility-theme" data-theme-toggle aria-label="Switch theme"></button>
      </span>
    </div>
  </div>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/buy" data-site-home-label aria-label="${siteSettings.siteName} home">
        <span class="brand-mark"><img src="${BRAND_BASE}logo.png" alt="" width="56" height="56"></span>
        <span class="brand-text"><strong data-site-name>${siteSettings.siteName}</strong><small data-site-tagline>${siteSettings.tagline}</small></span>
      </a>
      <form class="header-search" id="header-search-form" role="search">
        <input id="header-search-input" type="search" name="q" placeholder="Search fridge, AC, sofa…" maxlength="80" aria-label="Search items for sale">
        <button type="submit" aria-label="Search">${icon("search", 22)}<span class="hide-mobile">Search</span></button>
      </form>
      <div class="header-actions">
        <a class="btn-help hide-md" data-site-wa href="${waUrl()}" target="_blank" rel="noopener" aria-label="Ask Us on WhatsApp">${waGlyph(30)}</a>
        <a class="btn-post hide-md" href="/sell">${icon("plus", 18)}<span>Post your item</span></a>
        <button type="button" class="icon-btn menu-btn" id="menu-open-btn" aria-label="Open menu" aria-expanded="false">${icon("menu", 20)}</button>
      </div>
    </div>
    <div class="news-ticker" role="region" aria-label="Site announcements">
      ${tickerMarkup()}
    </div>
    <nav class="main-nav" aria-label="Main navigation">
      <div class="container nav-inner">
        ${Object.entries(menus).map(([k, m]) => renderMenu(k, m)).join("")}
      </div>
    </nav>
  </header>
  <div class="mobile-drawer" id="mobile-drawer" role="dialog" aria-modal="true" aria-label="Site menu" hidden>
    <div class="drawer-head"><span class="brand-mini" data-site-name>${siteSettings.siteName}</span><button type="button" class="icon-btn" id="menu-close-btn" aria-label="Close menu">${icon("x", 20)}</button></div>
    <div class="drawer-links">${isAdmin ? "" : Object.entries(drawerMenu).map(([k, links]) => `<div class="drawer-group">
        <button type="button" class="drawer-toggle" aria-expanded="false" aria-controls="drawer-panel-${k}"><span>${menus[k].label}</span>${icon("chevronDown", 14)}</button>
        <div class="drawer-panel" id="drawer-panel-${k}" hidden>${links.map(([l, href]) => `<a href="${href}">${l}</a>`).join("")}</div>
      </div>`).join("")}
    </div>
    ${isAdmin ? "" : `<div class="drawer-actions"><a class="btn-post" href="/sell">${icon("plus", 18)} Post your item</a></div>`}
  </div>`;
}

export const footerLinkKey = (label, href) => `${String(label).replace(/&amp;/g, "&")}|${href}`;
const footerLink = ([label, href]) =>
  `<li data-footer-key="${escapeText(footerLinkKey(label, href))}"><a href="${href}">${label}</a></li>`;

export const footerCols = [
  { title: "Buy from us", links: [
    ["Browse all stock", "/buy"], ["Request a specific item", "/request"], ["Price guides", "/prices"],
    ["15-day checking warranty", "/warranty-policy"], ["Customer reviews", "/reviews"], ["How buying works", "/how-it-works"],
  ] },
  { title: "Sell to us", links: [
    ["How selling works", "/sell"], ["List your product yourself", "/add-product"],
    ["Sell an air conditioner", "/sell/air-conditioners"], ["Sell a refrigerator", "/sell/refrigerators"],
    ["Sell a washing machine", "/sell/washing-machines"], ["Sell home furniture", "/sell/home-furniture"],
    ["House clearance", "/sell"], ["Office clearance", "/sell"],
  ] },
  { title: "Areas we cover", links: [
    ["Islamabad", "/locations/islamabad"], ["Rawalpindi", "/locations/rawalpindi"], ["All covered areas", "/locations"],
    ["Pickup &amp; delivery", "/locations"], ["Site visits for big jobs", "/sell"], ["Outside these areas?", "/contact"],
  ] },
  { title: "Company", links: [
    ["About us", "/about"], ["Guides", "/guides"], ["Blog", "/blog"],
    ["Case studies", "/case-studies"], ["Reviews", "/reviews"], ["Become a vendor", "/become-a-vendor"], ["Vendor login", "/vendor/login"],
  ] },
  { title: "Help &amp; policies", wideOnMobile: true, links: [
    ["FAQ", "/faq"], ["Contact", "/contact"], ["Warranty policy", "/warranty-policy"], ["Terms", "/terms"],
    ["Privacy policy", "/privacy"], ["AI summary (llms.txt)", "/llms.txt"], ["Full reference (llms-full.txt)", "/llms-full.txt"],
  ] },
];
export const shopCats = [
  ["Air Conditioners", "/buy/air-conditioners"], ["Refrigerators &amp; Freezers", "/buy/refrigerators"], ["Washing Machines", "/buy/washing-machines"],
  ["Kitchen Appliances", "/buy/kitchen-appliances"], ["LED TVs &amp; Entertainment", "/buy/led-tv"], ["Laptops &amp; Computers", "/buy/laptops-computers"],
  ["Mobiles &amp; Tablets", "/buy/mobiles-tablets"], ["Cameras, Gaming &amp; Gadgets", "/buy/cameras-gaming"], ["Home Furniture", "/buy/home-furniture"],
  ["Office Furniture", "/buy/office-furniture"], ["Generators, UPS &amp; Solar", "/buy/generators-ups-solar"], ["Gym &amp; Fitness Equipment", "/buy/gym-fitness"],
];
export const priceGuides = [
  ["Air Conditioners prices", "/prices/air-conditioners"], ["Refrigerators &amp; Freezers prices", "/prices/refrigerators"],
  ["Washing Machines prices", "/prices/washing-machines"], ["Kitchen Appliances prices", "/prices/kitchen-appliances"],
  ["LED TVs &amp; Entertainment prices", "/prices/led-tv"], ["Laptops &amp; Computers prices", "/prices/laptops-computers"],
  ["Mobiles &amp; Tablets prices", "/prices/mobiles-tablets"], ["Cameras, Gaming &amp; Gadgets prices", "/prices/cameras-gaming"],
  ["All price guides", "/prices"],
];
export const legalLinks = [["Terms", "/terms"], ["Privacy", "/privacy"], ["Warranty policy", "/warranty-policy"]];
export const allFooterLinks = () => [
  ...footerCols.flatMap((c) => c.links),
  ...shopCats,
  ...priceGuides,
  ...legalLinks,
];

function footer() {
  const cols = footerCols;
  return `<footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-top-grid">
        <div class="footer-brand">
          <a class="footer-logo" href="/buy">
            <span class="footer-logo-box"><img src="${BRAND_BASE}logo.png" alt="" width="44" height="44"></span>
            <span class="footer-logo-name" data-site-name>${siteSettings.siteName}</span>
          </a>
          <p class="footer-tagline" data-site-footer-tagline>${siteSettings.footerTagline}</p>
          <a class="footer-phone" data-site-tel href="${telUrl()}">${icon("phone", 20, "footer-phone-icon")}<span data-site-phone>${siteSettings.contactPhone}</span></a>
          <ul class="footer-meta">
            <li>${icon("clock", 16)}<span data-site-hours>${siteSettings.hours}</span></li>
            <li>${icon("pin", 16)}<span>Serving Islamabad &amp; Rawalpindi</span></li>
          </ul>
          <div class="footer-cta">
            <a class="footer-whatsapp-btn" data-site-wa href="${waUrl()}" target="_blank" rel="noopener">${waGlyph(18)}<span>Message us</span></a>
          </div>
        </div>
        <div class="footer-cols">
          ${cols.map((c) => `<div class="footer-col${c.wideOnMobile ? " footer-col-wide" : ""}"><h3>${c.title}</h3><ul class="footer-links${c.wideOnMobile ? " footer-links-split" : ""}">${c.links.map(footerLink).join("")}</ul></div>`).join("")}
        </div>
      </div>
      <div class="footer-browse">
        <div class="footer-browse-row"><h3>Shop by category</h3><ul>${shopCats.map(footerLink).join("")}</ul></div>
        <div class="footer-browse-row"><h3>Price guides</h3><ul>${priceGuides.map(footerLink).join("")}</ul></div>
      </div>
    </div>
    <div class="footer-legal-bar">
      <div class="footer-legal-inner">
        <div class="footer-legal-block">
          <p>© ${new Date().getFullYear()} <span data-site-name>${siteSettings.siteName}</span>. Serving Islamabad &amp; Rawalpindi. A principal dealer — we buy and sell directly. Items marked "Listed by" a seller are posted by that seller, not by us.</p>
          <ul class="footer-legal-links">${legalLinks.map(footerLink).join("")}</ul>
        </div>
        <p class="footer-credit">Powered and Developed by <a href="#">Design Point</a></p>
      </div>
    </div>
  </footer>
  <a class="whatsapp-fab" data-site-wa href="${waUrl()}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">${waGlyph(32)}</a>
  <nav class="mobile-bottom-nav" aria-label="Quick actions">
    <a href="/buy" aria-current="page">${icon("home", 20)}<span>Home</span></a>
    <a href="/buy">${icon("grid", 20)}<span>Browse</span></a>
    <a href="/sell" class="mobile-sell-tab"><span class="mobile-sell-btn">${icon("plus", 24)}</span><span>Sell</span></a>
    <a data-site-wa href="${waUrl()}" target="_blank" rel="noopener" class="mobile-wa-tab">${waGlyph(22)}<span>WhatsApp</span></a>
    <a data-site-tel href="${telUrl()}">${icon("phone", 20)}<span>Call</span></a>
  </nav>`;
}


let listenersAttached = false;
export function initLayout() {
  const top = document.querySelector('[data-chrome="top"]');
  const bottom = document.querySelector('[data-chrome="bottom"]');
  if (top) top.innerHTML = topChrome();
  if (bottom) bottom.innerHTML = footer();
  initTheme();

  const form = document.getElementById("header-search-form");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = document.getElementById("header-search-input")?.value.trim() || "";
    const url = `/buy${q ? "?q=" + encodeURIComponent(q) : ""}`;
    if (window.__demoNavigate) window.__demoNavigate(url);
    else location.assign(url);
  });

  const drawer = document.getElementById("mobile-drawer");
  const openBtn = document.getElementById("menu-open-btn");
  const closeDrawer = (restoreFocus = true) => {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    document.body.classList.remove("drawer-open");
    openBtn?.setAttribute("aria-expanded", "false");
    if (restoreFocus) openBtn?.focus();
  };
  openBtn?.addEventListener("click", () => {
    if (!drawer) return;
    drawer.hidden = false;
    document.body.classList.add("drawer-open");
    openBtn.setAttribute("aria-expanded", "true");
    document.getElementById("menu-close-btn")?.focus();
  });
  document.getElementById("menu-close-btn")?.addEventListener("click", () => closeDrawer());
  drawer?.addEventListener("click", (e) => {
    const toggle = e.target.closest(".drawer-toggle");
    if (toggle) {
      const willOpen = toggle.getAttribute("aria-expanded") !== "true";
      drawer.querySelectorAll(".drawer-toggle").forEach((t) => {
        t.setAttribute("aria-expanded", "false");
        document.getElementById(t.getAttribute("aria-controls"))?.setAttribute("hidden", "");
      });
      if (willOpen) {
        toggle.setAttribute("aria-expanded", "true");
        document.getElementById(toggle.getAttribute("aria-controls"))?.removeAttribute("hidden");
      }
      return;
    }
    if (e.target.closest("a[href]")) closeDrawer(false);
  });
  const closeMenus = () => {
    document.querySelectorAll(".nav-item.open").forEach((n) => {
      n.classList.remove("open");
      n.querySelector(".nav-trigger")?.setAttribute("aria-expanded", "false");
    });
  };

  if (!window.__layoutKeysBound) {
    window.__layoutKeysBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const d = document.getElementById("mobile-drawer");
      if (d && !d.hidden) {
        d.hidden = true;
        document.body.classList.remove("drawer-open");
        const b = document.getElementById("menu-open-btn");
        b?.setAttribute("aria-expanded", "false");
        b?.focus();
        return;
      }
      const open = document.querySelector(".nav-item.open");
      if (open) {
        open.classList.remove("open");
        const trigger = open.querySelector(".nav-trigger");
        trigger?.setAttribute("aria-expanded", "false");
        trigger?.focus();
      }
    });
  }

  for (const item of document.querySelectorAll(".nav-item")) {
    const trigger = item.querySelector(".nav-trigger");
    const show = () => {
      closeMenus();
      item.classList.add("open");
      trigger?.setAttribute("aria-expanded", "true");
    };
    const hide = () => { item.classList.remove("open"); trigger?.setAttribute("aria-expanded", "false"); };
    item.addEventListener("mouseenter", show);
    item.addEventListener("mouseleave", hide);
    trigger?.addEventListener("click", () => item.classList.contains("open") ? hide() : show());
    trigger?.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" && !item.classList.contains("open")) { e.preventDefault(); show(); item.querySelector(".mega a")?.focus(); } });
  }

  if (!listenersAttached) {
    listenersAttached = true;
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".nav-item") && !e.target.closest(".mobile-drawer")) {
        closeMenus();
      }
      const d = document.getElementById("mobile-drawer");
      if (d && !d.hidden && !e.target.closest("#mobile-drawer") && !e.target.closest("#menu-open-btn")) {
        d.hidden = true;
        document.body.classList.remove("drawer-open");
        document.getElementById("menu-open-btn")?.setAttribute("aria-expanded", "false");
      }
    });
  }
  // Highlight the active quick-action tab for the current route.
  const route = (history.state?.demoRoute || location.pathname || "/buy").split("?")[0];
  const activeHref = route.startsWith("/listing/") ? "/buy" : route;
  document.querySelectorAll(".mobile-bottom-nav a[href]").forEach((a) => {
    if (a.getAttribute("href") === activeHref) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  loadTicker();
  loadSiteSettings();
  loadPageSettings();
}
