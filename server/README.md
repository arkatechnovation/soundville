# Soundville MongoDB Backend & Admin CMS

Express 5 + Mongoose 9 REST API powering the Soundville solution website and `/admin/` CMS panel, with server-side SEO `<head>` injection for `dist/index.html`.

## MongoDB Collections (`server/models/`)

| Collection | Model | Purpose |
| --- | --- | --- |
| `admin_users` | `AdminUser.js` | Admin login accounts (bcrypt password hash, role, `lastLoginAt`) |
| `blogs` | `Blog.js` | Blog posts CRUD (root-level `/<slug>/`, categories, tags, sanitized HTML) |
| `products` | `Product.js` | Solution-showcase products CRUD (no price, cart, stock, or wishlist fields) |
| `service_pages` | `ServicePage.js` | Service pages CRUD (single H1, structured sections, FAQs, gallery, CTA, nav order) |
| `contacts` | `Contact.js` | Contact Us & consultation enquiries CRUD (status workflow + admin notes) |
| `site_settings` | `SiteSetting.js` | Editable `/contact-us/` showroom details, phones, emails, map & social links |
| `seo_meta` | `SeoMeta.js` | Global SEO registry keyed by unique normalized URL (`metaTitle`, `metaDescription`, `canonical`, `metaKeywords`, `robots`, OG tags) |

## Setup & Run

```bash
cp server/.env.example .env
# Edit .env with your MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, and ADMIN_PASSWORD

# Seed MongoDB with admin user, 48 blogs, 132 products, 8 service pages, and 267 scraped SEO records
node server/seed.js

# Build frontend & start Express server (serves both /api/* and dist/ with SSR SEO tag injection)
npm run build
node server/index.js
```

Open `http://localhost:4000/admin/login/` to sign in.

## Re-scraping Live Data

```bash
node scripts/sync-seo.mjs       # Scrapes live <title>, description, canonical, keywords & WP tags -> src/seo.json
node scripts/sync-products.mjs  # Syncs 132 products (without e-commerce fields) -> src/products.json
node scripts/sync-posts.mjs     # Syncs 48 blog posts & tags -> src/posts.json
```

## API Endpoints

- `GET /api/health` — API & MongoDB status
- `POST /api/auth/login`, `POST /api/auth/temp-login` (disable with `ALLOW_TEMP_LOGIN=false`), `GET /api/auth/me`, `POST /api/auth/change-password`, `POST /api/auth/logout`
- `POST /api/uploads` (multipart `file` or JSON `{ dataUrl, filename }`, max 10 MB, served at `/uploads/<filename>`), `GET /api/uploads`, `DELETE /api/uploads/:filename`
- `GET/POST /api/blogs` (supports `publishDate` as `YYYY-MM-DD` or ISO), `GET/PUT/DELETE /api/blogs/:id`
- `GET/POST /api/products`, `GET/PUT/DELETE /api/products/:id`
- `GET/POST /api/services`, `GET/PUT/DELETE /api/services/:id`
- `POST /api/contacts` (public enquiry), `GET /api/contacts`, `GET/PUT/DELETE /api/contacts/:id` (admin)
- `GET /api/settings/contact` (public), `PUT /api/settings/contact` (admin)
- `GET /api/seo`, `GET /api/seo/lookup?url=...`, `POST /api/seo`, `PUT/DELETE /api/seo/:id`, `POST /api/seo/bulk-fill-tags`
