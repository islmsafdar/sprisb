// Auto-seed default categories and (once) sample live listings.
// Sample listing photos are served from static assets via /img/demo/... so no R2 upload is needed.
import { ensureSettings } from "./settings.js";

export const DEFAULT_CATEGORIES = [
  ["Air Conditioners", "air-conditioners"],
  ["Refrigerators & Freezers", "refrigerators"],
  ["Washing Machines", "washing-machines"],
  ["Kitchen Appliances", "kitchen-appliances"],
  ["Water Dispensers & Coolers", "water-dispensers"],
  ["Heaters & Geysers", "heaters-geysers"],
  ["Fans & Air Coolers", "fans-air-coolers"],
  ["Vacuum Cleaners & Home Care", "vacuum-cleaners"],
  ["Sewing & Laundry Machines", "sewing-machines"],
  ["LED TVs & Entertainment", "led-tv"],
  ["Audio, Speakers & Home Theatre", "audio-sound"],
  ["Laptops & Computers", "laptops-computers"],
  ["Computer Accessories & Monitors", "computer-accessories"],
  ["Printers, Scanners & Copiers", "printers-scanners"],
  ["Mobiles & Tablets", "mobiles-tablets"],
  ["Cameras, Gaming & Gadgets", "cameras-gaming"],
  ["Networking & Smart Home", "networking-smart-home"],
  ["CCTV & Security Systems", "security-cameras"],
  ["Home Furniture", "home-furniture"],
  ["Sofas & Living Room", "sofas-living-room"],
  ["Beds & Bedroom Furniture", "beds-bedroom"],
  ["Dining Tables & Chairs", "dining-furniture"],
  ["Wardrobes & Storage", "wardrobes-storage"],
  ["Office Furniture", "office-furniture"],
  ["Kids & Nursery Furniture", "kids-furniture"],
  ["Generators, UPS & Solar", "generators-ups-solar"],
  ["Power Tools & Hardware", "power-tools-hardware"],
  ["Shop & Restaurant Equipment", "shop-restaurant-equipment"],
  ["Industrial & Commercial Machinery", "industrial-equipment"],
  ["Bikes, Scooters & E-Bikes", "bikes-scooters"],
  ["Garden & Outdoor", "garden-outdoor"],
  ["Fitness & Sports", "fitness"],
  ["Musical Instruments", "musical-instruments"],
  ["Books, Stationery & Collectibles", "books-stationery"],
  ["Clothing, Shoes & Accessories", "clothing"],
  ["Baby & Kids Items", "baby-kids"],
  ["Pets & Pet Supplies", "pets"],
  ["Building Materials & Remodeling", "building-materials"],
  ["Miscellaneous & Other Items", "miscellaneous"],
];

const DEMO_LISTINGS = [
  ["demo-haier-1-5-ton-ac", "Haier 1.5 Ton Inverter AC — excellent condition", 85000, "Air Conditioners", "Islamabad", "G-13/4", "Good Used", "Used two summers, serviced before listing, full cooling with remote and outdoor unit.", "Hashmat Khan", "0304 3536659", "categories/air-conditioners.webp"],
  ["demo-dawlance-fridge", "Dawlance 320L Glacier Refrigerator — like new", 62000, "Refrigerators & Freezers", "Rawalpindi", "Saddar", "Like New", "Clean interior, working freezer and thermostat, recently moved so selling.", "Ayesha Malik", "0304 3536659", "categories/refrigerators.webp"],
  ["demo-lg-front-load", "LG 8kg Front Load Washing Machine", 48000, "Washing Machines", "Islamabad", "F-11", "Good Used", "Fully working, spin cycle quiet, includes original hose and manual.", "Bilal Ahmed", "0304 3536659", "categories/washing-machines.webp"],
  ["demo-kitchen-range", "Pearl Gas Cooking Range with Oven", 9000, "Kitchen Appliances", "Rawalpindi", "Bahria Town", "Good Used", "Four burners and oven in working order, minor cosmetic marks on side.", "Sana Tariq", "0304 3536659", "categories/kitchen-appliances.webp"],
  ["demo-samsung-55-tv", "Samsung 55 inch 4K LED Smart TV", 72000, "LED TVs & Entertainment", "Islamabad", "DHA Phase 2", "Like New", "Wall mount included, remote and original stand, no dead pixels.", "Usman Raza", "0304 3536659", "categories/led-tv.webp"],
  ["demo-laptop-i5", "HP Pavilion i5 11th Gen · 16GB RAM · 512GB SSD", 95000, "Laptops & Computers", "Islamabad", "G-6", "Good Used", "Battery health good, clean screen, original charger included.", "Maryam Batool", "0304 3536659", "categories/laptops-computers.webp"],
  ["demo-iphone-12", "iPhone 12 128GB — battery 89%", 105000, "Mobiles & Tablets", "Rawalpindi", "Cantt", "Good Used", "Unlocked, PTA approved, includes case and cable, no scratches on display.", "Zain Abbas", "0304 3536659", "categories/mobiles-tablets.webp"],
  ["demo-gaming-console", "PlayStation 5 Slim with two controllers", 115000, "Cameras, Gaming & Gadgets", "Islamabad", "F-10", "Like New", "Barely used, box and both DualSense controllers included.", "Ali Hassan", "0304 3536659", "categories/cameras-gaming.webp"],
  ["demo-sofa-set", "Three-seater fabric sofa set with cushions", 55000, "Home Furniture", "Rawalpindi", "PWD", "Good Used", "Solid frame, fresh covers, can arrange delivery within twin cities.", "Raza Shah", "0304 3536659", "categories/home-furniture.webp"],
  ["demo-office-desk", "Executive office desk with side cabinet", 32000, "Office Furniture", "Islamabad", "Blue Area", "Good Used", "Spacious wooden desk, sturdy drawers, ideal for home office.", "Nadia Farooq", "0304 3536659", "categories/office-furniture.webp"],
  ["demo-ups-1000w", "1000W UPS with fresh 12V battery", 9500, "Generators, UPS & Solar", "Islamabad", "B-17", "New", "Brand new unit with fresh 12V battery, supports fans, lights and router.", "Malik Saeed", "0304 3536659", "categories/generators-ups-solar.webp"],
  ["demo-treadmill", "Home treadmill — foldable, gentle use", 9000, "Fitness & Sports", "Rawalpindi", "DHA Rawalpindi", "Good Used", "Motor quiet, belt in good condition, folding wheels work.", "Hamza Iqbal", "0304 3536659", "categories/gym-fitness.webp"],
];

let categoriesReady = false;
let demoSeedAttempted = false;

export async function ensureSeeded(env, { seedDemo = false } = {}) {
  if (categoriesReady && (!seedDemo || demoSeedAttempted)) return;
  try {
    await ensureSettings(env);
    const catCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM categories").first();
    const freshDb = !catCount?.n;
    if (freshDb) {
      for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
        const [name, slug] = DEFAULT_CATEGORIES[i];
        await env.DB.prepare("INSERT OR IGNORE INTO categories (name, slug, sort_order) VALUES (?, ?, ?)")
          .bind(name, slug, i + 1).run();
      }
    }
    categoriesReady = true;

    // Seed demos only for a brand-new DB (fresh install). Never recreate after real deletions.
    if (!seedDemo || demoSeedAttempted) return;
    demoSeedAttempted = true;
    if (!freshDb || env.SEED_DEMO === "false") return;
    const listingCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM listings").first();
    if (listingCount?.n) return;
    for (const [slug, title, price, category, city, area, condition, description, seller, phone, photo] of DEMO_LISTINGS) {
      const info = await env.DB.prepare(
        `INSERT OR IGNORE INTO listings (slug, title, price, category, city, area, condition, description,
                                         seller_name, seller_phone, whatsapp, status, featured)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', 0)`
      ).bind(slug, title, price, category, city, area, condition, description, seller, phone, phone).run();
      const id = info.meta?.last_row_id;
      if (!id) continue;
      const key = `demo/${photo}`;
      await env.DB.prepare("INSERT INTO images (listing_id, r2_key, thumb_key, position) VALUES (?, ?, ?, 0)")
        .bind(id, key, key).run();
    }
  } catch (err) {
    categoriesReady = false;
    demoSeedAttempted = false;
    console.error("Seed failed:", err);
  }
}
