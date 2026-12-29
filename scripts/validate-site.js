import fs from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { dictionaries, wordMaps, supportedLanguages } from "../src/i18n-data.js";
import { getLocalePath, translateHtml, translateText } from "../src/i18n.js";

const fail = message => { throw new Error("Site validation failed: " + message); };
const assert = (condition,message) => { if (!condition) fail(message); };
const read = file => fs.readFileSync(new URL("../" + file, import.meta.url),"utf8");

assert(translateText("SIDE-BY-SIDE","pt") === "COMPARAÇÃO LADO A LADO","Portuguese translated phrases must not be retranslated by the word map");
assert(translateText("Questions, answered.","es") === "Respuestas a tus preguntas.","Spanish translated phrases must preserve the correct preposition");
for (const language of ["pt","es","fr","zh"]) {
  assert(translateText("Start free with 33 business tools. Pro adds advanced pricing, break-even and cash-flow scenario planners.",language) !== "Start free with 33 business tools. Pro adds advanced pricing, break-even and cash-flow scenario planners.",language + " pricing SEO description is not translated");
}

const languages = ["en","pt","es","fr","zh"];
assert(JSON.stringify(supportedLanguages) === JSON.stringify(languages),"expected exactly five supported languages");
for (const language of languages.slice(1)) {
  assert(Object.keys(dictionaries[language] || {}).length >= 500,language + " phrase dictionary is incomplete");
  assert(Object.keys(wordMaps[language] || {}).length >= 350,language + " word map is incomplete");
  assert(Object.values(dictionaries[language] || {}).every(value => typeof value === "string" && value.trim().length > 0),language + " contains an empty or invalid phrase translation");
  for (const phrase of [
    "Free Contribution Margin Calculator",
    "Free Cash Conversion Cycle Calculator",
    "Free Inventory Carrying Cost Calculator",
    "Free Operating Expense Ratio Calculator",
    "Free Days Sales Outstanding Calculator",
    "Free Project Profitability Calculator",
    "Pro Pricing Scenario Planner",
    "Pro Break-Even Scenario Planner",
    "Pro Cash Flow Scenario Planner",
    "Free Average Order Value Calculator",
    "Free Customer Churn Rate Calculator",
    "Free Payment Processing Fee Calculator",
    "Pro Customer Retention Scenario Planner",
    "The billing request could not be completed.",
    "Starter plan",
    "Pro plan",
    "Business plan",
    "Next billing date:",
    "Your PayPal subscription is active.",
    "Monthly billing in USD.",
    "PayPal approval is pending. Complete the approval step to activate the paid plan.",
    "Your PayPal subscription is suspended. Check your PayPal account for the reason.",
    "The latest subscription payment failed. Check your PayPal account before trying again.",
    "The previous paid subscription is cancelled. You are on Starter.",
    "Sign in to see the plan linked to your account.",
    "Your free plan includes all 33 public tools and the Starter workspace limits.",
    "PayPal billing mode is not configured for this environment. Checkout is unavailable until the Worker configuration is corrected.",
    "PayPal checkout is not fully configured yet. Please contact support before starting another checkout.",
    "The PayPal approval was cancelled. No paid plan was activated.",
    "Your pending approval has not been deleted. Refresh this page or open Plans & Billing to retry the check.",
    "Checking…",
    "Refresh plan status",
    "Connecting to PayPal…",
    "Your subscription cancellation was submitted to PayPal.",
    "Cancelling…",
    "Cancel subscription",
    "Sign in to manage your ",
    " plan.",
    "PayPal has received your approval. ",
    " is checking activation; paid features appear after the status becomes ACTIVE.",
    "Your PayPal return is ready to be checked. Sign in to the same ",
    " account used before checkout; the approval will then be matched to your account.",
    "Confirming your PayPal subscription with the ",
    " account…",
    "Cancel your ",
    " subscription through PayPal?",
    "Checkout opens securely on PayPal. The test site uses Sandbox; production uses PayPal Live.",
    "Scenario snapshots are stored in this browser, not synced to cloud storage. Available capacity depends on browser storage. Test checkouts use PayPal Sandbox and do not collect real payments; production checkouts use PayPal Live and charge only after buyer approval.",
    "The amount and renewal details are shown during PayPal approval. Test checkouts use PayPal Sandbox; production checkouts use PayPal Live."
  ]) {
    const unchangedCognate = phrase === " plan." && language === "es";
    assert(unchangedCognate || translateText(phrase,language) !== phrase,language + " has no translation for " + phrase);
  }
  assert(getLocalePath("/tools/",language) === "/" + language + "/tools/",language + " tools path is incorrect");
  assert(translateText("Business tools",language) !== "Business tools",language + " phrase translation failed");
  assert(translateText("First, sign in or create your account. Then you can open your workspace.",language) !== "First, sign in or create your account. Then you can open your workspace.",language + " login phrase was not translated");
  const sample = '<!doctype html><html lang="en"><head><title>Free Business Tools</title><meta property="og:url" content="https://business.nexaurenstory.com/tools/"><meta name="description" content="Free business tools and calculators."></head><body><a href="/tools/">Business tools</a><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Free Business Tools","url":"https://business.nexaurenstory.com/tools/"}</script></body></html>';
  const translated = translateHtml(sample,language,new URL("https://business.nexaurenstory.com/" + language + "/tools/"));
  assert(translated.includes('<html lang="' + (language === "zh" ? "zh-CN" : language) + '">'),language + " HTML lang attribute is wrong");
  assert(translated.includes('href="/' + language + '/tools/"'),language + " internal anchor was not localized in HTML");
  assert(translated.includes('content="https://business.nexaurenstory.com/tools/"'),language + " metadata URL was corrupted");
  assert(translated.includes('https://business.nexaurenstory.com/' + language + '/tools/'),language + " structured data URL was not localized");
}

const toolPaths = [
 "free-invoice-generator","free-quote-generator","free-receipt-generator","profit-margin-calculator",
 "markup-calculator","break-even-calculator","vat-calculator","hourly-rate-calculator","discount-calculator",
 "commission-calculator","loan-payment-calculator","cash-runway-calculator","sales-growth-calculator",
 "inventory-turnover-calculator","net-profit-calculator","unit-cost-calculator","sales-tax-calculator",
 "product-pricing-calculator","customer-acquisition-cost-calculator","customer-lifetime-value-calculator","return-on-investment-calculator",
 "inventory-reorder-point-calculator","cash-flow-forecast-calculator","revenue-target-calculator",
 "contribution-margin-calculator","cash-conversion-cycle-calculator","inventory-carrying-cost-calculator",
 "operating-expense-ratio-calculator","days-sales-outstanding-calculator","project-profitability-calculator",
 "average-order-value-calculator","customer-churn-rate-calculator","payment-processing-fee-calculator",
 "pricing-scenario-planner","break-even-scenario-planner","cash-flow-scenario-planner","customer-retention-scenario-planner"
];
const seoTitles = [];
const seoDescriptions = [];
for (const slug of toolPaths) {
  const html = read("public/tools/" + slug + "/index.html");
  const title = (html.match(/<title>([^<]+)<\/title>/i) || [,""])[1];
  const description = (html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) || [,""])[1];
  seoTitles.push(title);
  seoDescriptions.push(description);
  assert(title,slug + " has no SEO title");
  assert(description.length >= 70,slug + " has no useful meta description");
  assert(/<link\s+rel="canonical"/i.test(html),slug + " has no canonical URL");
  assert(/<h1\b/i.test(html),slug + " has no H1");
  assert(!/name="robots"\s+content="noindex/i.test(html),slug + " is blocked from indexing");
  assert((html.match(/class="faq-item"/g) || []).length >= 2,slug + " has fewer than two page-specific FAQs");
  if (["free-invoice-generator","free-quote-generator","free-receipt-generator"].includes(slug)) {
    assert(html.includes('href="/workspace/"'),slug + " does not link to the authenticated document workspace");
  } else if (slug.endsWith("-scenario-planner")) {
    assert(html.includes('/assets/tools.js') && html.includes('/assets/pro-tools.js'),slug + " is missing the Pro calculator or subscription gate");
    assert(html.includes('data-pro-tool="' + slug + '"'),slug + " has no Pro planner identity");
    assert(html.includes("scenario-list") && html.includes("export-scenarios"),slug + " is missing scenario saving or export UI");
  } else {
    assert(html.includes('/assets/tools.js'),slug + " has no interactive public calculator script");
  }
  assert(!html.includes("/assets/login.js"),slug + " should not require account sign-in to open the tool page");
}
assert(new Set(seoTitles).size === toolPaths.length,"tool pages must have unique SEO titles");
assert(new Set(seoDescriptions).size === toolPaths.length,"tool pages must have unique SEO descriptions");
assert(read("public/assets/tools.js").length > 1000,"public tool calculators are missing their client-side functionality");
assert(!/Firebase|onAuthStateChanged|loginUrl/.test(read("public/assets/tools.js")),"public calculators must not depend on sign-in");
const collection = read("public/tools/index.html");
assert((collection.match(/"@type":"ListItem"/g) || []).length === 37,"tool directory schema must list 37 tools");
assert(collection.includes('"@type":"CollectionPage"'),"tool directory has no CollectionPage schema");

const sitemap = read("public/sitemap.xml");
const urlBlocks = sitemap.match(/<url>[\s\S]*?<\/url>/g) || [];
assert(urlBlocks.length === 44,"sitemap must include the homepage, tools directory, pricing page, 37 tools and four legal pages");
for (const [index,block] of urlBlocks.entries()) {
  for (const tag of ["en","pt","es","fr","zh-CN","x-default"]) {
    assert(block.includes('hreflang="' + tag + '"'),"sitemap URL entry " + (index + 1) + " is missing " + tag);
  }
}
assert(sitemap.includes("xmlns:xhtml="),"sitemap is missing the XHTML namespace required for hreflang alternates");
assert(urlBlocks[0].includes("<loc>https://business.nexaurenstory.com/</loc>"),"sitemap must include the public homepage first");

const pricing = read("public/pricing/index.html");
assert(pricing.includes("$4.99") && pricing.includes("$9.99") && pricing.includes("Starter"),"pricing page is missing one or more planned tiers");
assert(pricing.includes("33 free business tools") && pricing.includes("Four advanced Pro planners"),"pricing page is not aligned with the expanded free and Pro tool catalog");
assert(pricing.includes("Save up to 10 scenario snapshots per planner") && pricing.includes("No fixed per-planner scenario cap"),"pricing page is missing the Pro and Business scenario limits");
assert(pricing.includes("Scenario snapshots are stored in this browser") && pricing.includes("Available capacity depends on browser storage"),"pricing page does not disclose local browser storage for scenarios");
assert(pricing.includes('data-plan="pro"') && pricing.includes('data-plan="business"'),"pricing page is missing paid plan checkout controls");
assert(pricing.includes("/assets/pricing.js"),"pricing page is not connected to the billing controller");
const pricingController = read("public/assets/pricing.js");
assert(pricingController.includes("/api/billing/subscribe") && pricingController.includes("/api/billing/confirm"),"pricing controller is missing checkout or confirmation");
assert(pricingController.includes("/api/billing/cancel"),"pricing controller is missing cancellation");
assert(read("public/index.html").includes("home-new-tools") && read("public/index.html").includes("JUST ADDED"),"homepage does not highlight the 13 featured new tools");
assert(read("public/tools/index.html").includes("new-tools-section"),"tool catalogue does not show the featured tools near the top");
assert((read("public/tools/index.html").match(/data-access="pro"/g) || []).length === 4,"tool catalogue must identify all four Pro scenario planners");
const proController = read("public/assets/pro-tools.js");
assert(proController.includes("/api/billing") && proController.includes("localStorage"),"Pro scenario tools must verify subscription and store scenario snapshots locally");
const slash = String.fromCharCode(92);
const expectedFormulaPattern = "/^" + slash + "s*[=+@-]/";
const expectedNewlinePattern = "replace(/[" + slash + "r" + slash + "n]+/g";
const expectedCsvBom = 'const csv = "' + slash + 'uFEFF"';
assert(proController.includes("pro-tool-status") && proController.includes(expectedNewlinePattern),"Pro planner feedback or CSV line-break handling is missing");
assert(proController.includes(expectedFormulaPattern) && proController.includes(expectedCsvBom),"Pro CSV export is missing formula injection protection or a UTF-8 BOM");
assert(read("public/workspace/index.html").includes('href="/pricing/"'),"workspace is missing the Plans and Billing link");

for (const [slug,type] of [["average-order-value-calculator","ordervalue"],["customer-churn-rate-calculator","churn"],["payment-processing-fee-calculator","processing"],["customer-retention-scenario-planner","proretention"]]) {
  const html = read("public/tools/" + slug + "/index.html");
  assert(html.includes('data-tool="' + type + '"'),slug + " is missing its calculator identity");
  assert(html.includes('application/ld+json') && html.includes('"@type":"FAQPage"'),slug + " is missing application or FAQ structured data");
}
const calculators = read("public/assets/tools.js");
for (const type of ["ordervalue","churn","processing","proretention"]) assert(calculators.includes('type==="' + type + '"'),"calculator formula is missing for " + type);
assert(calculators.includes("Copy result") && calculators.includes("Download CSV") && calculators.includes("safeCsvCell"),"free result copy or protected CSV export is missing");
assert(read("public/assets/pro-tools.js").includes("data-load-scenario") && read("public/assets/pro-tools.js").includes("selected.inputs"),"Pro saved scenario assumptions cannot be restored");

const translatedToolPageChecks = [
  ["average-order-value-calculator",["Free Average Order Value Calculator","Total sales revenue","Use your result as a planning estimate. Check your assumptions and local tax or accounting requirements before making business decisions.","Practical business tools for independent professionals and small businesses."]],
  ["customer-churn-rate-calculator",["Free Customer Churn Rate Calculator","Customers at start of period","What this tool helps you work out"]],
  ["payment-processing-fee-calculator",["Free Payment Processing Fee Calculator","Transaction amount","Keep your business records organised."]],
  ["customer-retention-scenario-planner",["Pro Customer Retention Scenario Planner","Starting active customers","PRO · ADVANCED CUSTOMER PLANNING","Included with Pro and Business","Snapshots are stored in this browser only. Export them as CSV before clearing browser data or switching devices."]]
];
for (const language of languages.slice(1)) {
  for (const [slug,phrases] of translatedToolPageChecks) {
    const html = read("public/tools/" + slug + "/index.html");
    const localized = translateHtml(html,language,new URL("https://business.nexaurenstory.com/" + language + "/tools/" + slug + "/"));
    for (const phrase of phrases) {
      const translated = translateText(phrase,language);
      assert(translated !== phrase,language + " has an untranslated phrase on " + slug + ": " + phrase);
      assert(localized.includes(translated),language + " page " + slug + " does not render its translated phrase: " + phrase);
    }
  }
}


const calculatorSource = read("public/assets/tools.js");
const calculateStart = calculatorSource.indexOf("function calculate(form){");
const calculateEnd = calculatorSource.indexOf("\nfunction update(form){",calculateStart);
assert(calculateStart >= 0 && calculateEnd > calculateStart,"calculator implementation boundaries could not be identified");
const calculatorRuntime = calculatorSource.slice(0,calculateEnd) + `
const form = (type,values) => ({dataset:{tool:type},elements:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value:String(value)}]))});
({
  averageOrderValue:calculate(form("ordervalue",{revenue:1200,orders:40})),
  invalidAverageOrderValue:calculate(form("ordervalue",{revenue:1200,orders:0})),
  churn:calculate(form("churn",{starting:500,lost:25})),
  invalidChurn:calculate(form("churn",{starting:10,lost:11})),
  paymentFee:calculate(form("processing",{amount:100,rate:2.9,fixedFee:0.30})),
  excessivePaymentFee:calculate(form("processing",{amount:1,rate:2.9,fixedFee:1})),
  retention:calculate(form("proretention",{starting:100,newCustomers:10,churnRate:4,averageRevenue:30,grossMargin:65,months:12})),
  invalidRetention:calculate(form("proretention",{starting:100,newCustomers:10,churnRate:4,averageRevenue:30,grossMargin:65,months:25}))
});
`;
const calculatorResults = runInNewContext(calculatorRuntime,{document:{documentElement:{lang:"en"}}});
assert(calculatorResults.averageOrderValue.main === "30.00","Average Order Value calculation returned an unexpected result");
assert(calculatorResults.invalidAverageOrderValue.main === "—","Average Order Value accepts an invalid order count");
assert(calculatorResults.churn.main === "5.00%" && calculatorResults.churn.detail.includes("Customers retained: 475"),"Customer Churn calculation returned an unexpected result");
assert(calculatorResults.invalidChurn.main === "—","Customer Churn accepts more losses than starting customers");
assert(calculatorResults.paymentFee.main === "3.20" && calculatorResults.paymentFee.detail.includes("Net amount received: 96.80"),"Payment Processing Fee calculation returned an unexpected result");
assert(calculatorResults.excessivePaymentFee.main === "—","Payment Processing Fee allows a fee higher than the transaction amount");
assert(calculatorResults.retention.main === "158.09" && calculatorResults.retention.detail.includes("4,742.81") && calculatorResults.retention.detail.includes("31,312.22"),"Customer Retention forecast returned an unexpected result");
assert(calculatorResults.invalidRetention.main === "—","Customer Retention forecast accepts more than 24 months");



const backend = read("src/index.js");
const pricingScript = read("public/assets/pricing.js");
assert(pricingScript.includes("all 33 public tools") && pricingScript.includes("PayPal billing mode is not configured for this environment"),"Pricing billing UI contains stale tool counts or test-only mode messaging");
const pricingPage = read("public/pricing/index.html");
const pricingLocalePhrases = [
  "Start with what you need.",
  "Scale when you're ready.",
  "Use all 33 public business tools for free. Upgrade to Pro for advanced pricing, break-even and cash-flow planners, or choose Business for no fixed per-planner scenario cap in this browser (storage capacity applies) and portable records.",
  "Can I use the tools without paying?"
];
for (const language of ["pt","es","fr","zh"]) {
  for (const phrase of pricingLocalePhrases) {
    assert(translateText(phrase,language) !== phrase,language + " pricing page has no translation for " + phrase);
  }
}

assert(pricingPage.includes('property="og:description" content="Start free with 33 business tools.'),"Pricing Open Graph description has a stale free-tool count");
assert(!pricingPage.includes("30 business tools"),"Pricing metadata still advertises the stale 30-tool count");
assert(backend.includes("/api/paypal/webhook") && backend.includes("verify-webhook-signature"),"PayPal webhook signature verification is missing");
assert(backend.includes("verificationEnvelope.slice(0, -1)") && backend.includes("rawEvent") && backend.includes("rawJsonBody"),"PayPal webhook verification must preserve the original event body");
assert(backend.includes("AND changes()=1"),"duplicate PayPal webhook events must not reapply subscription updates");
assert(backend.includes("/api/billing/subscribe") && backend.includes("/api/billing/confirm") && backend.includes("/api/billing/cancel"),"PayPal subscription lifecycle endpoints are incomplete");
assert(backend.includes("STARTER_CLIENT_LIMIT") && backend.includes("STARTER_DOCUMENT_LIMIT") && backend.includes("STARTER_BUSINESS_LIMIT"),"Starter limits are not enforced by the server");
assert(backend.includes("/api/exports/clients.csv") && backend.includes("/api/exports/documents.csv") && backend.includes("BUSINESS_PLAN_REQUIRED"),"Business CSV exports are not plan-gated");
const csvHelper = backend.slice(backend.indexOf("function csvCell(value)"), backend.indexOf("function csvDownload"));
assert(csvHelper.includes(`textValue = "'" + textValue`), "CSV exports are missing spreadsheet formula-injection protection");
assert(csvHelper.includes(String.raw`replace(/[\r\n]+/g`), "CSV exports must normalize line breaks in cells");
assert(csvHelper.includes(`replace(/"/g, '""')`), "CSV exports must escape embedded quotation marks");
const testConfigForBilling = JSON.parse(read("wrangler.test.jsonc"));
assert(testConfigForBilling.vars?.PAYPAL_MODE === "sandbox","PAYPAL_MODE must be a plain-text Wrangler variable in test configuration");
assert(testConfigForBilling.vars?.PAYPAL_SETUP_ENABLED === "true","PayPal Sandbox provisioning is not enabled in the test config");
assert(!testConfigForBilling.triggers?.crons?.length,"PayPal setup must not consume an account cron trigger");
assert(backend.includes("/api/admin/paypal/sandbox-setup") && backend.includes("PAYPAL_SETUP_TOKEN") && backend.includes("runPaypalSandboxSetup(env)"),"authenticated PayPal Sandbox setup endpoint is missing");
assert(backend.includes("shortSecretFingerprint") && backend.includes("setupTokenFingerprint") && backend.includes("x-business-studio-setup-fingerprint"),"temporary PayPal setup token SHA-256 proof is missing");
assert(backend.includes("SETUP_TOKEN_NOT_ACTIVE") && backend.includes("SETUP_FINGERPRINT_MALFORMED"),"PayPal Live provisioning diagnostics do not distinguish token activation from fingerprint formatting");
assert(backend.includes("/v1/catalogs/products") && backend.includes("/v1/billing/plans") && backend.includes("/v1/notifications/webhooks"),"PayPal product, subscription plans or webhook creation is missing");
assert(backend.includes("BILLING.SUBSCRIPTION.ACTIVATED") && backend.includes("PAYMENT.SALE.COMPLETED"),"PayPal webhook event subscriptions are incomplete");
assert(read("migrations/0004_paypal_sandbox_setup.sql").includes("paypal_sandbox_setup"),"PayPal setup state migration is missing");

const home = read("public/index.html");
assert(/<title>Free Business Tools (?:&amp;|&) Calculators \| Business Studio<\/title>/i.test(home),"public homepage title is not search-focused");
assert(/name="description"\s+content="(?:Use )?33 free online business calculators/i.test(home),"public homepage description does not describe the 33 free calculator offer");
assert(/name="robots"\s+content="index,follow/i.test(home),"public homepage must be indexable");
assert(/<h1\b[^>]*>Free business tools\./i.test(home),"public homepage H1 must identify the site as business tools");
assert(home.includes('"@type":"ItemList"') && home.includes("Featured Free Business Calculators"),"public homepage is missing its featured calculator ItemList schema");
assert(home.includes('rel="canonical" href="https://business.nexaurenstory.com/"'),"public homepage canonical URL is incorrect");
const root = read("public/workspace/index.html");
assert(root.includes('class="app-shell" style="visibility:hidden"'),"workspace shell must remain hidden before authentication");
assert(/name="robots"\s+content="noindex,nofollow"/i.test(root),"private workspace entry must not be indexed");
assert(root.includes('canonical" href="https://business.nexaurenstory.com/workspace/"'),"workspace canonical URL is incorrect");
const app = read("public/assets/app.js");
const previewStart = app.indexOf("function showPreview(data)");
const previewEnd = app.indexOf("async function saveCurrentDocument", previewStart);
const previewMarkup = app.slice(previewStart, previewEnd);
assert(previewStart >= 0 && previewEnd > previewStart && !/Nexauren|watermark/i.test(previewMarkup),"generated document preview must not add a Nexauren watermark");
const printStyles = read("public/assets/app.css");
assert(printStyles.includes(".preview-sheet::before") && printStyles.includes("content:none!important"),"print stylesheet must suppress platform watermark overlays");
assert(app.includes('window.location.replace(loginUrl())'),"unauthenticated users must be redirected to login");
assert(app.includes('if (shell) shell.style.visibility = "visible"'),"workspace is only revealed after auth state is confirmed");
const loginPage = read("public/login/index.html");
const loginScript = read("public/assets/login.js");
assert(/name="robots"\s+content="noindex,follow"/i.test(loginPage),"login page must be noindex");
assert(loginPage.includes('data-choice="signin"') && loginPage.includes('data-choice="signup"'),"login page must begin with sign-in or create-account choice");
assert(loginScript.includes("signInWithEmailAndPassword") && loginScript.includes("createUserWithEmailAndPassword") && loginScript.includes("signInWithPopup"),"login methods are incomplete");

const worker = read("src/index.js");
assert(worker.includes("function paypalModeMatchesEnvironment(env)") && worker.includes("https://api-m.paypal.com") && worker.includes("https://api-m.sandbox.paypal.com"),"PayPal Live/Sandbox environment separation is missing");
assert(pricingPage.includes("production uses PayPal Live") && pricingPage.includes("Test checkouts use PayPal Sandbox") && pricingPage.includes("production checkouts use PayPal Live"),"Pricing page still contains test-only PayPal Sandbox billing copy");
assert(worker.includes('path === "/api/admin/paypal/live-setup"') && worker.includes("runPaypalLiveSetup(env)"),"Protected PayPal Live provisioning route is missing");
assert(worker.includes("injectEcosystemNavigation(html, locale)"),"shared Nexauren navigation is not injected into HTML pages");
for (const domain of ["nexaurenstory.com","tools.nexaurenstory.com","business.nexaurenstory.com","artist.nexaurenstory.com","discover.nexaurenstory.com","marketplace.nexaurenstory.com","pt.nexaurenstory.com","en.nexaurenstory.com"]) {
  assert(worker.includes("https://" + domain), "ecosystem menu is missing " + domain);
}
assert(worker.includes("Discover (em pausa)"),"Discover must be visibly labelled as paused in Portuguese");
assert(worker.includes('id="nx-ecosystem-menu-styles"'),"ecosystem menu styling is missing");
assert(worker.includes("translateHtml(html, locale, publicUrl)"),"Worker is not server-rendering translations and metadata");
assert(worker.includes('url.pathname === "/"'),"Worker does not apply SEO metadata to the public homepage");
assert(worker.includes('const analyticsPage = url.pathname === "/"'),"Firebase Analytics consent is not included on the public homepage");
assert(worker.includes('headers.set("X-Robots-Tag","noindex, nofollow")'),"private pages do not receive a noindex response header");
assert(worker.includes('url.pathname.startsWith("/workspace/")'),"Worker does not recognise the private workspace route");
assert(worker.includes("const response = await env.ASSETS.fetch(request)"),"Worker is not using the configured Assets directory index handling");
assert(!worker.includes('assetRequestUrl.pathname = "/workspace/index.html"'),"Worker must not rewrite directory requests to index.html and trigger slash redirects");
assert(worker.includes('"@type":"WebApplication"'),"Worker is missing the per-tool WebApplication structured data");
assert(worker.includes('hreflang="'),"Worker is missing locale alternates");
assert(worker.includes('/assets/firebase-init.js'),"Worker is missing the shared Firebase Web configuration for Analytics");
assert(worker.includes('id="bs-analytics-consent"'),"Worker is missing the consent-gated analytics script");
const analytics = read("public/assets/analytics-consent.js");
assert(analytics.includes("nexauren-business-studio.analytics-consent.v1"),"analytics consent preference is not persisted");
assert(analytics.includes("firebase-analytics.js") && analytics.includes("isSupported"),"Firebase Analytics SDK is not loaded safely");
assert(analytics.includes("BUSINESS_STUDIO_FIREBASE_CONFIG") || worker.includes("/assets/firebase-init.js"),"Firebase Web config is not connected to Analytics");
assert(analytics.includes("setConsent") && analytics.includes("setAnalyticsCollectionEnabled"),"Firebase Analytics consent controls are incomplete");
assert(analytics.includes('writeConsent("denied")') && analytics.includes('writeConsent("granted")'),"analytics consent controls are incomplete");
assert(analytics.includes('document.querySelectorAll("[data-manage-analytics]")'),"cookie policy cannot reopen analytics settings");
const productionConfig = JSON.parse(read("wrangler.production.jsonc"));
assert(productionConfig.name === "business-studio","production Worker name changed");
assert(productionConfig.main === "src/index.js","production Worker entry point is not configured");
assert(productionConfig.vars?.FIREBASE_PROJECT_ID === "studio-5739835328-59443","production Firebase project ID is missing");
assert(productionConfig.vars?.PAYPAL_MODE === "live","production PayPal must use the Live API");
const defaultConfig = JSON.parse(read("wrangler.jsonc"));
assert(defaultConfig.name === "business-studio" && defaultConfig.main === "src/index.js","default Wrangler configuration does not target the production Worker");
assert(defaultConfig.vars?.PAYPAL_MODE === "live","default Worker config must use PayPal Live");
assert(defaultConfig.d1_databases?.[0]?.database_name === "business_production","default Wrangler configuration is not isolated to production D1");
for (const route of ["/workspace","/workspace/*","/login","/login/*"]) assert(defaultConfig.assets?.run_worker_first?.includes(route),"default Worker is missing the route " + route);

const testConfig = JSON.parse(read("wrangler.test.jsonc"));
assert(testConfig.name === "business-studio-test","test deploy target changed");
assert(testConfig.vars?.APP_ENV === "test","test environment variable is wrong");
assert(testConfig.vars?.PAYPAL_MODE === "sandbox","test Worker must remain on PayPal Sandbox");
assert(testConfig.d1_databases?.[0]?.database_name === "business_test","test D1 database changed");
for (const route of ["/workspace","/workspace/*","/login","/login/*"]) assert(testConfig.assets?.run_worker_first?.includes(route),"test Worker is missing the route " + route);

console.log("Site validation passed: public homepage, pricing and billing UI, 37 SEO tool pages, 4 legal pages, 44 sitemap entries, 5 languages, localization, account gate and isolated D1 targets.");
