# SPR ISB — Buy & Sell Used Goods

Cloudflare Worker with static assets, D1 (categories, listings, images, rate limits, admin settings), and R2 (listing photos). Site name, tagline, contact details, working hours, ticker lines and page SEO are edited in `/admin` and stored in D1; templates use `{{...}}` placeholders rather than hardcoded branding.

## Build & deploy

```bash
npm install
npm run build
npx wrangler deploy
```

`npm run build` copies `public/` into `dist/` and bundles `server/router.js` into `dist/_worker.js` with esbuild. `wrangler.toml` sets `main = "dist/_worker.js"`, `[assets] directory = "./dist" binding = "ASSETS" run_worker_first = true`, `DB` (D1), and `BUCKET` (R2).

Pushes to `main` trigger the Workers Build project (Build command `npm run build`, Deploy command `npx wrangler deploy`).

## Required D1 schema

Apply `D1-SQL.txt` to the `spr-isb` D1 database:

```bash
npx wrangler d1 execute spr-isb --remote --file=D1-SQL.txt
```

Categories and 12 sample listings are auto-seeded from `server/seed.js` when the `categories` or `listings` tables are empty. Categories are a two-level hierarchy: 5 main categories with their subcategories linked via `categories.parent_id` (see `D1-SQL.txt` for the column and `D1-categories.sql` for manual seeding). The canonical category taxonomy lives in `server/categories.js` and is injected into every HTML page as `#catalog-data` for the client (`public/assets/js/catalog.js`). The frontpage shows main categories only; subcategories appear nested under their parent in menus and as filter chips on each main category page. Sample listing photos are served from static assets via `/img/demo/*`.

Coverage cities/areas are managed in `/admin` under **Manage Service Areas** and stored in D1 (`settings` key `areas`). They are injected into every HTML page as `#areas-data` and drive the coverage menus, `/locations`, `/locations/<slug>` and the sell form's city selector. `public/assets/js/areas.js` holds the two default cities used before an admin saves any areas.

## Secrets (set in Cloudflare dashboard → Workers → spr-isb → Settings → Variables and Secrets)

| Name | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Enables password login at `/admin` and `/api/admin/login`. **Set this to use the moderation queue.** |
| `ADMIN_SESSION_SECRET` | Optional HMAC key for admin session cookies; defaults to `ADMIN_PASSWORD`. Changing it signs out all admins. |
| `CF_ACCESS_AUD` | Optional Cloudflare Access application AUD for `/admin*` and `/api/admin/*`. If using Access, apply the Access policy to both paths. |
| `TURNSTILE_SITE_KEY` | Optional Turnstile widget key injected into `/sell`. |
| `TURNSTILE_SECRET` | Turnstile server secret. **Must be set together with `TURNSTILE_SITE_KEY`** — setting only the secret blocks all submissions. |

Optional variable `SITE_URL` sets the canonical origin for sitemap and Open Graph URLs; when omitted, the incoming request origin is used (works on both `workers.dev` and custom domains).

## Admin flow

1. Set `ADMIN_PASSWORD` (or enable Cloudflare Access on `/admin*` + `/api/admin/*` and set `CF_ACCESS_AUD`).
2. Visit `/admin`. Without credentials, the Worker serves a sign-in page and `/api/admin/*` returns `401` (or `503` if neither auth method is configured).
3. Sign in to receive an HttpOnly, Secure, SameSite=Lax HMAC-signed session cookie (7 days).
4. The moderation queue has Pending/Live/Sold/Rejected/All tabs with counts, thumbnails, seller name and phone/WhatsApp links, a Details modal (all photos, full description, seller call/WhatsApp), search (title, seller, phone, category, or `#id`), and pagination (50 rows per page).
5. Actions: **Approve** (`live`), **Feature / Unfeature**, **Sold**, **Reject**, and **Delete** (also removes the listing's R2 images). Approving publishes the item in `/api/listings`, the frontpage, and the sitemap.

`Manage Site Name, Tagline & Contact etc.`, `Manage Frontpage`, and `Manage Service Areas` edit the site identity, main-category frontpage visibility/item counts, and coverage cities/blocks; `Update Pages` edits SEO metadata and footer links.

`/admin` and `/admin.html` are gated in the Worker itself, so the static admin asset cannot be opened directly. With Cloudflare Access, apply the Access policy to **both** `/admin*` and `/api/admin/*`; the Worker also verifies the `Cf-Access-Jwt-Assertion` signature against Cloudflare's `/cdn-cgi/access/certs` JWKS, its `aud`, `iss` and `exp`.

## Routes

- `/` — canonical home and stock browse (`/buy`, `/buy/`, `/index.html` 301 here; trailing slashes are normalized)
- `/buy/<category-slug>` — main or subcategory stock page
- `/prices`, `/prices/<category-slug>`, `/locations`, `/locations/<city-slug>`, `/about`, `/faq`, `/contact`, `/request`, etc. — content pages
- `/sell` — 3-step listing form (photos → details → seller); `/sell/<category-slug>` — category-specific selling guides
- `/listing/<slug>` — server-rendered SEO metadata + client detail page (sold listings remain viewable with a sold state and `OutOfStock` schema.org markup)
- `/api/health`, `/api/categories`, `/api/listings`, `/api/listings/<slug>`
- `/api/areas` — admin-managed coverage areas
- `/api/admin/login`, `/api/admin/logout`, `/api/admin/session`, `/api/admin/listings`, `/api/admin/listings/<id>`
- `/api/admin/areas` — GET/PUT coverage areas
- `/img/<r2-key>` — listing images served from R2
- `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`

## Local development

```bash
npx wrangler d1 execute spr-isb --local --file=D1-SQL.txt
$env:ADMIN_PASSWORD = "local-dev-password"
npx wrangler dev --local
```
