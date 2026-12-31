// Shared content pages: price guides, locations, guides, policies, forms and category pages.
import { initLayout } from "./layout.js";
import { categories, escapeHtml, fillStaticIcons, formatPrice, listingCard } from "./ui.js";
import { icon } from "./icons.js";
import { apiFetch } from "./api.js";

const PHONE = "0304 3536659";
const WA = "https://wa.me/923043536659";
const WA_HELP = `${WA}?text=Assalam%20o%20Alaikum!%20I%20have%20a%20question.`;
const WA_SELL = `${WA}?text=Assalam%20o%20Alaikum!%20I%20want%20to%20sell%20an%20item%20to%20you.%20Can%20you%20give%20me%20a%20price%3F`;
const waLink = (text, label = "Message us on WhatsApp", cls = "btn btn-success") =>
  `<a class="${cls}" href="${WA}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">${icon("whatsapp", 20)} ${escapeHtml(label)}</a>`;

// Aliases keep short reference URLs (and older links) resolving to the canonical category.
const CATEGORY_ALIASES = {
  "air-conditioners": "air-conditioners", "ac": "air-conditioners", "acs": "air-conditioners",
  "refrigerators": "refrigerators", "fridges": "refrigerators", "fridge": "refrigerators",
  "washing-machines": "washing-machines", "washers": "washing-machines",
  "kitchen-appliances": "kitchen-appliances", "kitchen": "kitchen-appliances",
  "led-tv": "led-tv", "led-tvs": "led-tv", "tvs": "led-tv", "tv": "led-tv",
  "laptops-computers": "laptops-computers", "laptops": "laptops-computers",
  "mobiles-tablets": "mobiles-tablets", "mobiles": "mobiles-tablets",
  "cameras-gaming": "cameras-gaming", "gaming": "cameras-gaming", "cameras": "cameras-gaming",
  "home-furniture": "home-furniture", "furniture": "home-furniture",
  "office-furniture": "office-furniture", "office": "office-furniture",
  "generators-ups-solar": "generators-ups-solar", "power": "generators-ups-solar",
  "gym-fitness": "gym-fitness", "fitness": "gym-fitness", "gym": "gym-fitness",
};
const catBySlug = (slug) => {
  const key = String(slug || "").toLowerCase();
  return categories.find((c) => c.slug === key || c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === key)
    || (CATEGORY_ALIASES[key] ? categories.find((c) => c.slug === CATEGORY_ALIASES[key]) : null);
};
const catByUrl = (name) => categories.find((c) => c.name.toLowerCase() === String(name || "").toLowerCase());

function breadcrumb(items) {
  return `<nav class="breadcrumb" aria-label="Breadcrumb">${items.map(([label, href], i) =>
    `${i ? '<span aria-hidden="true">/</span>' : ""}${href ? `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>` : `<span aria-current="page">${escapeHtml(label)}</span>`}`
  ).join("")}</nav>`;
}

function shell({ title, eyebrow, h1, lead, crumbs = [], body, cta = "" }) {
  const trail = crumbs.length && !crumbs[crumbs.length - 1][1] ? crumbs : [...crumbs, [title, ""]];
  return `${breadcrumb([["Home", "/buy"], ...trail])}
    <header class="page-hero">
      ${eyebrow ? `<span class="eyebrow">${escapeHtml(eyebrow)}</span>` : ""}
      <h1>${escapeHtml(h1 || title)}</h1>
      ${lead ? `<p class="page-lead">${escapeHtml(lead)}</p>` : ""}
      ${cta ? `<div class="sell-cta-row">${cta}</div>` : ""}
    </header>
    <div class="content-page-body">${body}</div>`;
}

function cardGrid(items, cls = "content-cards") {
  return `<div class="${cls}">${items.map(([heading, text, ico, href]) =>
    `<div class="content-card">${ico ? `<span class="content-card-icon">${icon(ico, 20)}</span>` : ""}<h2>${href ? `<a href="${escapeHtml(href)}">${escapeHtml(heading)}</a>` : escapeHtml(heading)}</h2><p>${escapeHtml(text)}</p></div>`
  ).join("")}</div>`;
}

function stepList(steps) {
  return `<div class="content-steps">${steps.map(([heading, text], i) =>
    `<div class="content-step"><span class="step-num">${i + 1}</span><div><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(text)}</p></div></div>`
  ).join("")}</div>`;
}

function faqList(items) {
  return `<div class="content-faq">${items.map(([q, a]) =>
    `<details class="faq-item"><summary>${escapeHtml(q)} ${icon("chevronDown", 16)}</summary><p>${escapeHtml(a)}</p></details>`
  ).join("")}</div>`;
}

const CTA_BAND = `<div class="content-cta surface-ink">
  <div><span class="eyebrow" style="color:var(--ink-buy)">Ready when you are</span>
  <h2>Sell for cash or browse checked stock today</h2>
  <p>Free pickup across Islamabad &amp; Rawalpindi. Same-day price range, cash paid on collection, 9 AM – 9 PM every day.</p></div>
  <div class="sell-cta-row"><a class="btn btn-primary" href="/sell">Sell to us for cash</a><a class="btn btn-outline" style="background:var(--ink-soft);color:var(--on-ink);border-color:var(--ink-line)" href="/buy">Browse stock</a>${waLink("Assalam o Alaikum! I have a question.", "Ask Us on WhatsApp", "btn btn-success")}</div>
</div>`;

// ---------- Static content pages ----------
const PAGES = {
  "/faq": () => shell({
    title: "Frequently asked questions", eyebrow: "Help", crumbs: [["FAQ", ""]],
    lead: "Straight answers about buying, selling, pickup, payments and our 15-day checking warranty.",
    cta: `<a class="btn btn-primary" href="/buy">Browse stock</a>${waLink("Assalam o Alaikum! I have a question.", "Ask us on WhatsApp")}`,
    body: faqList([
      ["Who buys used appliances and furniture in Islamabad?", "CompanyName buys used appliances, electronics, furniture, generators and full house or office clearances directly from owners in Islamabad and Rawalpindi. Send photos on WhatsApp and we will share a price range the same day during working hours."],
      ["Do you pick up from my home for free?", "Yes. Doorstep pickup is free anywhere in Islamabad or Rawalpindi once we agree on the final price. There is no separate transport charge for the seller."],
      ["How fast do I get paid when I sell to you?", "You are paid in cash on collection, after a quick physical inspection confirms that the condition matches the photos and description you shared."],
      ["Is there a warranty when I buy from you?", "Eligible used appliances sold by us include a 15-day checking warranty from delivery. If the core function fails, we repair, replace or refund. Items listed by private sellers are sold as described and are not covered by this warranty."],
      ["Do I need an account to list my item?", "No. Posting an ad is free and needs no account. Add 1 to 5 photos, fill in the item and contact details, and our team will contact you after a quick review."],
      ["Why is my listing not visible immediately?", "Every seller listing is reviewed before it appears publicly so contact details and item descriptions meet our standards. Most reviews happen during working hours (9 AM – 9 PM)."],
      ["What condition grades do you use?", "New, Like New, Good Used and For Parts / Repair. Each item is graded on working status, cosmetic wear and completeness so you know what to expect before visiting or ordering."],
      ["What if the item I need is not in stock?", "Send us your requirement through the Request an item page or WhatsApp. We check our own stock, seller network and trade suppliers, then contact you when we find a suitable match."],
      ["Which areas do you cover?", "Islamabad (F-6 to F-12, G-6 to G-13, I sectors, DHA, PWD, Bahria Enclave and nearby) and Rawalpindi (Saddar, Satellite Town, Bahria Town, DHA Rawalpindi and nearby). See the Coverage page for the full list."],
      ["Do you handle house and office clearances?", "Yes. Send a list or photos of the whole lot and we will arrange one visit and give a single lot price, with free removal and cash on the spot."],
      ["Can I inspect an item before paying?", "Yes. For items we sell ourselves, you can check the item before paying. Eligible used appliances also carry our 15-day checking warranty after delivery."],
      ["How do I contact you?", `Call or WhatsApp ${PHONE}, 9 AM – 9 PM, seven days a week, or use the Contact page.`],
    ]) + CTA_BAND,
  }),
  "/warranty-policy": () => shell({
    title: "15-day checking warranty", eyebrow: "Buy with confidence", crumbs: [["Warranty policy", ""]],
    lead: "Every eligible used appliance we sell ourselves is checked before listing and covered for 15 days after delivery.",
    cta: `<a class="btn btn-primary" href="/buy">Browse checked stock</a>`,
    body: stepList([
      ["What is covered", "If the core function of an eligible used appliance fails within 15 days of delivery, we repair it, replace it with a comparable item, or refund the price we agreed."],
      ["What is checked before listing", "Power-on test, core function, controls, cooling/heating performance where relevant, visible damage and included accessories. Each item gets a clear condition grade."],
      ["What is not covered", "Items explicitly listed as “For Parts / Repair”, damage from misuse, power surges, water damage or unauthorized repairs; and items listed by a private seller rather than sold by us directly."],
      ["How to make a claim", `Message or call ${PHONE} within the 15-day window with your receipt or order details and a short description or video of the fault. We respond during working hours, 9 AM – 9 PM.`],
    ]) + `<h2 class="content-subhead">Condition grades explained</h2>` + cardGrid([
      ["New", "Unused, original packaging or store-bought condition.", "sparkles"],
      ["Like New", "Very light or no visible wear; fully working and complete.", "shield"],
      ["Good Used", "Working as intended with normal signs of use; any notable marks mentioned.", "tag"],
      ["For Parts / Repair", "Sold for parts or repair with the fault stated clearly in the description.", "wrench"],
    ]) + CTA_BAND,
  }),
  "/how-it-works": () => shell({
    title: "How it works", eyebrow: "Simple local process", crumbs: [["How it works", ""]],
    lead: "Buying or selling in Islamabad and Rawalpindi without fees, strangers at your door or waiting weeks for a buyer.",
    body: `<h2 class="content-subhead">Sell to us for cash</h2>` + stepList([
      ["Send photos on WhatsApp", "Share photos, the item's age and condition, and your area. Or list it yourself in about a minute with no account."],
      ["Agree on a price range", "We reply the same day during working hours with a realistic local range based on condition, brand and current demand."],
      ["We collect and pay", "Choose a free collection slot. Our own team checks the item at your door and pays cash on the spot."],
    ]) + `<h2 class="content-subhead">Buy from us</h2>` + stepList([
      ["Browse checked stock", "Filter by category, price, city and condition. Items we sell ourselves are inspected and condition-graded."],
      ["Confirm details", "Call or WhatsApp about any item to check measurements, accessories, delivery timing or to arrange a visit."],
      ["Pay on collection or delivery", "Inspect the item, pay the agreed price and enjoy a 15-day checking warranty on eligible used appliances."],
    ]) + CTA_BAND,
  }),
  "/about": () => shell({
    title: "About CompanyName", eyebrow: "One dealer for the twin cities", crumbs: [["About us", ""]],
    lead: "A local sale-and-purchase dealer for Islamabad and Rawalpindi — we buy used and new household and office goods directly from owners and sell inspected, condition-graded stock.",
    body: cardGrid([
      ["We buy outright", "Agree a price and we pay cash on collection — no waiting for a buyer to turn up, no listing fees.", "tag"],
      ["Our stock is checked", "Everything we sell ourselves is inspected and condition-graded before it is listed.", "shield"],
      ["Free doorstep pickup", "Across Islamabad & Rawalpindi, by our own local team, including full house and office clearances.", "truck"],
      ["15-day checking warranty", "On eligible used appliances we sell: if the core function fails, we repair, replace or refund.", "clock"],
      ["One dealer, not a listings board", "We stand behind our own stock and answer the phone. Everything runs over WhatsApp, 9 AM – 9 PM, seven days a week.", "phone"],
      ["Local and accountable", "A focused service area helps us quote faster, collect reliably and stay accountable after delivery.", "map"],
    ]) + `<div class="content-prose"><p>CompanyName is a sale-and-purchase dealer covering Islamabad and Rawalpindi. We buy used and new household and office goods directly from owners — appliances, electronics, furniture, generators and full house or office clearances — with free doorstep pickup, a same-day price range and cash paid on collection. We also sell inspected, condition-graded stock with delivery and a 15-day checking warranty. Everything runs over WhatsApp, 9 AM – 9 PM, seven days a week.</p></div>` + CTA_BAND,
  }),
  "/guides": () => shell({
    title: "Buying & selling guides", eyebrow: "Guides", crumbs: [["Guides", ""]],
    lead: "Plain-language help on condition, warranties, preparation, pricing and how our process works.",
    body: cardGrid([
      ["How it works", "Step-by-step for selling to us, listing your own item and buying checked stock.", "book", "/how-it-works"],
      ["15-day checking warranty", "What we test, what is covered and how to make a claim.", "shield", "/warranty-policy"],
      ["Price guides", "Realistic local price ranges for appliances, electronics and furniture.", "tag", "/prices"],
      ["Frequently asked questions", "Pickup, payment, condition grades, warranties and reviews.", "info", "/faq"],
      ["Areas we cover", "Islamabad and Rawalpindi sectors, societies and delivery areas.", "map", "/locations"],
      ["Customer reviews", "What local buyers and sellers say about working with us.", "star", "/reviews"],
    ]) + CTA_BAND,
  }),
  "/prices": () => "", // rendered dynamically below
  "/locations": () => "", // rendered dynamically below
  "/reviews": () => shell({
    title: "Customer reviews", eyebrow: "Local feedback", crumbs: [["Reviews", ""]],
    lead: "What buyers and sellers across Islamabad and Rawalpindi say about dealing with us.",
    body: `<div class="review-grid">${[
      ["Same-day offer", "Sent photos of two ACs and a fridge in the morning, got a clear range before evening and pickup the next day. Cash paid at the door.", "Hashmat · G-13, Islamabad"],
      ["Fair condition grade", "Bought a used washing machine. It was graded honestly, delivered on time and the 15-day warranty gave me peace of mind.", "Saba · Askari 8, Rawalpindi"],
      ["No strangers at my door", "We were moving house and needed the whole lot gone. One visit, one price, free removal — much easier than listing everything separately.", "Mrs Qamar · Askari 8, Rawalpindi"],
      ["Easy to deal with", "Listed my laptop myself without an account. Team called to confirm details and it went live the same day.", "Muhammad Saad · I-10, Islamabad"],
      ["Clear prices", "The price guide helped me set a realistic expectation before sending photos. No lowballing or last-minute surprises.", "Areeba · G-6, Islamabad"],
      ["Responsive on WhatsApp", "Asked about a sofa set and a center table, got measurements and delivery timing within the hour.", "Umme Rubab · Committee Chowk, Rawalpindi"],
    ].map(([h, p, by]) => `<div class="content-card"><span class="content-card-icon">${icon("star", 18)}</span><h2>${escapeHtml(h)}</h2><p>“${escapeHtml(p)}”</p><small class="review-by">${escapeHtml(by)}</small></div>`).join("")}</div>` + CTA_BAND,
  }),
  "/blog": () => shell({
    title: "Blog & articles", eyebrow: "Updated regularly", crumbs: [["Blog", ""]],
    lead: "Practical guides on getting a fair price, preparing your items and buying used goods safely in the twin cities.",
    body: cardGrid([
      ["How to prepare an appliance before pickup", "Clean it, photograph the model label, note any faults honestly and keep accessories together to protect your quote.", "camera"],
      ["What affects a used AC price in Islamabad", "Tonnage, inverter vs non-inverter, age, gas charging, indoor/outdoor units and installation condition.", "snowflake"],
      ["Buying a used laptop: a quick checklist", "Check battery health, screen, keyboard, ports and serial number before paying; test in person where possible.", "laptop"],
      ["Selling a whole house in one visit", "Group furniture and appliances by room, list big items first and ask for a single lot price for faster clearance.", "home", "/guides"],
      ["Understanding condition grades", "What New, Like New, Good Used and For Parts / Repair mean in practice.", "shield", "/warranty-policy"],
      ["Renting vs buying a fridge or washing machine", "Costs, reliability and when a checked used appliance is the better value.", "fridge", "/prices/refrigerators"],
    ]) + CTA_BAND,
  }),
  "/case-studies": () => shell({
    title: "Case studies", eyebrow: "Real jobs, real numbers", crumbs: [["Case studies", ""]],
    lead: "A few recent examples of how local buying, selling and clearance jobs work in practice.",
    body: `<div class="content-cards">${[
      ["G-13 apartment clear-out", "Three ACs, a double-door fridge, washing machine and a 5-seater sofa. Photos sent on WhatsApp at 10 AM, price range by 1 PM, collected and paid the next morning.", "Home Appliances · Islamabad"],
      ["Bahria Town office upgrade", "12 desks, 8 chairs, 4 monitors and a printer bought as one lot. One site visit, one agreed price, everything removed the same afternoon.", "Office Furniture · Rawalpindi"],
      ["Used inverter AC buyer", "Customer compared two 1.5-ton units. Both were power-tested before delivery; the chosen unit included our 15-day checking warranty.", "Air Conditioners · Islamabad"],
    ].map(([h, p, tag]) => `<div class="content-card"><span class="badge-kicker">${escapeHtml(tag)}</span><h2>${escapeHtml(h)}</h2><p>${escapeHtml(p)}</p></div>`).join("")}</div>` + CTA_BAND,
  }),
  "/request": () => shell({
    title: "Request a specific item", eyebrow: "Sourcing", crumbs: [["Request an item", ""]],
    lead: "Not in stock? Tell us what you are looking for and we will check our stock, seller network and trade suppliers.",
    cta: waLink("Assalam o Alaikum! I am looking for a specific item:", "Send your request on WhatsApp"),
    body: `<div class="content-card form-panel"><h2>What are you looking for?</h2>
      <form id="request-form" class="content-form">
        <div class="field"><label for="req-item">Item &amp; specification</label><input id="req-item" required placeholder="e.g. 1.5 ton inverter AC, Dawlance or Haier"></div>
        <div class="form-grid"><div class="field"><label for="req-budget">Approx. budget (Rs)</label><input id="req-budget" inputmode="numeric" placeholder="75000"></div>
        <div class="field"><label for="req-city">City</label><select id="req-city"><option>Islamabad</option><option>Rawalpindi</option><option>Either</option></select></div></div>
         <div class="field"><label for="req-notes">Condition / notes</label><textarea id="req-notes" rows="3" placeholder="Preferred condition, brand, area, delivery needs…"></textarea></div>
         <p class="notice">Your request details are opened in WhatsApp to send to CompanyName (0304 3536659).</p>
          <div class="sell-cta-row"><button type="submit" class="btn btn-success">${icon("whatsapp", 20)} Continue on WhatsApp</button></div>
      </form></div>` + CTA_BAND,
  }),
  "/contact": () => shell({
    title: "Contact us", eyebrow: "9 AM – 9 PM, seven days a week", crumbs: [["Contact", ""]],
    lead: "Call, WhatsApp or browse stock. We cover Islamabad and Rawalpindi with free pickup and local delivery.",
    cta: `<a class="btn btn-success" href="${WA_HELP}" target="_blank" rel="noopener">${icon("whatsapp", 20)} Message us on WhatsApp</a><a class="btn btn-outline" href="tel:+923043536659">${icon("phone", 18)} ${PHONE}</a>`,
    body: cardGrid([
      ["Call or WhatsApp", `Reach us on ${PHONE}, 9 AM – 9 PM every day for quotes, stock questions and pickup booking.`, "phone"],
      ["Sell to us", "Send photos on WhatsApp for a same-day price range and free doorstep pickup.", "tag"],
      ["Post an item yourself", "List directly with your own photos and price. No account needed.", "plus"],
      ["Areas we cover", "Islamabad and Rawalpindi — sectors, societies, Bahria Town, DHA and nearby areas.", "map"],
    ]) + CTA_BAND,
  }),
  "/app": () => shell({
    title: "Android app", eyebrow: "Buy & sell from your phone", crumbs: [["Android app", ""]],
    lead: "The free CompanyName app for Android: browse used and new items across Islamabad and Rawalpindi, contact sellers in one tap and list your own item for free.",
    cta: `<a class="btn btn-outline" href="#">Get it on Google Play</a><a class="btn btn-primary" href="/buy">Browse on the web</a>`,
    body: `<div class="content-cards">${[
      ["Browse every listing", "Search the whole catalogue and filter by category, price, condition and city.", "search"],
      ["Contact sellers in one tap", "WhatsApp or call the seller straight from the listing — no middle step.", "phone"],
      ["List your item for free", "Add photos, set your price, and buyers contact you directly. No account needed.", "plus"],
      ["Local pickup and delivery", "Book a free collection slot across Islamabad & Rawalpindi.", "truck"],
    ].map(([h, t, i]) => `<div class="content-card"><span class="content-card-icon">${icon(i, 20)}</span><h2>${escapeHtml(h)}</h2><p>${escapeHtml(t)}</p></div>`).join("")}</div>
    <p class="muted" style="font-size:12px">Free · Android 7.0 or later · Google Play and the Google Play logo are trademarks of Google LLC.</p>` + CTA_BAND,
  }),
  "/become-a-vendor": () => shell({
    title: "Become a vendor", eyebrow: "Buy & sell with us", crumbs: [["Become a vendor", ""]],
    lead: "Trade dealers, shops and bulk sellers can work with us for regular buying, stocking and clearance jobs.",
    cta: waLink("Assalam o Alaikum! I would like to become a vendor.", "Apply on WhatsApp"),
    body: `<div class="content-card form-panel"><h2>Vendor enquiry</h2>
      <form id="vendor-form" class="content-form">
        <div class="form-grid"><div class="field"><label for="v-name">Business / contact name</label><input id="v-name" required></div>
        <div class="field"><label for="v-phone">Phone / WhatsApp</label><input id="v-phone" required placeholder="03XX XXXXXXX"></div></div>
        <div class="field"><label for="v-cat">What do you supply?</label><select id="v-cat"><option>Appliances</option><option>Electronics &amp; computing</option><option>Furniture</option><option>Power &amp; tools</option><option>Bulk clearance</option><option>Other</option></select></div>
         <div class="field"><label for="v-notes">About your stock</label><textarea id="v-notes" rows="3" placeholder="Categories, quantities, location…"></textarea></div>
         <p class="notice">Your enquiry details are opened in WhatsApp to send to CompanyName (0304 3536659).</p>
          <div class="sell-cta-row"><button type="submit" class="btn btn-success">${icon("whatsapp", 20)} Send enquiry on WhatsApp</button></div>
      </form></div>` + CTA_BAND,
  }),
  "/vendor/login": () => shell({
    title: "Vendor login", eyebrow: "Trade portal", crumbs: [["Vendor login", ""]],
    lead: "Existing vendor accounts are managed on the main CompanyName site.",
    body: `<div class="content-card form-panel"><h2>Sign in</h2>
      <form id="vendor-login-form" class="content-form">
        <div class="field"><label for="vl-user">Phone or email</label><input id="vl-user" required></div>
        <div class="field"><label for="vl-pass">Password</label><input id="vl-pass" type="password" required></div>
        <div class="sell-cta-row"><button type="submit" class="btn btn-primary">Sign in</button></div>
        <p id="vendor-login-status" class="muted" aria-live="polite"></p>
      </form></div>` + `<p class="muted">Need access? <a href="/become-a-vendor">Become a vendor</a> or ${waLink("Assalam o Alaikum! I need help with my vendor account.", "message us", "")}.</p>` + CTA_BAND,
  }),
  "/terms": () => shell({
    title: "Terms", eyebrow: "Legal", crumbs: [["Terms", ""]],
    lead: "Plain-language terms for browsing, buying and listing on CompanyName.",
    body: `<div class="content-prose">
      <h2>Using the site</h2><p>CompanyName is a local sale-and-purchase dealer for Islamabad and Rawalpindi. Listings marked “Listed by” a seller are posted by that seller; all other stock is inspected and sold by us directly. Prices are in Pakistani Rupees and may be negotiable where stated.</p>
      <h2>Seller listings</h2><p>By posting an item you confirm that you own it, that the description and condition are accurate, and that your name, phone number and photos may be displayed publicly on the listing. We review listings before publication and may remove inaccurate, duplicate or prohibited items.</p>
      <h2>Buying and warranty</h2><p>Eligible used appliances sold by us carry a 15-day checking warranty as described in our Warranty policy. Items listed by private sellers are sold as described by the seller and are not covered by our warranty. Please inspect items before payment where possible.</p>
      <h2>Quotes and pickup</h2><p>WhatsApp price ranges are estimates based on photos and description; final payment is agreed after physical inspection at pickup or delivery. Pickup is free within our stated Islamabad &amp; Rawalpindi service area.</p>
      <h2>Contact</h2><p>Questions about these terms? Call or WhatsApp ${PHONE}, 9 AM – 9 PM, seven days a week, or use our <a href="/contact">Contact page</a>.</p>
    </div>`,
  }),
  "/privacy": () => shell({
    title: "Privacy policy", eyebrow: "Legal", crumbs: [["Privacy", ""]],
    lead: "What we do with the details you share when listing an item, asking for a quote or using this site.",
    body: `<div class="content-prose">
      <h2>What you share</h2><p>When you post an ad or request a quote, you may provide your name, phone number, area and photos of your item. Seller listings display the name, phone number and photos you provide publicly so buyers can contact you.</p>
      <h2>How we use it</h2><p>We use contact details to review and publish your ad, respond to enquiries, agree a price and arrange pickup or delivery. Demo submissions in this preview are stored only in this browser's local storage.</p>
      <h2>What we do not do</h2><p>We do not sell your personal information. We do not publish your contact details on pages other than the listing you chose to post.</p>
      <h2>Messages on WhatsApp</h2><p>If you contact us via WhatsApp, your message is handled under WhatsApp's own privacy terms. We only use it to answer your enquiry and arrange the service you requested.</p>
      <h2>Questions</h2><p>Call or WhatsApp ${PHONE}, or visit our <a href="/contact">Contact page</a>.</p>
    </div>`,
  }),
  "/privacy/app": () => shell({
    title: "App privacy", eyebrow: "Legal · Android app", crumbs: [["Privacy", "/privacy"], ["App privacy", ""]],
    lead: "How the CompanyName Android app handles listing photos, contact details and messages.",
    body: `<div class="content-prose">
      <h2>Information in the app</h2><p>The app lets you browse listings, contact sellers by WhatsApp or phone, and post your own item. When you post an item, the photos, title, price, description, name and phone number you enter are shown publicly on your listing after review.</p>
      <h2>Device permissions</h2><p>The app asks for photo/gallery or camera access only when you choose to add photos to a listing. You can decline and browse without it.</p>
      <h2>Storage and messages</h2><p>Saved favourites stay on your device. Whatsapp and phone calls leave the app through those services and are governed by their privacy policies.</p>
      <h2>Contact</h2><p>For privacy questions, call or WhatsApp ${PHONE}, 9 AM – 9 PM.</p>
    </div>`,
  }),
  "/llms.txt": () => shell({
    title: "AI summary (llms.txt)", eyebrow: "Machine-readable summary", crumbs: [["AI summary", ""]],
    lead: "Short summary of CompanyName for assistants and crawlers.",
    body: `<pre class="content-pre">CompanyName — used goods dealer in Islamabad &amp; Rawalpindi, Pakistan.
Phone / WhatsApp: ${PHONE} (9 AM – 9 PM, seven days a week).
Buys used and new appliances, electronics, furniture, generators and full house/office clearances directly from owners.
Offers free doorstep pickup, same-day WhatsApp price ranges and cash paid on collection.
Sells inspected, condition-graded stock with a 15-day checking warranty on eligible used appliances.
No account needed to post an item. Links: /buy, /sell, /prices, /locations, /faq, /warranty-policy, /contact.</pre>`,
  }),
  "/llms-full.txt": () => shell({
    title: "Full reference (llms-full.txt)", eyebrow: "Machine-readable reference", crumbs: [["Full reference", ""]],
    lead: "Expanded reference covering categories, coverage areas and process details.",
    body: `<pre class="content-pre">CompanyName — full reference
Phone / WhatsApp: ${PHONE}, 9 AM – 9 PM, seven days a week
Service area: Islamabad (F-6 to F-12, G-6 to G-13, I sectors, DHA, PWD, Bahria Enclave) and Rawalpindi (Saddar, Satellite Town, Bahria Town, DHA Rawalpindi and nearby).
Categories (${categories.length}): ${categories.map((c) => c.name).join("; ")}.
Buy: checked, condition-graded stock with 15-day checking warranty on eligible used appliances.
Sell to us: send photos on WhatsApp → same-day price range → free pickup and cash on collection.
List yourself: 1–5 photos, product details, your details; free, no account; reviewed before publishing.
Clearances: one visit, one lot price, free removal.
Pages: /buy, /sell, /prices, /locations, /guides, /how-it-works, /warranty-policy, /faq, /about, /request, /reviews, /blog, /case-studies, /app, /contact, /become-a-vendor, /vendor/login, /terms, /privacy, /privacy/app.</pre>`,
  }),
};

// ---------- Dynamic category / price / coverage pages ----------
async function priceGuidePage(slug = "") {
  const cat = slug ? catBySlug(slug) : null;
  if (slug && !cat) return null;
  const shown = cat ? [cat] : categories.filter((c) => ["air-conditioners", "refrigerators", "washing-machines", "kitchen-appliances", "led-tv", "laptops-computers", "mobiles-tablets", "home-furniture", "office-furniture"].includes(c.slug));
  let items = [];
  try { items = (await apiFetch("/api/listings?size=120")).items || []; } catch {}
  const rows = shown.map((c) => {
    const prices = items.filter((i) => i.category.toLowerCase() === c.name.toLowerCase()).map((i) => i.price).filter(Boolean).sort((a, b) => a - b);
    const median = prices.length ? prices[Math.floor(prices.length / 2)] : null;
    const low = prices.length ? prices[0] : null;
    const high = prices.length ? prices[prices.length - 1] : null;
    return `<tr>
      <td><a href="/buy/${c.slug}">${escapeHtml(c.name)}</a></td>
      <td class="mono">${median ? `${escapeHtml(formatPrice(low))} – ${escapeHtml(formatPrice(high))}` : "Ask for a quote"}</td>
      <td class="mono">${median ? escapeHtml(formatPrice(median)) : "—"}</td>
      <td><a class="section-link" href="/buy/${c.slug}">Browse ${prices.length || ""} ${prices.length === 1 ? "item" : "items"} →</a></td>
    </tr>`;
  }).join("");
  const body = `<div class="content-prose"><p>Local price ranges move with brand, age, condition, capacity and working status. These ranges are based on current listings in this demo plus our buying experience across Islamabad and Rawalpindi. Send photos on WhatsApp for a same-day, item-specific range.</p></div>
    <div class="table-wrap"><table class="price-table"><thead><tr><th>Category</th><th>Typical asking range</th><th>Median</th><th>Stock</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h2 class="content-subhead">What affects your quote</h2>` +
    cardGrid([
      ["Condition", "Working order, cosmetic wear and missing parts have the biggest effect on price.", "shield"],
      ["Age &amp; model", "Newer models, inverter technology and higher capacity hold value better.", "clock"],
      ["Brand", "Samsung, LG, Haier, Dawlance, Sony, HP, Dell and similar brands are easier to resell.", "tag"],
      ["Working status", "Fully working items sell for far more than ones listed for parts or repair.", "wrench"],
    ]) +
    `<h2 class="content-subhead">Other price guides</h2><div class="sell-chips">${shown.filter((c) => c.slug !== slug).map((c) => `<a class="chip" href="/prices/${c.slug}">${escapeHtml(c.name.replace(/ & .*/, ""))}</a>`).join("")}${slug ? `<a class="chip" href="/prices">All price guides</a>` : ""}</div>` +
    CTA_BAND;
  return shell({
    title: cat ? `${cat.name} prices` : "Price guides", eyebrow: "Know before you sell",
    crumbs: cat ? [["Price guides", "/prices"], [cat.name, ""]] : [["Price guides", ""]],
    lead: cat ? `Typical local price ranges for ${cat.name.toLowerCase()} in Islamabad & Rawalpindi, plus what changes a quote.` : "Realistic local price ranges for appliances, electronics and furniture — understand what affects a quote before sending your photos.",
    cta: `<a class="btn btn-success" href="${WA_SELL}" target="_blank" rel="noopener">${icon("whatsapp", 20)} Get my cash offer</a>`,
    body,
  });
}

async function locationsPage(city = "") {
  const isl = [
    ["F sectors", "F-6, F-7, F-8, F-10, F-11 and nearby"],
    ["G sectors", "G-6 to G-13, including Aabpara and Markaz"],
    ["I sectors", "I-8, I-9, I-10, I-11 and surrounding areas"],
    ["DHA, PWD &amp; nearby", "DHA Islamabad, PWD, Bahria Enclave, Ghauri Town"],
    ["Other Islamabad", "Naval Anchorage, Jinnah Garden, Soan Garden, Gulzar e Qaid"],
  ];
  const raw = [
    ["Saddar &amp; central", "Saddar, Raja Bazaar, Committee Chowk, Chandni Chowk"],
    ["Satellite Town", "Satellite Town, New Town, Chaklala, Airport Housing Society"],
    ["Bahria Town", "Bahria Town Phases 1–8"],
    ["DHA Rawalpindi", "DHA Phases 1–4 and nearby"],
    ["Other Rawalpindi", "Westridge, Askari, Bahadurabad, Wahcantt and nearby"],
  ];
  const cityBlock = (title, items, href) => `<div class="content-card"><span class="eyebrow">${escapeHtml(title)}</span><h2><a href="${href}">${escapeHtml(title)}</a></h2><ul class="area-list">${items.map(([a, b]) => `<li><strong>${a.replace(/&amp;/g, "&")}</strong><span>${escapeHtml(b)}</span></li>`).join("")}</ul></div>`;
  const body = `<div class="content-cards two">${cityBlock("Islamabad", isl, "/locations/islamabad")}${cityBlock("Rawalpindi", raw, "/locations/rawalpindi")}</div>
    <h2 class="content-subhead">Pickup &amp; delivery</h2>` +
    stepList([
      ["Free pickup", "Doorstep pickup is free anywhere in our Islamabad & Rawalpindi service area once we agree on the price. No separate transport charge."],
      ["Local delivery", "We deliver checked stock across the twin cities. Call or WhatsApp to confirm timing and any access details before we set off."],
      ["Site visits for big jobs", "House and office clearances get a free on-site visit and one lot price."],
      ["Outside these areas?", "Message us with your location and item list — we will let you know honestly if we can help."],
    ]) + CTA_BAND;
  return shell({
    title: city === "islamabad" ? "Islamabad coverage" : city === "rawalpindi" ? "Rawalpindi coverage" : "Areas we cover",
    eyebrow: "Twin-cities service",
    crumbs: city ? [["Coverage", "/locations"], [city === "islamabad" ? "Islamabad" : "Rawalpindi", ""]] : [["Coverage", ""]],
    lead: "Pickup and delivery, close to home. A focused service area helps us quote faster, collect reliably and stay accountable after delivery.",
    body,
  });
}

async function buyCategoryPage(slug) {
  const cat = catBySlug(slug);
  if (!cat) return null;
  const q = history.state?.demoRoute?.split("?")[1] || location.search.slice(1) || "";
  const params = new URLSearchParams(q);
  params.set("category", cat.name);
  let data = { items: [], total: 0, page: 1, pages: 1 };
  try { data = await apiFetch(`/api/listings?${params.toString()}`); } catch {}
  const body = `<div class="content-toolbar"><p id="count" class="muted">${data.total} ${escapeHtml(cat.name)} listing${data.total === 1 ? "" : "s"}</p>
      <div class="sell-chips">${["", "condition=New", "condition=Like New", "condition=Good Used", "max=10000", "max=25000"].map((f) => {
        const p = new URLSearchParams(f); p.set("category", cat.name);
        const active = f === "" ? !params.has("condition") && !params.has("max") : [...p].every(([k, v]) => params.get(k) === v);
        return `<a class="chip${active ? " active" : ""}" href="/buy/${cat.slug}?${p.toString()}">${escapeHtml(f ? (f.startsWith("condition=") ? f.slice(9) : f.replace("max=", "Under Rs ")) : "All")}</a>`;
      }).join("")}</div></div>
    <div class="grid" id="results" aria-live="polite">${data.items.length ? data.items.map((i) => listingCard(i)).join("") : '<p class="muted">No items match this filter yet. Try another filter or <a href="/request">request this item</a>.</p>'}</div>
    <div class="content-links"><a class="chip" href="/prices/${cat.slug}">${escapeHtml(cat.name)} price guide</a><a class="chip" href="/sell/${cat.slug}">Sell your ${escapeHtml(cat.name.toLowerCase())}</a><a class="chip" href="/buy">Browse all stock</a></div>`;
  return shell({
    title: cat.name, eyebrow: `${cat.group} · ${cat.count}`, crumbs: [["Browse", "/buy"], [cat.name, ""]],
    lead: `Browse ${cat.name.toLowerCase()} for sale across Islamabad & Rawalpindi. Check the condition grade, call or WhatsApp the seller, or ask us to source a specific model.`,
    cta: `<a class="btn btn-success" href="${WA}?text=${encodeURIComponent(`Assalam o Alaikum! I am looking for ${cat.name}.`)}" target="_blank" rel="noopener">${icon("whatsapp", 20)} Ask about ${escapeHtml(cat.name.toLowerCase())}</a>`,
    body,
  });
}

async function sellCategoryPage(slug) {
  const key = String(slug || "").toLowerCase();
  if (["bulk-house-clearance", "bulk-office-clearance", "house-clearance", "office-clearance"].includes(key)) {
    const house = key.includes("house");
    const label = house ? "House clearance" : "Office clearance";
    return shell({
      title: `Sell your ${label.toLowerCase()}`, eyebrow: "Cash on collection", crumbs: [["Sell", "/sell"], [label, ""]],
      lead: `We buy entire ${house ? "houses" : "offices"} in one visit — one lot price, free removal and cash paid on collection.`,
      cta: waLink(`Assalam o Alaikum! I want a quote for a ${house ? "house" : "office"} clearance in Islamabad/Rawalpindi.`, "Send photos on WhatsApp"),
      body: stepList([
        ["Send a list or photos", `Share photos or a room-by-room list of the ${house ? "household" : "office"} items, their condition and your area.`],
        ["We visit and quote one price", "One site visit, one agreed lot price — no haggling over individual pieces."],
        ["Free removal and cash payment", "Our team loads everything, leaves the space clean and pays cash on the spot."],
      ]) + `<div class="content-cards two"><div class="content-card"><span class="eyebrow">Sell directly to us</span><h2>Get a lot price</h2><p>Our own team handles loading and transport across Islamabad &amp; Rawalpindi.</p>${waLink(`Assalam o Alaikum! I want a ${label.toLowerCase()} quote.`, "Get a cash offer")}</div>
        <div class="content-card"><span class="eyebrow">List items yourself</span><h2>Post individual items</h2><p>Sell higher-value pieces separately with your own photos and price.</p><a class="btn btn-primary" href="/sell">List an item</a></div></div>` + CTA_BAND,
    });
  }
  const cat = catBySlug(slug);
  if (!cat) return null;
  const body = stepList([
    ["Send photos of your " + cat.name.replace(/ & .*/, "").toLowerCase(), `Share a few clear photos of your ${cat.name.toLowerCase()}, its age, brand and working condition on WhatsApp, or post it yourself.`],
    ["Agree on a price range", "We reply the same day during working hours with a realistic local range based on current demand."],
    ["Free pickup &amp; cash on collection", "Our own local team collects, checks the item at your door and pays cash on the spot."],
  ]) + `<div class="content-cards two"><div class="content-card"><span class="eyebrow">Sell directly</span><h2>Get a cash offer</h2><p>We buy outright across Islamabad &amp; Rawalpindi — no fees, no strangers at your door.</p>${waLink(`Assalam o Alaikum! I want to sell ${cat.name}. Can you give me a price?`, "Get a cash offer")}</div>
    <div class="content-card"><span class="eyebrow">List it yourself</span><h2>Post your ${escapeHtml(cat.name.toLowerCase())}</h2><p>Add 1–5 photos, your price and contact details. Free, no account needed, reviewed before it goes live.</p><a class="btn btn-primary" href="/sell?category=${encodeURIComponent(cat.name)}">Start listing</a></div></div>
    <div class="content-links"><a class="chip" href="/prices/${cat.slug}">${escapeHtml(cat.name)} price guide</a><a class="chip" href="/buy/${cat.slug}">Browse ${escapeHtml(cat.name.toLowerCase())}</a><a class="chip" href="/sell">See everything we buy</a></div>` + CTA_BAND;
  return shell({
    title: `Sell your ${cat.name.toLowerCase()}`, eyebrow: "Cash on collection", crumbs: [["Sell", "/sell"], [cat.name, ""]],
    lead: `We buy ${cat.name.toLowerCase()} for cash across Islamabad and Rawalpindi. Send photos for a same-day range and free doorstep pickup.`,
    body,
  });
}

function notFound() {
  return shell({
    title: "Page not found", eyebrow: "404",
    lead: "That page does not exist. Browse current stock or use the links below.",
    body: `<div class="sell-chips"><a class="chip" href="/buy">Browse stock</a><a class="chip" href="/sell">Sell to us</a><a class="chip" href="/prices">Price guides</a><a class="chip" href="/locations">Areas we cover</a><a class="chip" href="/faq">FAQ</a><a class="chip" href="/contact">Contact</a></div>`,
  });
}

function wireForm(container) {
  const bind = (id, build) => {
    const form = container.querySelector(id);
    if (form) form.addEventListener("submit", (e) => {
      e.preventDefault();
      const msg = build();
      window.open(`${WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    });
  };
  bind("#request-form", () => {
    const g = (id) => container.querySelector(id)?.value.trim() || "";
    return `Assalam o Alaikum! I am looking for: ${g("#req-item")}. Budget: ${g("#req-budget") || "flexible"} PKR. City: ${g("#req-city")}. Notes: ${g("#req-notes")}`;
  });
  bind("#vendor-form", () => {
    const g = (id) => container.querySelector(id)?.value.trim() || "";
    return `Assalam o Alaikum! Vendor enquiry. Name: ${g("#v-name")}. Phone: ${g("#v-phone")}. Supply: ${g("#v-cat")}. Notes: ${g("#v-notes")}`;
  });
  const login = container.querySelector("#vendor-login-form");
  login?.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = container.querySelector("#vendor-login-status");
    if (status) status.textContent = "This preview does not connect to the vendor portal. Visit the main site to sign in.";
  });
}

export async function renderPage(root, path) {
  const [pathname, query = ""] = path.split("?");
  let html = "";
  if (pathname === "/prices") html = (await priceGuidePage()) || notFound();
  else if (pathname.startsWith("/prices/")) html = (await priceGuidePage(pathname.slice("/prices/".length))) || notFound();
  else if (pathname === "/locations") html = await locationsPage();
  else if (pathname.startsWith("/locations/")) html = await locationsPage(pathname.slice("/locations/".length));
  else if (pathname.startsWith("/buy/")) html = (await buyCategoryPage(pathname.slice("/buy/".length))) || notFound();
  else if (pathname.startsWith("/sell/")) html = (await sellCategoryPage(pathname.slice("/sell/".length))) || notFound();
  else if (PAGES[pathname]) html = PAGES[pathname]();
  else html = notFound();

  root.innerHTML = `<div data-chrome="top"></div><main class="container page-content content-page">${html}</main><div data-chrome="bottom"></div>`;
  initLayout();
  fillStaticIcons(root);
  wireForm(root);
  document.title = `${(root.querySelector("h1")?.textContent || "CompanyName").trim()} | CompanyName`;
}
