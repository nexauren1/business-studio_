# Business Studio

Business Studio is a free-first workspace for independent professionals and small businesses. It combines professional business documents with individual, search-friendly business calculators.

## Public tools and SEO URLs

| Tool | Public URL | Main search intent |
| --- | --- | --- |
| Business tools directory | `/tools/` | Free business tools and document generators |
| Free invoice generator | `/tools/free-invoice-generator/` | Free invoice generator / invoice maker |
| Free quote generator | `/tools/free-quote-generator/` | Free quote generator / quote maker |
| Free receipt generator | `/tools/free-receipt-generator/` | Free receipt generator / payment receipt |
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

The repository root contains `wrangler.jsonc` as the default production configuration. It explicitly declares `main: "src/index.js"`, the production D1 database and the `ASSETS` binding. This is important when the Cloudflare dashboard runs `npx wrangler deploy` without a `--config` argument: Wrangler must load a config with a Worker entry point rather than infer an assets-only deployment.

Test Worker:
- Branch: `staging`
- Build command: `npm run build`
- Deploy command: `npm run deploy:test`
- Root directory: repository root

Production Worker:
- Branch: `main`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy` (uses the root `wrangler.jsonc`) or `npm run deploy:production`
- Root directory: repository root

The `assets.html_handling` setting uses automatic trailing-slash handling. Tool directory URLs resolve to their matching `index.html` files.

## Google Analytics 4

The Worker adds the consent interface to the public homepage, tool pages and legal pages. After a visitor accepts analytics, the site loads the Firebase Analytics Web SDK v13.4.0 for the shared Firebase project. Because Google Analytics is already linked to the Firebase project, the SDK can fetch the linked Web stream's Measurement ID during initialization; no second Analytics property and no separate `GA_MEASUREMENT_ID` Cloudflare variable are required. The SDK is not initialized before consent, and advertising-related consent remains denied. Analytics is not loaded on the private workspace or sign-in page.

## Public pages and authenticated workspace

- `/` is the public, indexable Business Studio homepage.
- `/tools/` and each `/tools/<tool>/` URL are public. Opening or using public calculators does not require an account.
- `/workspace/` contains the private document workspace and requires a Firebase-authenticated session.
- `/login/` is the sign-in/create-account route. Successful sign-in redirects to `/workspace/`.
- The workspace and login routes send `X-Robots-Tag: noindex, nofollow`; they are not included in the XML sitemap.
- The sitemap contains the public homepage, tools directory, 17 individual tool pages and four legal pages, with five-language alternates.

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

Test Firebase project configured for this repository:

- Project name: `Nexauren business`
- Project ID: `studio-5739835328-59443`
- Web app nickname: `Business studio`
- Test Worker variable: `FIREBASE_PROJECT_ID=studio-5739835328-59443`

The same Firebase Authentication project is used by the current test and production configurations; each environment still writes business records to its own D1 database. The production Worker receives `FIREBASE_PROJECT_ID=studio-5739835328-59443`.

The public Web SDK configuration is loaded from `public/assets/firebase-init.js`. The browser loads the modular Firebase JavaScript SDK v13.4.0 from the official Firebase CDN. Firebase Web API keys identify the project and are not server credentials; keep service-account private keys and other secrets out of the repository. The test project ID is also set in `wrangler.test.jsonc`. Production currently uses the same Firebase Authentication project ID as test, as requested. Keep the D1 databases separate; authentication identity is shared, but business records remain environment-isolated. No service-account private key is required by this token-verification flow.

API endpoints currently implemented:
- `GET /api/health` — confirms D1 connectivity and checks whether all expected migrations have been applied.
- `GET /api/me` — verified account and owned businesses.
- `GET/POST /api/businesses` — list or create a business.
- `PATCH /api/businesses/:id` — update an owned business.
- `GET/POST /api/clients?businessId=...` — list or create clients for an owned business.
- `PATCH/DELETE /api/clients/:id` — update or archive an owned client.
- `GET/POST /api/documents?businessId=...` — list or create documents and line items.
- `GET /api/documents/:id` — read an owned document with its items, tax components and payments.\n- `POST /api/documents/:id/payments` — record an invoice payment, update the paid balance and mark the invoice paid when its balance reaches zero.

Private API operations require a valid Firebase ID token in the `Authorization: Bearer` header. The workspace now loads the Firebase Web SDK, supports Google sign-in and email/password sign-in or account creation, creates or loads the user's business record in D1, syncs business profile edits, and saves documents and matching client records to D1. Before testing, open Firebase Console > Authentication > Sign-in method and enable Google and Email/Password. Then open Authentication > Settings > Authorized domains and add `businesstest.nexaurenstory.com` (or the exact hostname assigned to the test Worker). The Firebase project currently configured here is for test only; do not reuse it as the production identity project.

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
