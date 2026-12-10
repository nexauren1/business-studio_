# Business Studio

Business Studio is a free-first workspace for independent professionals and small businesses. It combines professional business documents with individual, search-friendly business calculators.

## Public tools and SEO URLs

| Tool | Public URL | Main search intent |
| --- | --- | --- |
| Business tools directory | `/tools/` | Free business tools and document generators |\n| Free invoice generator | `/tools/free-invoice-generator/` | Free invoice generator / invoice maker |\n| Free quote generator | `/tools/free-quote-generator/` | Free quote generator / quote maker |\n| Free receipt generator | `/tools/free-receipt-generator/` | Free receipt generator / payment receipt |
| Profit margin calculator | `/tools/profit-margin-calculator/` | Calculate profit margin |
| Markup calculator | `/tools/markup-calculator/` | Calculate markup and selling price |
| Break-even calculator | `/tools/break-even-calculator/` | Break-even point / units |
| VAT calculator | `/tools/vat-calculator/` | Add or remove VAT |
| Hourly rate calculator | `/tools/hourly-rate-calculator/` | Freelance hourly rate |
| Discount calculator | `/tools/discount-calculator/` | Discount and sale price |

Each public tool page has its own HTML title, meta description, canonical URL, Open Graph metadata, visible explanatory content, a working calculator, internal links and WebPage structured data. The directory uses CollectionPage and ItemList structured data.

The sitemap is at `/sitemap.xml`. `robots.txt` permits public pages and excludes API paths. The test Worker adds an `X-Robots-Tag: noindex, nofollow` header to HTML pages so test content is not intended for indexing.

SEO keyword targets are documented in `docs/seo-keyword-map.md`. These are intent-based targets, not claims about measured search volume. Google does not guarantee crawling, indexing, rich results or rankings.

## Product features

- Quote, invoice and receipt drafting with print-to-PDF export.
- Business profile and contact details.
- Business calculator area for pricing, profit, VAT, freelance rates and sales planning.
- Authenticated D1 API for businesses, clients and documents.
- Guest document preparation remains available; private cloud saving requires Firebase Authentication.

## Environments

| | Test | Production |
| --- | --- | --- |
| Worker | `business-studio-test` | `business-studio` |
| Git branch | `staging` | `main` |
| D1 | `business_test` | `business_production` |
| Domain | `businesstest.nexaurenstory.com` | `business.nexaurenstory.com` |
| Wrangler config | `wrangler.test.jsonc` | `wrangler.production.jsonc` |

The D1 database IDs are stored in their respective Wrangler config files. Never copy a test ID into production or vice versa.

## Cloudflare Git build settings

Test Worker:
- Branch: `staging`
- Build command: `npm run build`
- Deploy command: `npm run deploy:test`
- Root directory: repository root

Production Worker:
- Branch: `main`
- Build command: `npm run build`
- Deploy command: `npm run deploy:production`
- Root directory: repository root

The `assets.html_handling` setting uses automatic trailing-slash handling. Tool directory URLs resolve to their matching `index.html` files.

## D1 migrations

Apply all pending migrations to test first:

```bash
npm install
npm run db:migrate:test
```

Equivalent explicit command:

```bash
npx wrangler d1 migrations apply business_test --remote --config wrangler.test.jsonc
```

After testing and explicit approval, apply migrations to production:

```bash
npm run db:migrate:production
```

Never apply experimental migrations directly to production. Migrations are additive and versioned in `migrations/`.

- `0001_initial_schema.sql`: users, businesses, clients, documents, document items and business settings.
- `0002_document_tax_and_payments.sql`: tax breakdowns, payment records and document templates.

## Firebase Authentication and D1 API

The Worker verifies Firebase ID tokens before accessing private business data. It checks RS256 signatures against Google's published Firebase signing certificates, and validates the token audience, issuer and time claims. The verified token subject is the only user identity used for ownership checks.

Set the following runtime variable separately on each Worker in Cloudflare:

- Test Worker: `FIREBASE_PROJECT_ID` = the actual Firebase project ID used by the test environment.
- Production Worker: `FIREBASE_PROJECT_ID` = the actual Firebase project ID used by production.

Do not guess project IDs. Use the exact IDs shown in Firebase project settings. No Firebase service-account private key is required by this token-verification flow.

API endpoints currently implemented:
- `GET /api/health` — confirms D1 connectivity and checks whether all expected migrations have been applied.
- `GET /api/me` — verified account and owned businesses.
- `GET/POST /api/businesses` — list or create a business.
- `PATCH /api/businesses/:id` — update an owned business.
- `GET/POST /api/clients?businessId=...` — list or create clients for an owned business.
- `PATCH/DELETE /api/clients/:id` — update or archive an owned client.
- `GET/POST /api/documents?businessId=...` — list or create documents and line items.
- `GET /api/documents/:id` — read an owned document with its items, tax components and payments.\n- `POST /api/documents/:id/payments` — record an invoice payment, update the paid balance and mark the invoice paid when its balance reaches zero.

Private API operations return an authentication error until the matching `FIREBASE_PROJECT_ID` runtime variable is set and the client sends a valid Firebase ID token in the `Authorization: Bearer` header. The D1 API is implemented, but the browser sign-in interface and Firebase Web App configuration are not yet connected to the workspace UI. Until that next integration is completed, the visible guest profile and document preparation remain local to the browser; they do not claim to save to D1.

## Local development

Requirements: Node.js and npm.

```bash
npm install
npm run build
npm run dev:test
```

## Security and data boundaries

- Never trust a user ID supplied by the browser.
- Do not commit credentials, private keys, API secrets or local environment files.
- D1 is the source of truth for business records. Firestore is not a duplicate business database.
- Public calculators run in the browser and do not send calculation inputs to D1.
- The VAT calculator requires the user to enter the correct local rate; it does not claim to determine legal tax treatment.
- Apply and test migrations on the test database before any production change.
