// Auto-seed canonical category hierarchy and (once) sample live listings.
// Sample listing photos are served from static assets via /img/demo/... so no R2 upload is needed.
import { ensureSettings } from "./settings.js";
import { MAIN_CATEGORIES, SUBCATEGORIES, ensureCategoryColumn } from "./categories.js";

const DEMO_LISTINGS = [
  ["demo-haier-1-5-ton-ac", "Haier 1.5 Ton Inverter AC — excellent condition", 85000, "Air Conditioners", "Islamabad", "G-13/4", "Good Used", "Used two summers, serviced before listing, full cooling with remote and outdoor unit.", "Hashmat Khan", "categories/air-conditioners.webp"],
  ["demo-dawlance-fridge", "Dawlance 320L Glacier Refrigerator — like new", 62000, "Refrigerators & Freezers", "Rawalpindi", "Saddar", "Like New", "Clean interior, working freezer and thermostat, recently moved so selling.", "Ayesha Malik", "categories/refrigerators.webp"],
  ["demo-lg-front-load", "LG 8kg Front Load Washing Machine", 48000, "Washing Machines", "Islamabad", "F-11", "Good Used", "Fully working, spin cycle quiet, includes original hose and manual.", "Bilal Ahmed", "categories/washing-machines.webp"],
  ["demo-kitchen-range", "Pearl Gas Cooking Range with Oven", 9000, "Kitchen Appliances", "Rawalpindi", "Bahria Town", "Good Used", "Four burners and oven in working order, minor cosmetic marks on side.", "Sana Tariq", "categories/kitchen-appliances.webp"],
  ["demo-samsung-55-tv", "Samsung 55 inch 4K LED Smart TV", 72000, "LED TVs & Entertainment", "Islamabad", "DHA Phase 2", "Like New", "Wall mount included, remote and original stand, no dead pixels.", "Usman Raza", "categories/led-tv.webp"],
  ["demo-laptop-i5", "HP Pavilion i5 11th Gen · 16GB RAM · 512GB SSD", 95000, "Laptops & Computers", "Islamabad", "G-6", "Good Used", "Battery health good, clean screen, original charger included.", "Maryam Batool", "categories/laptops-computers.webp"],
  ["demo-iphone-12", "iPhone 12 128GB — battery 89%", 105000, "Mobiles & Tablets", "Rawalpindi", "Cantt", "Good Used", "Unlocked, PTA approved, includes case and cable, no scratches on display.", "Zain Abbas", "categories/mobiles-tablets.webp"],
  ["demo-gaming-console", "PlayStation 5 Slim with two controllers", 115000, "Cameras, Gaming & Gadgets", "Islamabad", "F-10", "Like New", "Barely used, box and both DualSense controllers included.", "Ali Hassan", "categories/cameras-gaming.webp"],
  ["demo-sofa-set", "Three-seater fabric sofa set with cushions", 55000, "Home Furniture", "Rawalpindi", "PWD", "Good Used", "Solid frame, fresh covers, can arrange delivery across the service area.", "Raza Shah", "categories/home-furniture.webp"],
  ["demo-office-desk", "Executive office desk with side cabinet", 32000, "Office Furniture", "Islamabad", "Blue Area", "Good Used", "Spacious wooden desk, sturdy drawers, ideal for home office.", "Nadia Farooq", "categories/office-furniture.webp"],
  ["demo-ups-1000w", "1000W UPS with fresh 12V battery", 9500, "Generators, UPS & Solar", "Islamabad", "B-17", "New", "Brand new unit with fresh 12V battery, supports fans, lights and router.", "Malik Saeed", "categories/generators-ups-solar.webp"],
  ["demo-treadmill", "Home treadmill — foldable, gentle use", 9000, "Gym & Fitness Equipment", "Rawalpindi", "DHA Rawalpindi", "Good Used", "Motor quiet, belt in good condition, folding wheels work.", "Hamza Iqbal", "categories/gym-fitness.webp"],
];

let categoriesReady = false;
let demoSeedAttempted = false;

export async function ensureSeeded(env, { seedDemo = false } = {}) {
  if (categoriesReady && (!seedDemo || demoSeedAttempted)) return;
  try {
    await ensureSettings(env);
    await ensureCategoryColumn(env);
    const catCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM categories").first();
    const freshDb = !catCount?.n;
    if (freshDb) {
      for (let i = 0; i < MAIN_CATEGORIES.length; i++) {
        const [name, slug] = MAIN_CATEGORIES[i];
        await env.DB.prepare("INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES (?, ?, NULL, ?)")
          .bind(name, slug, i + 1).run();
      }
      const ids = Object.fromEntries((await env.DB.prepare("SELECT id, slug FROM categories").all()).results.map((c) => [c.slug, c.id]));
      for (let i = 0; i < SUBCATEGORIES.length; i++) {
        const [name, slug, parent] = SUBCATEGORIES[i];
        await env.DB.prepare("INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES (?, ?, ?, ?)")
          .bind(name, slug, ids[parent] ?? null, i + 10).run();
      }
      // Attach parents to categories that existed before parent_id was introduced.
      for (const [name, slug, parent] of SUBCATEGORIES) {
        await env.DB.prepare("UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = ?) WHERE slug = ? AND parent_id IS NULL")
          .bind(parent, slug).run();
      }
    }
    categoriesReady = true;

    if (!seedDemo || demoSeedAttempted) return;
    demoSeedAttempted = true;
    if (!freshDb || env.SEED_DEMO === "false") return;
    const listingCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM listings").first();
    if (listingCount?.n) return;
    for (const [slug, title, price, category, city, area, condition, description, seller, photo] of DEMO_LISTINGS) {
      const info = await env.DB.prepare(
        `INSERT OR IGNORE INTO listings (slug, title, price, category, city, area, condition, description,
                                         seller_name, status, featured)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', 0)`
      ).bind(slug, title, price, category, city, area, condition, description, seller).run();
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
