-- Canonical category hierarchy (5 main categories + nested subcategories).
-- Safe to re-run; existing rows are left untouched.
-- If applying to an older database created before parent_id existed, run once first:
-- ALTER TABLE categories ADD COLUMN parent_id INTEGER;

-- Main categories
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Home Appliances', 'home-appliances', NULL, 1);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Electronics & Computing', 'electronics-computing', NULL, 2);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Furniture', 'furniture', NULL, 3);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Power, Tools & Machinery', 'power-tools-machinery', NULL, 4);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Lifestyle & Other', 'lifestyle-other', NULL, 5);

-- Subcategories (nested under their main category)
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Air Conditioners', 'air-conditioners', (SELECT id FROM categories WHERE slug = 'home-appliances'), 10);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Refrigerators & Freezers', 'refrigerators', (SELECT id FROM categories WHERE slug = 'home-appliances'), 11);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Washing Machines', 'washing-machines', (SELECT id FROM categories WHERE slug = 'home-appliances'), 12);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Kitchen Appliances', 'kitchen-appliances', (SELECT id FROM categories WHERE slug = 'home-appliances'), 13);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Water Dispensers & Coolers', 'water-dispensers', (SELECT id FROM categories WHERE slug = 'home-appliances'), 14);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Heaters & Geysers', 'heaters-geysers', (SELECT id FROM categories WHERE slug = 'home-appliances'), 15);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Fans & Air Coolers', 'fans-air-coolers', (SELECT id FROM categories WHERE slug = 'home-appliances'), 16);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Vacuum Cleaners & Home Care', 'vacuum-cleaners', (SELECT id FROM categories WHERE slug = 'home-appliances'), 17);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Sewing & Laundry Machines', 'sewing-machines', (SELECT id FROM categories WHERE slug = 'home-appliances'), 18);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('LED TVs & Entertainment', 'led-tv', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 19);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Audio, Speakers & Home Theatre', 'audio-sound', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 20);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Laptops & Computers', 'laptops-computers', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 21);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Computer Accessories & Monitors', 'computer-accessories', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 22);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Printers, Scanners & Copiers', 'printers-scanners', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 23);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Mobiles & Tablets', 'mobiles-tablets', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 24);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Cameras, Gaming & Gadgets', 'cameras-gaming', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 25);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Networking & Smart Home', 'networking-smart-home', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 26);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('CCTV & Security Systems', 'security-cameras', (SELECT id FROM categories WHERE slug = 'electronics-computing'), 27);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Home Furniture', 'home-furniture', (SELECT id FROM categories WHERE slug = 'furniture'), 28);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Sofas & Living Room', 'sofas-living-room', (SELECT id FROM categories WHERE slug = 'furniture'), 29);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Beds & Bedroom Furniture', 'beds-bedroom', (SELECT id FROM categories WHERE slug = 'furniture'), 30);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Dining Tables & Chairs', 'dining-furniture', (SELECT id FROM categories WHERE slug = 'furniture'), 31);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Wardrobes & Storage', 'wardrobes-storage', (SELECT id FROM categories WHERE slug = 'furniture'), 32);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Office Furniture', 'office-furniture', (SELECT id FROM categories WHERE slug = 'furniture'), 33);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Kids & Nursery Furniture', 'kids-furniture', (SELECT id FROM categories WHERE slug = 'furniture'), 34);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Generators, UPS & Solar', 'generators-ups-solar', (SELECT id FROM categories WHERE slug = 'power-tools-machinery'), 35);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Power Tools & Hardware', 'power-tools-hardware', (SELECT id FROM categories WHERE slug = 'power-tools-machinery'), 36);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Shop & Restaurant Equipment', 'shop-restaurant-equipment', (SELECT id FROM categories WHERE slug = 'power-tools-machinery'), 37);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Industrial & Commercial Machinery', 'industrial-equipment', (SELECT id FROM categories WHERE slug = 'power-tools-machinery'), 38);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Gym & Fitness Equipment', 'gym-fitness', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 39);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Bikes, Scooters & E-Bikes', 'bikes-scooters', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 40);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Home Decor & Lighting', 'home-decor-lighting', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 41);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Kitchenware & Crockery', 'kitchenware-crockery', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 42);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Baby & Kids Items', 'baby-kids-items', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 43);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Books, Music & Hobbies', 'books-music-hobbies', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 44);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Musical Instruments', 'musical-instruments', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 45);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Medical & Mobility Equipment', 'medical-mobility', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 46);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Garden & Outdoor', 'garden-outdoor', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 47);
INSERT OR IGNORE INTO categories (name, slug, parent_id, sort_order) VALUES ('Miscellaneous & Other Items', 'miscellaneous', (SELECT id FROM categories WHERE slug = 'lifestyle-other'), 48);

-- Attach parent_id to subcategories that already existed before the column was added
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'air-conditioners' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'refrigerators' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'washing-machines' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'kitchen-appliances' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'water-dispensers' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'heaters-geysers' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'fans-air-coolers' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'vacuum-cleaners' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'home-appliances') WHERE slug = 'sewing-machines' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'led-tv' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'audio-sound' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'laptops-computers' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'computer-accessories' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'printers-scanners' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'mobiles-tablets' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'cameras-gaming' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'networking-smart-home' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'electronics-computing') WHERE slug = 'security-cameras' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'furniture') WHERE slug = 'home-furniture' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'furniture') WHERE slug = 'sofas-living-room' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'furniture') WHERE slug = 'beds-bedroom' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'furniture') WHERE slug = 'dining-furniture' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'furniture') WHERE slug = 'wardrobes-storage' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'furniture') WHERE slug = 'office-furniture' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'furniture') WHERE slug = 'kids-furniture' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'power-tools-machinery') WHERE slug = 'generators-ups-solar' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'power-tools-machinery') WHERE slug = 'power-tools-hardware' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'power-tools-machinery') WHERE slug = 'shop-restaurant-equipment' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'power-tools-machinery') WHERE slug = 'industrial-equipment' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'gym-fitness' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'bikes-scooters' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'home-decor-lighting' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'kitchenware-crockery' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'baby-kids-items' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'books-music-hobbies' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'musical-instruments' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'medical-mobility' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'garden-outdoor' AND parent_id IS NULL;
UPDATE categories SET parent_id = (SELECT id FROM categories WHERE slug = 'lifestyle-other') WHERE slug = 'miscellaneous' AND parent_id IS NULL;
