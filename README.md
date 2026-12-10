# Business Studio

A free-first workspace for independent professionals and small businesses to create clear, professional business documents.

## Initial version

- Responsive HTML, CSS and JavaScript interface.
- Quote, invoice and receipt drafting with print-to-PDF export.
- Business profile stored locally in the current browser.
- Cloudflare Worker API with a D1 health check.
- Separate Wrangler configurations for test and production.
- Versioned initial D1 schema.

Guest users can prepare and export documents without an account. Cloud saving, client records and authenticated document history are not enabled until Firebase Authentication is connected and verified server-side.

## Environments

| | Test | Production |
| --- | --- | --- |
| Worker | business-studio-test | business-studio |
| Git branch | staging | main |
| D1 | business_test | business_production |
| Domain | businesstest.nexaurenstory.com | business.nexaurenstory.com |

The test and production D1 IDs are stored only in their respective Wrangler configuration files. Never mix them.

## Cloudflare Git build settings

Test Worker:
- Production branch: staging
- Build command: npm run build
- Deploy command: npm run deploy:test
- Root directory: repository root

Production Worker:
- Production branch: main
- Build command: npm run build
- Deploy command: npm run deploy:production
- Root directory: repository root

## Local development

```bash
npm install
npm run build
npm run dev:test
```

## D1 migrations

Apply to test first:

```bash
npm run db:migrate:test
```

Only after testing and explicit approval, apply to production:

```bash
npm run db:migrate:production
```

Do not run experimental migrations directly on production.

## Security

- Firebase ID tokens must be verified by the Worker before private business data is read or changed.
- Never trust a user ID supplied by the browser.
- Do not commit credentials, private keys, API secrets or local environment files.
- D1 is the source of truth for business records. Firestore is not a duplicate business database.
- The initial API exposes only a database health check. Authenticated CRUD endpoints will be added after Firebase projects and authorized domains are configured.
