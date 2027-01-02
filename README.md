# SPR ISB — Buy & Sell Used Goods in Islamabad & Rawalpindi

Cloudflare Worker with static assets, D1 (categories, listings, images, rate limits), and R2 (listing photos).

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

Categories and 12 sample listings are auto-seeded from `server/seed.js` when the `categories` or `listings` tables are empty. Sample listing photos are served from static assets via `/img/demo/*`; `D1-categories.sql` is also available for manual category seeding.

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
4. The moderation queue shows status counts (pending/live/sold/rejected/all), thumbnails, seller name and phone/WhatsApp links, search (title, seller, phone, category, or `#id`), and a detail modal with all photos and the full description.
5. Actions: **Approve** (`live`), **Sold**, **Reject**, **Feature / Unfeature**, and **Delete** (also removes the listing's R2 images). Approving publishes the item in `/api/listings`, `/buy`, and the sitemap.

`/admin` and `/admin.html` are gated in the Worker itself, so the static admin asset cannot be opened directly.

## Routes

- `/`, `/buy`, `/buy/<category-slug>`, `/prices`, `/locations`, `/about`, `/faq`, `/contact`, `/request`, etc. — site pages
- `/sell`, `/sell/<category-slug>` — 3-step listing form (photos → details → seller)
- `/listing/<slug>` — server-rendered SEO metadata + client detail page
- `/api/health`, `/api/categories`, `/api/listings`, `/api/listings/<slug>`
- `/api/admin/login`, `/api/admin/logout`, `/api/admin/session`, `/api/admin/listings`, `/api/admin/listings/<id>`
- `/img/<r2-key>` — listing images served from R2
- `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`

## Local development

```bash
npx wrangler d1 execute spr-isb --local --file=D1-SQL.txt
$env:ADMIN_PASSWORD = "local-dev-password"
npx wrangler dev --local
```
