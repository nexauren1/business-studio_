import { importX509, jwtVerify } from "jose";
import { translateHtml, getLocalePath } from "./i18n.js";

const FIREBASE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
let firebaseCertCache = { certs: null, expiresAt: 0 };
const importedFirebaseKeys = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function fail(message, status = 400, code = "BAD_REQUEST") {
  return json({ error: message, code }, status);
}

async function readJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 100_000) throw new Error("Request body is too large.");
  const text = await request.text();
  if (text.length > 100_000) throw new Error("Request body is too large.");
  try {
    const value = JSON.parse(text || "{}");
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error("Invalid JSON object.");
    return value;
  } catch {
    throw new Error("Request body must be valid JSON.");
  }
}

function text(value, max = 250) {
  if (value === undefined || value === null) return null;
  const result = String(value).trim();
  return result ? result.slice(0, max) : null;
}

async function shortSecretFingerprint(value) {
  if (!value) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

async function getFirebaseCerts(force = false) {
  const now = Date.now();
  if (!force && firebaseCertCache.certs && firebaseCertCache.expiresAt > now) return firebaseCertCache.certs;

  const response = await fetch(FIREBASE_CERTS_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!response.ok) throw new Error("Firebase public signing certificates are unavailable.");
  const certs = await response.json();
  const maxAgeMatch = (response.headers.get("cache-control") || "").match(/max-age=(\d+)/i);
  const maxAge = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  firebaseCertCache = { certs, expiresAt: now + maxAge * 1000 };
  importedFirebaseKeys.clear();
  return certs;
}


function ecosystemMenuMarkup(locale) {
  const copy = {
    en: { title: "Nexauren sites", hub: "Nexauren Hub", tools: "Online Tools", business: "Business Studio", artist: "Nexauren Artist", discover: "Discover (paused)", market: "Marketplace", pt: "Portuguese Blog", blog: "English Blog" },
    pt: { title: "Sites Nexauren", hub: "Hub Nexauren", tools: "Ferramentas Online", business: "Business Studio", artist: "Nexauren Artist", discover: "Discover (em pausa)", market: "Marketplace", pt: "Blog em Português", blog: "Blog em Inglês" },
    es: { title: "Sitios Nexauren", hub: "Hub Nexauren", tools: "Herramientas Online", business: "Business Studio", artist: "Nexauren Artist", discover: "Discover (en pausa)", market: "Marketplace", pt: "Blog en Portugués", blog: "Blog en Inglés" },
    fr: { title: "Sites Nexauren", hub: "Hub Nexauren", tools: "Outils en ligne", business: "Business Studio", artist: "Nexauren Artist", discover: "Discover (en pause)", market: "Marketplace", pt: "Blog en portugais", blog: "Blog en anglais" },
    zh: { title: "Nexauren 网站", hub: "Nexauren Hub", tools: "在线工具", business: "Business Studio", artist: "Nexauren Artist", discover: "Discover（暂停）", market: "Marketplace", pt: "葡萄牙语博客", blog: "英语博客" }
  }[locale] || { title: "Nexauren sites", hub: "Nexauren Hub", tools: "Online Tools", business: "Business Studio", artist: "Nexauren Artist", discover: "Discover (paused)", market: "Marketplace", pt: "Portuguese Blog", blog: "English Blog" };
  const items = [
    ["https://nexaurenstory.com/", copy.hub],
    ["https://tools.nexaurenstory.com/", copy.tools],
    ["https://business.nexaurenstory.com/", copy.business],
    ["https://artist.nexaurenstory.com/", copy.artist],
    ["https://discover.nexaurenstory.com/", copy.discover],
    ["https://marketplace.nexaurenstory.com/", copy.market],
    ["https://pt.nexaurenstory.com/", copy.pt],
    ["https://en.nexaurenstory.com/", copy.blog]
  ];
  return '<details class="nx-ecosystem-nav" id="nx-ecosystem-menu"><summary>' + copy.title + ' ▾</summary><div class="nx-ecosystem-nav-panel">' +
    items.map(([href,label]) => '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + label + ' ↗</a>').join("") +
    '</div></details>';
}

function injectEcosystemNavigation(html, locale) {
  if (html.includes('id="nx-ecosystem-menu"')) return html;
  const menu = ecosystemMenuMarkup(locale);
  const sideNav = html.match(/<nav\b[^>]*class=["'][^"']*\bside-nav\b[^"']*["'][^>]*>/i);
  let navOpen = sideNav?.[0] || "";
  let navIndex = sideNav ? sideNav.index : -1;

  if (!sideNav) {
    const headerIndex = html.search(/<header\b/i);
    if (headerIndex >= 0) {
      const candidate = /<nav\b[^>]*>/ig;
      candidate.lastIndex = headerIndex;
      const match = candidate.exec(html);
      if (match) { navOpen = match[0]; navIndex = match.index; }
    }
  }
  if (navIndex >= 0) {
    const closeIndex = html.indexOf("</nav>", navIndex + navOpen.length);
    if (closeIndex >= 0) html = html.slice(0, closeIndex) + menu + html.slice(closeIndex);
  }

  const styles = '<style id="nx-ecosystem-menu-styles">' +
    '.site-header{position:relative;z-index:40;background:rgba(8,15,20,.94);backdrop-filter:blur(18px);border-bottom:1px solid rgba(209,235,220,.1)}' +
    '.site-header nav{gap:clamp(9px,1.7vw,22px);align-items:center}' +
    '.site-header nav>a{transition:color .18s,background .18s,border-color .18s}' +
    '.site-header nav>a.header-cta,.site-header nav>a[aria-current=page]{color:#b9f2ce}' +
    '.nx-ecosystem-nav{position:relative;display:inline-flex;flex:0 0 auto;margin-left:4px;align-items:center}' +
    '.nx-ecosystem-nav>summary{list-style:none;cursor:pointer;color:#b9c9c1;font-size:11px;font-weight:750;white-space:nowrap;padding:9px 12px;border:1px solid rgba(210,235,220,.13);border-radius:10px;background:rgba(255,255,255,.035);transition:.18s}' +
    '.nx-ecosystem-nav>summary::-webkit-details-marker{display:none}' +
    '.nx-ecosystem-nav[open]>summary,.nx-ecosystem-nav>summary:hover{color:#c5f5d7;border-color:rgba(166,239,197,.38);background:rgba(166,239,197,.08)}' +
    '.nx-ecosystem-nav-panel{position:absolute;top:calc(100% + 10px);right:0;z-index:250;min-width:248px;padding:9px;border:1px solid rgba(205,235,216,.15);border-radius:15px;background:linear-gradient(145deg,#152329,#0d171d);box-shadow:0 22px 55px rgba(0,0,0,.48);display:grid;gap:4px}' +
    '.nx-ecosystem-nav-panel a{display:flex!important;align-items:center;justify-content:space-between;padding:10px 11px;border-radius:9px;color:#dce9e1!important;font-size:11px!important;font-weight:650;white-space:nowrap}' +
    '.nx-ecosystem-nav-panel a:hover{background:rgba(166,239,197,.08);color:#baf2ce!important}' +
    '.side-nav .nx-ecosystem-nav{display:block;margin:9px 4px 0;padding:11px 9px;border-top:1px solid var(--line)}' +
    '.side-nav .nx-ecosystem-nav>summary{display:block;font-size:11px;color:#a9b7b1;background:transparent;border:0;padding:6px 2px}' +
    '.side-nav .nx-ecosystem-nav-panel{position:static;min-width:0;margin-top:8px;box-shadow:none;background:#0c1419}' +
    'body>footer,.home-footer,.pricing-footer,.app-footer{background:linear-gradient(180deg,rgba(18,31,36,.72),rgba(8,14,19,.98));border-top:1px solid rgba(210,235,220,.1);color:#8da198}' +
    'body>footer nav,.home-footer nav,.pricing-footer nav,.app-footer nav{display:flex;flex-wrap:wrap;gap:9px 17px;align-items:center}' +
    'body>footer a,.home-footer a,.pricing-footer a,.app-footer a{color:#aebfb6;transition:color .18s}' +
    'body>footer a:hover,.home-footer a:hover,.pricing-footer a:hover,.app-footer a:hover{color:#bdf2d0}' +
    '.nx-ecosystem-footer{flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px 17px;margin-top:13px;padding-top:12px;border-top:1px solid rgba(210,235,220,.08)}' +
    '.nx-ecosystem-footer a{font-size:10px!important;color:#83998e!important}' +
    '@media(max-width:760px){.site-header{height:auto;min-height:66px;padding-top:10px;padding-bottom:10px;gap:10px;align-items:center}.site-header nav{justify-content:flex-end;flex-wrap:wrap;gap:7px 10px}.site-header nav>a{font-size:10px}.nx-ecosystem-nav{margin:0}.nx-ecosystem-nav>summary{font-size:10px;padding:8px 9px}.site-header .nx-ecosystem-nav-panel{right:0;min-width:220px}.side-nav .nx-ecosystem-nav-panel{position:static}}' +
    '@media(max-width:480px){.site-header{flex-wrap:wrap}.site-header .brand{flex:1 1 150px}.site-header nav{width:100%;justify-content:space-between}.site-header nav>a{font-size:10px}.nx-ecosystem-nav-panel{right:0}}' +
    '</style>';
  if (!html.includes('id="nx-ecosystem-menu-styles"')) html = html.replace(/<\/head>/i, styles + '</head>');

  const footerMatch = /<footer\b[^>]*>[\s\S]*?<nav\b[^>]*>/i.exec(html);
  if (footerMatch && !html.slice(footerMatch.index, footerMatch.index + 1800).includes('nx-ecosystem-footer')) {
    const footerLinks = '<span class="nx-ecosystem-footer" style="display:flex;flex-wrap:wrap;gap:9px 16px;margin-top:10px">' +
      '<a href="https://nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Nexauren Hub ↗</a>' +
      '<a href="https://tools.nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Tools ↗</a>' +
      '<a href="https://business.nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Business Studio ↗</a>' +
      '<a href="https://artist.nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Nexauren Artist ↗</a>' +
      '<a href="https://discover.nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Discover ↗</a>' +
      '<a href="https://marketplace.nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Marketplace ↗</a>' +
      '<a href="https://pt.nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Blog PT ↗</a>' +
      '<a href="https://en.nexaurenstory.com/" target="_blank" rel="noopener noreferrer">Blog EN ↗</a></span>';
    const navEnd = html.indexOf("</nav>", footerMatch.index + footerMatch[0].length);
    if (navEnd >= 0) html = html.slice(0, navEnd) + footerLinks + html.slice(navEnd);
  }
  return html;
}

async function verifyFirebaseUser(request, env) {
  const projectId = text(env.FIREBASE_PROJECT_ID, 160);
  if (!projectId) {
    return { response: fail("Firebase Authentication is not configured for this Worker yet.", 503, "AUTH_NOT_CONFIGURED") };
  }

  const authorization = request.headers.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return { response: fail("Sign in is required to access saved business data.", 401, "AUTH_REQUIRED") };

  try {
    const token = match[1];
    let parts = token.split(".");
    if (parts.length !== 3) throw new Error("Invalid token format.");
    const headerPart = parts[0].replace(/-/g, "+").replace(/_/g, "/");
    const header = JSON.parse(atob(headerPart + "=".repeat((4 - headerPart.length % 4) % 4)));
    if (header.alg !== "RS256" || typeof header.kid !== "string") throw new Error("Unsupported token signature.");

    let certs = await getFirebaseCerts(false);
    if (!certs[header.kid]) certs = await getFirebaseCerts(true);
    const certificate = certs[header.kid];
    if (!certificate) throw new Error("Unknown signing key.");

    let key = importedFirebaseKeys.get(header.kid);
    if (!key) {
      key = await importX509(certificate, "RS256");
      importedFirebaseKeys.set(header.kid, key);
    }

    const { payload } = await jwtVerify(token, key, {
      algorithms: ["RS256"],
      audience: projectId,
      issuer: "https://securetoken.google.com/" + projectId,
      clockTolerance: 5
    });

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) throw new Error("Invalid token subject.");
    if (typeof payload.auth_time !== "number" || payload.auth_time > now + 5) throw new Error("Invalid authentication time.");
    if (typeof payload.iat !== "number" || payload.iat > now + 60) throw new Error("Invalid token issue time.");

    return {
      user: {
        uid: payload.sub,
        email: typeof payload.email === "string" ? payload.email.slice(0, 320) : null,
        name: typeof payload.name === "string" ? payload.name.slice(0, 120) : null
      }
    };
  } catch (error) {
    return { response: fail("Your sign-in session is invalid or expired. Sign in again.", 401, "INVALID_AUTH_TOKEN") };
  }
}

async function ensureUser(db, user) {
  await db.prepare(
    "INSERT INTO users (firebase_uid, email, display_name) VALUES (?, ?, ?) " +
    "ON CONFLICT(firebase_uid) DO UPDATE SET email = excluded.email, display_name = COALESCE(excluded.display_name, users.display_name), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"
  ).bind(user.uid, user.email, user.name).run();
}

async function ownedBusiness(db, businessId, uid) {
  if (!businessId) return false;
  const row = await db.prepare("SELECT id FROM businesses WHERE id = ? AND owner_uid = ?").bind(businessId, uid).first();
  return Boolean(row);
}

async function getUserPlan(db, uid) {
  const subscription = await db.prepare(
    "SELECT plan_key,status FROM business_subscriptions WHERE firebase_uid=? ORDER BY updated_at DESC,created_at DESC LIMIT 1"
  ).bind(uid).first();
  if (subscription?.status !== "ACTIVE") return "starter";
  return subscription.plan_key === "business" ? "business" : (subscription.plan_key === "pro" ? "pro" : "starter");
}

function csvCell(value) {
  let textValue = value === null || value === undefined ? "" : String(value);
  if (/^\s*[=+@-]/.test(textValue)) textValue = "'" + textValue;
  return '"' + textValue.replace(/"/g, '""').replace(/[\r\n]+/g, " ") + '"';
}

function csvDownload(filename, rows) {
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="' + filename + '"',
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function paypalModeMatchesEnvironment(env) {
  const mode = String(env.PAYPAL_MODE || "").trim().toLowerCase();
  return (env.APP_ENV === "test" && mode === "sandbox") ||
    (env.APP_ENV === "production" && mode === "live");
}

function paypalApiBase(env) {
  return String(env.PAYPAL_MODE || "").trim().toLowerCase() === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

async function paypalAccessToken(env) {
  if (!paypalModeMatchesEnvironment(env)) {
    throw new Error("PayPal billing mode does not match this Worker environment.");
  }
  const clientId = text(env.PAYPAL_CLIENT_ID, 2048);
  const clientSecret = text(env.PAYPAL_CLIENT_SECRET, 2048);
  if (!clientId || !clientSecret) throw new Error("PayPal REST credentials are not configured on this Worker.");
  const response = await fetch(paypalApiBase(env) + "/v1/oauth2/token", {
    method: "POST",
    headers: {
      authorization: "Basic " + btoa(clientId + ":" + clientSecret),
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json"
    },
    body: "grant_type=client_credentials"
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.access_token) {
    throw new Error("PayPal authentication failed (" + response.status + "). Check the REST app credentials for this environment.");
  }
  return payload.access_token;
}

async function paypalApi(env, path, method = "GET", body = null, requestId = null, rawJsonBody = false) {
  const token = await paypalAccessToken(env);
  const headers = { authorization: "Bearer " + token, accept: "application/json" };
  if (body !== null) headers["content-type"] = "application/json";
  if (requestId) headers["PayPal-Request-Id"] = requestId;
  const response = await fetch(paypalApiBase(env) + path, {
    method,
    headers,
    body: body === null ? undefined : (rawJsonBody ? String(body) : JSON.stringify(body))
  });
  const raw = await response.text();
  let payload = {};
  try { payload = raw ? JSON.parse(raw) : {}; } catch { payload = {}; }
  if (!response.ok) {
    const issue = text(payload.message || payload.name || payload.error_description, 220) || "PayPal returned an error.";
    throw new Error("PayPal request failed (" + response.status + "): " + issue);
  }
  return payload;
}

async function storePaypalSubscription(db, user, subscription, planKey) {
  const allowed = ["APPROVAL_PENDING", "APPROVED", "ACTIVE", "SUSPENDED", "CANCELLED", "EXPIRED", "PAYMENT_FAILED"];
  const status = allowed.includes(subscription.status) ? subscription.status : "APPROVAL_PENDING";
  await db.prepare(
    "INSERT INTO business_subscriptions (id,firebase_uid,paypal_subscription_id,paypal_plan_id,plan_key,status,payer_email,started_at,next_billing_time,last_payment_at) " +
    "VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(paypal_subscription_id) DO UPDATE SET " +
    "paypal_plan_id=excluded.paypal_plan_id,plan_key=excluded.plan_key,status=excluded.status,payer_email=COALESCE(excluded.payer_email,business_subscriptions.payer_email)," +
    "started_at=COALESCE(excluded.started_at,business_subscriptions.started_at),next_billing_time=COALESCE(excluded.next_billing_time,business_subscriptions.next_billing_time)," +
    "last_payment_at=COALESCE(excluded.last_payment_at,business_subscriptions.last_payment_at),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') " +
    "WHERE business_subscriptions.firebase_uid=excluded.firebase_uid"
  ).bind(
    crypto.randomUUID(), user.uid, subscription.id, subscription.plan_id, planKey, status,
    text(subscription.subscriber?.email_address, 320), text(subscription.start_time, 40),
    text(subscription.billing_info?.next_billing_time, 40), text(subscription.billing_info?.last_payment?.time, 40)
  ).run();
  const saved = await db.prepare("SELECT firebase_uid FROM business_subscriptions WHERE paypal_subscription_id=?").bind(subscription.id).first();
  return Boolean(saved && saved.firebase_uid === user.uid);
}

async function handlePaypalWebhook(request, env) {
  if (!paypalModeMatchesEnvironment(env)) return fail("PayPal billing is disabled for this Worker environment.", 503, "PAYPAL_DISABLED");
  const webhookId = text(env.PAYPAL_WEBHOOK_ID, 200);
  if (!webhookId) return fail("PAYPAL_WEBHOOK_ID has not been configured on this Worker.", 503, "PAYPAL_WEBHOOK_NOT_CONFIGURED");
  const headers = {
    auth_algo: request.headers.get("paypal-auth-algo"),
    cert_url: request.headers.get("paypal-cert-url"),
    transmission_id: request.headers.get("paypal-transmission-id"),
    transmission_sig: request.headers.get("paypal-transmission-sig"),
    transmission_time: request.headers.get("paypal-transmission-time")
  };
  if (Object.values(headers).some(value => !value)) return fail("PayPal webhook signature headers are incomplete.", 400, "INVALID_WEBHOOK_HEADERS");
  let rawEvent;
  let event;
  try {
    rawEvent = await request.text();
    event = JSON.parse(rawEvent);
  } catch {
    return fail("PayPal webhook body is not valid JSON.", 400, "INVALID_WEBHOOK_EVENT");
  }
  if (!text(event.id, 120) || !text(event.event_type, 160)) return fail("PayPal webhook event is missing its ID or type.", 400, "INVALID_WEBHOOK_EVENT");
  const verificationEnvelope = JSON.stringify({
    auth_algo: headers.auth_algo,
    cert_url: headers.cert_url,
    transmission_id: headers.transmission_id,
    transmission_sig: headers.transmission_sig,
    transmission_time: headers.transmission_time,
    webhook_id: webhookId
  });
  const verificationBody = verificationEnvelope.slice(0, -1) + ',"webhook_event":' + rawEvent + '}';
  const verification = await paypalApi(
    env,
    "/v1/notifications/verify-webhook-signature",
    "POST",
    verificationBody,
    null,
    true
  );
  if (verification.verification_status !== "SUCCESS") return fail("PayPal webhook signature verification failed.", 401, "INVALID_WEBHOOK_SIGNATURE");

  const type = event.event_type;
  const resource = event.resource || {};
  const subscriptionId = type.startsWith("BILLING.SUBSCRIPTION.")
    ? text(resource.id, 120)
    : text(resource.billing_agreement_id || resource.subscription_id, 120);
  const statusByEvent = {
    "BILLING.SUBSCRIPTION.CREATED": "APPROVAL_PENDING",
    "BILLING.SUBSCRIPTION.ACTIVATED": "ACTIVE",
    "BILLING.SUBSCRIPTION.CANCELLED": "CANCELLED",
    "BILLING.SUBSCRIPTION.SUSPENDED": "SUSPENDED",
    "BILLING.SUBSCRIPTION.EXPIRED": "EXPIRED",
    "BILLING.SUBSCRIPTION.PAYMENT.FAILED": "PAYMENT_FAILED"
  };
  const allowedSubscriptionStatuses = new Set(["APPROVAL_PENDING","APPROVED","ACTIVE","SUSPENDED","CANCELLED","EXPIRED","PAYMENT_FAILED"]);
  const nextStatus = statusByEvent[type] ||
    (type === "BILLING.SUBSCRIPTION.UPDATED" && allowedSubscriptionStatuses.has(resource.status) ? resource.status : null);
  const paymentAt = type === "PAYMENT.SALE.COMPLETED"
    ? text(resource.update_time || resource.create_time || event.create_time, 40)
    : null;
  if (subscriptionId) {
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO paypal_webhook_events (event_id,event_type) VALUES (?,?)").bind(event.id, type),
      env.DB.prepare(
        "UPDATE business_subscriptions SET status=COALESCE(?,status),last_payment_at=COALESCE(?,last_payment_at),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE paypal_subscription_id=? AND changes()=1"
      ).bind(nextStatus, paymentAt, subscriptionId)
    ]);
  } else {
    await env.DB.prepare("INSERT OR IGNORE INTO paypal_webhook_events (event_id,event_type) VALUES (?,?)").bind(event.id, type).run();
  }
  return json({ received: true });
}

async function runPaypalSandboxSetup(env) {
  if (env.APP_ENV !== "test" || String(env.PAYPAL_SETUP_ENABLED || "").trim().toLowerCase() !== "true") return;
  if (String(env.PAYPAL_MODE || "").trim().toLowerCase() !== "sandbox") throw new Error("PayPal setup is restricted to Sandbox.");

  const db = env.DB;
  await db.prepare("INSERT OR IGNORE INTO paypal_sandbox_setup (id,status) VALUES (1,'pending')").run();
  const claim = await db.prepare(
    "UPDATE paypal_sandbox_setup SET status='running',attempts=attempts+1,started_at=COALESCE(started_at,strftime('%Y-%m-%dT%H:%M:%fZ','now')),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),last_error=NULL " +
    "WHERE id=1 AND (status IN ('pending','failed') OR (status='running' AND updated_at < datetime('now','-10 minutes')))"
  ).run();
  if (!claim.meta || Number(claim.meta.changes || 0) < 1) return;

  try {
    let state = await db.prepare("SELECT * FROM paypal_sandbox_setup WHERE id=1").first();
    let productId = state.product_id;
    let proPlanId = state.pro_plan_id;
    let businessPlanId = state.business_plan_id;
    let webhookId = state.webhook_id;
    const requestBase = "nexauren-business-studio-test-20261228";

    if (!productId) {
      const product = await paypalApi(env, "/v1/catalogs/products", "POST", {
        name: "Business Studio",
        description: "Business Studio online business calculators and business workspace.",
        type: "SERVICE",
        category: "SOFTWARE",
        home_url: "https://businesstest.nexaurenstory.com/"
      }, requestBase + "-product");
      productId = text(product.id, 80);
      if (!productId) throw new Error("PayPal did not return a product ID.");
      await db.prepare("UPDATE paypal_sandbox_setup SET product_id=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1").bind(productId).run();
    }

    async function ensurePlan(existingId, planKey, planName, amount, requestId) {
      let id = existingId;
      let plan = null;
      if (id) {
        plan = await paypalApi(env, "/v1/billing/plans/" + encodeURIComponent(id));
      } else {
        plan = await paypalApi(env, "/v1/billing/plans", "POST", {
          product_id: productId,
          name: planName,
          description: planName + " monthly subscription for Business Studio.",
          billing_cycles: [{
            frequency: { interval_unit: "MONTH", interval_count: 1 },
            tenure_type: "REGULAR",
            sequence: 1,
            total_cycles: 0,
            pricing_scheme: { fixed_price: { value: amount, currency_code: "USD" } }
          }],
          payment_preferences: {
            auto_bill_outstanding: true,
            payment_failure_threshold: 3
          }
        }, requestId);
        id = text(plan.id, 80);
        if (!id) throw new Error("PayPal did not return a " + planKey + " plan ID.");
        await db.prepare(
          "UPDATE paypal_sandbox_setup SET " + (planKey === "pro" ? "pro_plan_id=?" : "business_plan_id=?") + ",updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
        ).bind(id).run();
      }
      if (plan && plan.status !== "ACTIVE") {
        await paypalApi(env, "/v1/billing/plans/" + encodeURIComponent(id) + "/activate", "POST", {});
      }
      return id;
    }

    proPlanId = await ensurePlan(proPlanId, "pro", "Business Studio Pro", "4.99", requestBase + "-pro-plan");
    businessPlanId = await ensurePlan(businessPlanId, "business", "Business Studio Business", "9.99", requestBase + "-business-plan");

    if (!webhookId) {
      const webhookUrl = "https://businesstest.nexaurenstory.com/api/paypal/webhook";
      const listing = await paypalApi(env, "/v1/notifications/webhooks?page_size=20&page=1");
      const existing = (Array.isArray(listing.webhooks) ? listing.webhooks : []).find(item => item.url === webhookUrl);
      if (existing && existing.id) {
        webhookId = text(existing.id, 120);
      } else {
        const registered = await paypalApi(env, "/v1/notifications/webhooks", "POST", {
          url: webhookUrl,
          event_types: [
            "BILLING.SUBSCRIPTION.CREATED",
            "BILLING.SUBSCRIPTION.ACTIVATED",
            "BILLING.SUBSCRIPTION.UPDATED",
            "BILLING.SUBSCRIPTION.CANCELLED",
            "BILLING.SUBSCRIPTION.SUSPENDED",
            "BILLING.SUBSCRIPTION.EXPIRED",
            "BILLING.SUBSCRIPTION.PAYMENT.FAILED",
            "PAYMENT.SALE.COMPLETED"
          ].map(name => ({ name }))
        }, requestBase + "-webhook");
        webhookId = text(registered.id, 120);
      }
      if (!webhookId) throw new Error("PayPal did not return a webhook ID.");
      await db.prepare(
        "UPDATE paypal_sandbox_setup SET webhook_id=?,webhook_url=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
      ).bind(webhookId,webhookUrl).run();
    }

    await db.prepare(
      "UPDATE paypal_sandbox_setup SET status='completed',last_error=NULL,completed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
    ).run();
  } catch (error) {
    const message = error && typeof error.message === "string" ? error.message.slice(0, 500) : "Unknown PayPal setup error.";
    await db.prepare(
      "UPDATE paypal_sandbox_setup SET status='failed',last_error=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
    ).bind(message).run();
    console.error("PayPal Sandbox resource setup failed:", message);
  }
}

async function runPaypalLiveSetup(env) {
  if (env.APP_ENV !== "production" || !paypalModeMatchesEnvironment(env)) {
    throw new Error("PayPal Live provisioning is restricted to the production Worker.");
  }
  const db = env.DB;
  await db.prepare("INSERT OR IGNORE INTO paypal_live_setup (id,status) VALUES (1,'pending')").run();
  const claim = await db.prepare(
    "UPDATE paypal_live_setup SET status='running',attempts=attempts+1,started_at=COALESCE(started_at,strftime('%Y-%m-%dT%H:%M:%fZ','now')),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),last_error=NULL " +
    "WHERE id=1 AND (status IN ('pending','failed') OR (status='running' AND updated_at < datetime('now','-10 minutes')))"
  ).run();
  if (!claim.meta || Number(claim.meta.changes || 0) < 1) return;
  try {
    const state = await db.prepare("SELECT * FROM paypal_live_setup WHERE id=1").first();
    let productId = state.product_id;
    let proPlanId = state.pro_plan_id;
    let businessPlanId = state.business_plan_id;
    const requestBase = "nexauren-business-studio-live-20261229";
    if (!productId) {
      const product = await paypalApi(env, "/v1/catalogs/products", "POST", {
        name: "Business Studio",
        description: "Business Studio online business calculators and business workspace.",
        type: "SERVICE",
        category: "SOFTWARE",
        home_url: "https://business.nexaurenstory.com/"
      }, requestBase + "-product");
      productId = text(product.id, 80);
      if (!productId) throw new Error("PayPal did not return a Live product ID.");
      await db.prepare("UPDATE paypal_live_setup SET product_id=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1").bind(productId).run();
    }
    async function ensurePlan(existingId, planKey, planName, amount, requestId) {
      let id = existingId;
      let plan;
      if (id) {
        plan = await paypalApi(env, "/v1/billing/plans/" + encodeURIComponent(id));
      } else {
        plan = await paypalApi(env, "/v1/billing/plans", "POST", {
          product_id: productId,
          name: planName,
          description: planName + " monthly subscription for Business Studio.",
          billing_cycles: [{
            frequency: { interval_unit: "MONTH", interval_count: 1 },
            tenure_type: "REGULAR",
            sequence: 1,
            total_cycles: 0,
            pricing_scheme: { fixed_price: { value: amount, currency_code: "USD" } }
          }],
          payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 3 }
        }, requestId);
        id = text(plan.id, 80);
        if (!id) throw new Error("PayPal did not return the Live " + planKey + " plan ID.");
        await db.prepare(
          "UPDATE paypal_live_setup SET " + (planKey === "pro" ? "pro_plan_id=?" : "business_plan_id=?") + ",updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
        ).bind(id).run();
      }
      if (plan && plan.status !== "ACTIVE") {
        await paypalApi(env, "/v1/billing/plans/" + encodeURIComponent(id) + "/activate", "POST", {});
      }
      return id;
    }
    proPlanId = await ensurePlan(proPlanId, "pro", "Business Studio Pro", "4.99", requestBase + "-pro-plan");
    businessPlanId = await ensurePlan(businessPlanId, "business", "Business Studio Business", "9.99", requestBase + "-business-plan");
    const webhookUrl = "https://business.nexaurenstory.com/api/paypal/webhook";
    const listing = await paypalApi(env, "/v1/notifications/webhooks?page_size=20&page=1");
    let webhook = (Array.isArray(listing.webhooks) ? listing.webhooks : []).find(item => item.url === webhookUrl);
    if (!webhook) {
      webhook = await paypalApi(env, "/v1/notifications/webhooks", "POST", {
        url: webhookUrl,
        event_types: [
          "BILLING.SUBSCRIPTION.CREATED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.UPDATED",
          "BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.EXPIRED",
          "BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.COMPLETED"
        ].map(name => ({ name }))
      }, requestBase + "-webhook");
    }
    const webhookId = text(webhook.id, 120);
    if (!webhookId) throw new Error("PayPal did not return a Live webhook ID.");
    await db.prepare(
      "UPDATE paypal_live_setup SET webhook_id=?,webhook_url=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
    ).bind(webhookId,webhookUrl).run();
    await db.prepare(
      "UPDATE paypal_live_setup SET status='completed',last_error=NULL,completed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
    ).run();
  } catch (error) {
    const message = error && typeof error.message === "string" ? error.message.slice(0, 500) : "Unknown PayPal Live setup error.";
    await db.prepare(
      "UPDATE paypal_live_setup SET status='failed',last_error=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1"
    ).bind(message).run();
    console.error("PayPal Live resource setup failed:", message);
  }
}

async function routeApi(request, env, url) {
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (path === "/api/health") {
    if (method !== "GET") return fail("Method not allowed.", 405, "METHOD_NOT_ALLOWED");
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      const schema = await env.DB.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('users','businesses','clients','documents','document_items','document_tax_components','document_payments','document_templates','business_subscriptions','paypal_webhook_events','paypal_sandbox_setup','paypal_live_setup')"
      ).all();
      const found = new Set((schema.results || []).map((row) => row.name));
      const schemaReady = ["users","businesses","clients","documents","document_items","document_tax_components","document_payments","document_templates","business_subscriptions","paypal_webhook_events","paypal_sandbox_setup","paypal_live_setup"].every((name) => found.has(name));
      const paypalModeReady = paypalModeMatchesEnvironment(env);
      const paypalCredentialsReady = Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
      const paypalPlanIdsReady = Boolean(env.PAYPAL_PRO_PLAN_ID && env.PAYPAL_BUSINESS_PLAN_ID);
      const paypalCheckoutReady = paypalModeReady && paypalCredentialsReady && paypalPlanIdsReady;
      return json({
        status: schemaReady ? "ok" : "needs_migrations",
        database: "connected",
        schemaReady,
        environment: env.APP_ENV || "unknown",
        paypalModeValue: String(env.PAYPAL_MODE || "").trim() || "unset",
        paypalModeReady,
        paypalCredentialsReady,
        paypalPlanIdsReady,
        paypalCheckoutReady,
        paypalWebhookReady: Boolean(env.PAYPAL_WEBHOOK_ID),
        paypalSetupTokenReady: Boolean(env.PAYPAL_SETUP_TOKEN),
        product: "Business Studio"
      }, schemaReady ? 200 : 503);
    } catch (error) {
      return fail("The D1 database binding could not be queried.", 503, "DATABASE_UNAVAILABLE");
    }
  }

  if (path === "/api/paypal/webhook" && method === "POST") {
    try { return await handlePaypalWebhook(request, env); }
    catch (error) {
      const message = error && typeof error.message === "string" ? error.message : "";
      return fail(message || "PayPal webhook could not be processed.", 502, "PAYPAL_WEBHOOK_ERROR");
    }
  }

  if (path === "/api/admin/paypal/sandbox-setup") {
    if (method !== "POST") return fail("Method not allowed.", 405, "METHOD_NOT_ALLOWED");
    if (env.APP_ENV !== "test" || String(env.PAYPAL_SETUP_ENABLED || "").trim().toLowerCase() !== "true") {
      return fail("Sandbox setup is disabled.", 404, "NOT_FOUND");
    }
    const setupBody = await readJson(request);
    const headerFingerprint = text(request.headers.get("x-business-studio-setup-fingerprint"), 64) || "";
    const suppliedFingerprint = headerFingerprint || text(setupBody.setupTokenFingerprint, 64) || "";
    const expectedFingerprint = await shortSecretFingerprint(env.PAYPAL_SETUP_TOKEN);
    if (!expectedFingerprint) return fail("The setup token fingerprint is missing or malformed.", 401, "SETUP_TOKEN_FINGERPRINT_INVALID");
    if (!/^[a-f0-9]{64}$/i.test(suppliedFingerprint)) return fail("The setup token fingerprint is missing or malformed.", 401, "SETUP_TOKEN_FINGERPRINT_INVALID");
    if (suppliedFingerprint.length !== expectedFingerprint.length) return fail("The setup token fingerprint does not match.", 401, "SETUP_TOKEN_FINGERPRINT_MISMATCH");
    let mismatch = 0;
    for (let i = 0; i < expectedFingerprint.length; i++) mismatch |= suppliedFingerprint.charCodeAt(i) ^ expectedFingerprint.charCodeAt(i);
    if (mismatch !== 0) return fail("The setup token fingerprint does not match.", 401, "SETUP_TOKEN_FINGERPRINT_MISMATCH");

    await runPaypalSandboxSetup(env);
    const state = await env.DB.prepare(
      "SELECT status,product_id,pro_plan_id,business_plan_id,webhook_id,last_error FROM paypal_sandbox_setup WHERE id=1"
    ).first();
    if (!state || state.status !== "completed") {
      return fail(state?.last_error || "PayPal Sandbox setup has not completed.", 502, "PAYPAL_SETUP_FAILED");
    }
    return json({
      status: "completed",
      productId: state.product_id,
      proPlanId: state.pro_plan_id,
      businessPlanId: state.business_plan_id,
      webhookId: state.webhook_id
    });
  }

  if (path === "/api/admin/paypal/live-setup") {
    if (method !== "POST") return fail("Method not allowed.", 405, "METHOD_NOT_ALLOWED");
    if (env.APP_ENV !== "production" || !paypalModeMatchesEnvironment(env)) return fail("PayPal Live setup is disabled.", 404, "NOT_FOUND");
    const setupBody = await readJson(request);
    const headerFingerprint = text(request.headers.get("x-business-studio-setup-fingerprint"), 64) || "";
    const suppliedFingerprint = headerFingerprint || text(setupBody.setupTokenFingerprint, 64) || "";
    const expectedFingerprint = await shortSecretFingerprint(env.PAYPAL_SETUP_TOKEN);
    if (!expectedFingerprint) return fail("The temporary PayPal setup token is not active on this Worker version.", 503, "SETUP_TOKEN_NOT_ACTIVE");
    if (!/^[a-f0-9]{64}$/i.test(suppliedFingerprint)) return fail("The supplied setup fingerprint must be a 64-character SHA-256 hash.", 401, "SETUP_FINGERPRINT_MALFORMED");
    if (suppliedFingerprint.length !== expectedFingerprint.length) return fail("The setup token fingerprint does not match.", 401, "SETUP_TOKEN_FINGERPRINT_MISMATCH");
    let mismatch = 0;
    for (let i = 0; i < expectedFingerprint.length; i++) mismatch |= suppliedFingerprint.charCodeAt(i) ^ expectedFingerprint.charCodeAt(i);
    if (mismatch !== 0) return fail("The setup token fingerprint does not match.", 401, "SETUP_TOKEN_FINGERPRINT_MISMATCH");
    await runPaypalLiveSetup(env);
    const state = await env.DB.prepare("SELECT status,product_id,pro_plan_id,business_plan_id,webhook_id,last_error FROM paypal_live_setup WHERE id=1").first();
    if (!state || state.status !== "completed") return fail(state?.last_error || "PayPal Live setup has not completed.", 502, "PAYPAL_LIVE_SETUP_FAILED");
    return json({status:"completed",productId:state.product_id,proPlanId:state.pro_plan_id,businessPlanId:state.business_plan_id,webhookId:state.webhook_id});
  }

  if (!path.startsWith("/api/")) return fail("API route not found.", 404, "NOT_FOUND");

  const auth = await verifyFirebaseUser(request, env);
  if (auth.response) return auth.response;
  const user = auth.user;
  await ensureUser(env.DB, user);

  if (path === "/api/billing" && method === "GET") {
    const subscription = await env.DB.prepare(
      "SELECT plan_key,status,payer_email,started_at,next_billing_time,last_payment_at,created_at FROM business_subscriptions WHERE firebase_uid=? ORDER BY updated_at DESC,created_at DESC LIMIT 1"
    ).bind(user.uid).first();
    const plan = subscription && subscription.status === "ACTIVE" ? subscription.plan_key : "starter";
    return json({
      plan,
      subscription: subscription || null,
      modeValue: String(env.PAYPAL_MODE || "").trim() || "unset",
      modeReady: paypalModeMatchesEnvironment(env),
      credentialsReady: Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET),
      planIdsReady: Boolean(env.PAYPAL_PRO_PLAN_ID && env.PAYPAL_BUSINESS_PLAN_ID),
      checkoutReady: paypalModeMatchesEnvironment(env) &&
        Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET && env.PAYPAL_PRO_PLAN_ID && env.PAYPAL_BUSINESS_PLAN_ID),
      webhookReady: Boolean(env.PAYPAL_WEBHOOK_ID)
    });
  }

  if (path === "/api/billing/subscribe" && method === "POST") {
    const body = await readJson(request);
    const planKey = String(body.plan || "").toLowerCase();
    if (!["pro", "business"].includes(planKey)) return fail("Choose a valid paid plan.", 400, "INVALID_PLAN");
    if (!paypalModeMatchesEnvironment(env)) return fail("PayPal billing is disabled for this Worker environment.", 503, "PAYPAL_DISABLED");
    const planId = planKey === "pro" ? text(env.PAYPAL_PRO_PLAN_ID, 128) : text(env.PAYPAL_BUSINESS_PLAN_ID, 128);
    if (!planId) return fail("The PayPal plan ID for this tier is missing from Worker secrets.", 503, "PAYPAL_PLAN_NOT_CONFIGURED");
    const current = await env.DB.prepare(
      "SELECT paypal_subscription_id,status FROM business_subscriptions WHERE firebase_uid=? AND status IN ('APPROVAL_PENDING','APPROVED','ACTIVE','SUSPENDED') AND (status!='APPROVAL_PENDING' OR created_at > datetime('now','-30 minutes')) ORDER BY created_at DESC LIMIT 1"
    ).bind(user.uid).first();
    if (current) return fail("An existing subscription or PayPal approval is already in progress for this account.", 409, "SUBSCRIPTION_ALREADY_EXISTS");
    const origin = url.origin;
    const acceptLanguage = request.headers.get("accept-language") || "";
    const paypalLocale = /^pt/i.test(acceptLanguage) ? "pt-BR" : (/^fr/i.test(acceptLanguage) ? "fr-FR" : (/^es/i.test(acceptLanguage) ? "es-ES" : "en-US"));
    let created;
    try {
      created = await paypalApi(env, "/v1/billing/subscriptions", "POST", {
        plan_id: planId,
        custom_id: user.uid,
        subscriber: user.email ? { email_address: user.email } : undefined,
        application_context: {
          brand_name: "Business Studio",
          locale: paypalLocale,
          user_action: "SUBSCRIBE_NOW",
          shipping_preference: "NO_SHIPPING",
          return_url: origin + "/pricing/?billing=return",
          cancel_url: origin + "/pricing/?billing=cancel"
        }
      }, crypto.randomUUID());
    } catch (error) {
      return fail(error.message || "PayPal could not create the subscription.", 502, "PAYPAL_CREATE_FAILED");
    }
    const approvalUrl = (created.links || []).find(link => link.rel === "approve" || link.rel === "payer-action")?.href;
    if (!created.id || !approvalUrl) return fail("PayPal did not return a subscription approval link.", 502, "PAYPAL_APPROVAL_LINK_MISSING");
    const linked = await storePaypalSubscription(env.DB, user, {
      id: created.id,
      plan_id: created.plan_id || planId,
      status: created.status || "APPROVAL_PENDING",
      subscriber: created.subscriber || null,
      start_time: created.start_time || null
    }, planKey);
    if (!linked) return fail("The PayPal subscription could not be linked to this account.", 409, "SUBSCRIPTION_LINK_FAILED");
    return json({ subscriptionId: created.id, status: created.status || "APPROVAL_PENDING", approvalUrl });
  }

  if (path === "/api/billing/confirm" && method === "POST") {
    const body = await readJson(request);
    let subscriptionId = text(body.subscriptionId, 120);
    let recoveredFromPending = false;
    if (!subscriptionId) {
      const pending = await env.DB.prepare(
        "SELECT paypal_subscription_id FROM business_subscriptions WHERE firebase_uid=? AND status IN ('APPROVAL_PENDING','APPROVED') AND julianday(created_at) > julianday('now','-24 hours') ORDER BY created_at DESC LIMIT 1"
      ).bind(user.uid).first();
      subscriptionId = text(pending?.paypal_subscription_id, 120);
      recoveredFromPending = Boolean(subscriptionId);
    }
    if (!subscriptionId || !/^I-[A-Z0-9]+$/i.test(subscriptionId)) {
      return fail("No recent PayPal approval is waiting to be confirmed on this account. Open Plans & Billing before trying again.", 404, "PENDING_SUBSCRIPTION_NOT_FOUND");
    }
    let subscription;
    try { subscription = await paypalApi(env, "/v1/billing/subscriptions/" + encodeURIComponent(subscriptionId)); }
    catch (error) { return fail(error.message || "PayPal could not verify the subscription.", 502, "PAYPAL_LOOKUP_FAILED"); }
    if (subscription.custom_id !== user.uid) return fail("This PayPal subscription is not linked to the signed-in account.", 403, "SUBSCRIPTION_OWNER_MISMATCH");
    const proPlanId = text(env.PAYPAL_PRO_PLAN_ID, 128);
    const businessPlanId = text(env.PAYPAL_BUSINESS_PLAN_ID, 128);
    const planKey = subscription.plan_id === proPlanId ? "pro" : (subscription.plan_id === businessPlanId ? "business" : null);
    if (!planKey) return fail("The PayPal subscription uses an unknown Business Studio plan.", 400, "UNKNOWN_PAYPAL_PLAN");
    const linked = await storePaypalSubscription(env.DB, user, subscription, planKey);
    if (!linked) return fail("The subscription could not be linked to this account.", 409, "SUBSCRIPTION_LINK_FAILED");
    return json({
      subscriptionId,
      plan: planKey,
      status: subscription.status,
      active: subscription.status === "ACTIVE",
      recoveredFromPending
    });
  }
  if (path === "/api/billing/cancel" && method === "POST") {
    const current = await env.DB.prepare(
      "SELECT paypal_subscription_id FROM business_subscriptions WHERE firebase_uid=? AND status IN ('ACTIVE','APPROVED','SUSPENDED') ORDER BY updated_at DESC LIMIT 1"
    ).bind(user.uid).first();
    if (!current) return fail("There is no active subscription to cancel.", 404, "SUBSCRIPTION_NOT_FOUND");
    try {
      await paypalApi(env, "/v1/billing/subscriptions/" + encodeURIComponent(current.paypal_subscription_id) + "/cancel", "POST", {
        reason: "Cancelled by the subscriber from Business Studio."
      }, crypto.randomUUID());
    } catch (error) {
      return fail(error.message || "PayPal could not cancel the subscription.", 502, "PAYPAL_CANCEL_FAILED");
    }
    await env.DB.prepare(
      "UPDATE business_subscriptions SET status='CANCELLED',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE firebase_uid=? AND paypal_subscription_id=?"
    ).bind(user.uid,current.paypal_subscription_id).run();
    return json({ cancelled: true });
  }

  if (path === "/api/me" && method === "GET") {
    const businesses = await env.DB.prepare(
      "SELECT id, name, legal_name, email, phone, website, address_line1, address_line2, city, region, postal_code, country_code, tax_number, default_currency_code, default_currency_exponent, logo_url, created_at, updated_at FROM businesses WHERE owner_uid = ? ORDER BY created_at ASC"
    ).bind(user.uid).all();
    return json({ user: { uid: user.uid, email: user.email, name: user.name }, businesses: businesses.results || [] });
  }

  if (path === "/api/businesses" && method === "GET") {
    const result = await env.DB.prepare(
      "SELECT id, name, legal_name, email, phone, website, address_line1, address_line2, city, region, postal_code, country_code, tax_number, default_currency_code, default_currency_exponent, logo_url, created_at, updated_at FROM businesses WHERE owner_uid = ? ORDER BY created_at ASC"
    ).bind(user.uid).all();
    return json({ businesses: result.results || [] });
  }

  if (path === "/api/businesses" && method === "POST") {
    const body = await readJson(request);
    const name = text(body.name, 160);
    if (!name) return fail("Business name is required.");
    if (await getUserPlan(env.DB, user.uid) === "starter") {
      const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM businesses WHERE owner_uid=?").bind(user.uid).first();
      if (Number(count?.total || 0) >= 1) return fail("Starter includes one saved business profile. Upgrade to Pro to add another workspace.", 403, "STARTER_BUSINESS_LIMIT");
    }
    const id = crypto.randomUUID();
    const currency = (text(body.defaultCurrencyCode, 3) || "USD").toUpperCase();
    const exponent = Number.isInteger(body.defaultCurrencyExponent) ? body.defaultCurrencyExponent : 2;
    if (!/^[A-Z]{3}$/.test(currency) || exponent < 0 || exponent > 3) return fail("Currency settings are invalid.");
    const statements = [
      env.DB.prepare(
        "INSERT INTO businesses (id, owner_uid, name, legal_name, email, phone, website, address_line1, address_line2, city, region, postal_code, country_code, tax_number, default_currency_code, default_currency_exponent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(
        id, user.uid, name, text(body.legalName,160), text(body.email,320), text(body.phone,60),
        text(body.website,500), text(body.addressLine1,180), text(body.addressLine2,180),
        text(body.city,100), text(body.region,100), text(body.postalCode,32),
        text(body.countryCode,2)?.toUpperCase() || null, text(body.taxNumber,100), currency, exponent
      ),
      env.DB.prepare(
        "INSERT INTO business_settings (id, business_id, default_currency_code, default_currency_exponent) VALUES (?, ?, ?, ?)"
      ).bind(crypto.randomUUID(), id, currency, exponent)
    ];
    await env.DB.batch(statements);
    return json({ id, name, defaultCurrencyCode: currency, defaultCurrencyExponent: exponent }, 201);
  }

  const businessMatch = path.match(/^\/api\/businesses\/([a-f0-9-]{36})$/i);
  if (businessMatch && method === "PATCH") {
    const businessId = businessMatch[1];
    if (!await ownedBusiness(env.DB, businessId, user.uid)) return fail("Business not found.", 404, "BUSINESS_NOT_FOUND");
    const body = await readJson(request);
    const columns = {
      name: ["name",160], legalName: ["legal_name",160], email: ["email",320], phone: ["phone",60],
      website: ["website",500], addressLine1: ["address_line1",180], addressLine2: ["address_line2",180],
      city: ["city",100], region: ["region",100], postalCode: ["postal_code",32],
      countryCode: ["country_code",2], taxNumber: ["tax_number",100]
    };
    const sets = [];
    const values = [];
    for (const [input, config] of Object.entries(columns)) {
      if (Object.prototype.hasOwnProperty.call(body, input)) {
        sets.push(config[0] + " = ?");
        const value = text(body[input], config[1]);
        values.push(input === "countryCode" && value ? value.toUpperCase() : value);
      }
    }
    if (body.defaultCurrencyCode !== undefined) {
      const currency = (text(body.defaultCurrencyCode,3) || "").toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) return fail("Currency code must contain three letters.");
      sets.push("default_currency_code = ?");
      values.push(currency);
    }
    if (body.defaultCurrencyExponent !== undefined) {
      const exponent = Number(body.defaultCurrencyExponent);
      if (!Number.isInteger(exponent) || exponent < 0 || exponent > 3) return fail("Currency decimal setting is invalid.");
      sets.push("default_currency_exponent = ?");
      values.push(exponent);
    }
    if (!sets.length) return fail("There are no business fields to update.");
    sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
    values.push(businessId, user.uid);
    await env.DB.prepare("UPDATE businesses SET " + sets.join(", ") + " WHERE id = ? AND owner_uid = ?").bind(...values).run();
    return json({ updated: true, id: businessId });
  }

  if (path === "/api/clients" && method === "GET") {
    const businessId = url.searchParams.get("businessId");
    if (!await ownedBusiness(env.DB, businessId, user.uid)) return fail("Business not found.", 404, "BUSINESS_NOT_FOUND");
    const rows = await env.DB.prepare(
      "SELECT id, name, company, email, phone, tax_number, address_line1, address_line2, city, region, postal_code, country_code, notes, created_at, updated_at FROM clients WHERE business_id = ? AND archived_at IS NULL ORDER BY name COLLATE NOCASE"
    ).bind(businessId).all();
    return json({ clients: rows.results || [] });
  }

  if (path === "/api/clients" && method === "POST") {
    const body = await readJson(request);
    const businessId = text(body.businessId, 36);
    if (!await ownedBusiness(env.DB, businessId, user.uid)) return fail("Business not found.", 404, "BUSINESS_NOT_FOUND");
    const name = text(body.name,160);
    if (!name) return fail("Client name is required.");
    if (await getUserPlan(env.DB, user.uid) === "starter") {
      const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM clients c JOIN businesses b ON b.id=c.business_id WHERE b.owner_uid=? AND c.archived_at IS NULL").bind(user.uid).first();
      if (Number(count?.total || 0) >= 5) return fail("Starter allows up to five saved clients. Upgrade to Pro for unlimited clients.", 403, "STARTER_CLIENT_LIMIT");
    }
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO clients (id,business_id,name,company,email,phone,tax_number,address_line1,address_line2,city,region,postal_code,country_code,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      id,businessId,name,text(body.company,160),text(body.email,320),text(body.phone,60),text(body.taxNumber,100),
      text(body.addressLine1,180),text(body.addressLine2,180),text(body.city,100),text(body.region,100),
      text(body.postalCode,32),text(body.countryCode,2)?.toUpperCase()||null,text(body.notes,2000)
    ).run();
    return json({ id, name }, 201);
  }

  const clientMatch = path.match(/^\/api\/clients\/([a-f0-9-]{36})$/i);
  if (clientMatch && (method === "PATCH" || method === "DELETE")) {
    const clientId = clientMatch[1];
    const client = await env.DB.prepare(
      "SELECT c.id FROM clients c JOIN businesses b ON b.id = c.business_id WHERE c.id = ? AND b.owner_uid = ? AND c.archived_at IS NULL"
    ).bind(clientId,user.uid).first();
    if (!client) return fail("Client not found.",404,"CLIENT_NOT_FOUND");
    if (method === "DELETE") {
      await env.DB.prepare("UPDATE clients SET archived_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(clientId).run();
      return json({ archived: true });
    }
    const body = await readJson(request);
    const map = {name:["name",160],company:["company",160],email:["email",320],phone:["phone",60],taxNumber:["tax_number",100],addressLine1:["address_line1",180],addressLine2:["address_line2",180],city:["city",100],region:["region",100],postalCode:["postal_code",32],countryCode:["country_code",2],notes:["notes",2000]};
    const sets=[], values=[];
    for (const [input,config] of Object.entries(map)) {
      if (Object.prototype.hasOwnProperty.call(body,input)) {
        const value=text(body[input],config[1]);
        sets.push(config[0]+" = ?");
        values.push(input==="countryCode"&&value?value.toUpperCase():value);
      }
    }
    if (!sets.length) return fail("There are no client fields to update.");
    sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
    values.push(clientId);
    await env.DB.prepare("UPDATE clients SET "+sets.join(", ")+" WHERE id = ?").bind(...values).run();
    return json({updated:true,id:clientId});
  }

  if (path === "/api/documents" && method === "GET") {
    const businessId=url.searchParams.get("businessId");
    if (!await ownedBusiness(env.DB,businessId,user.uid)) return fail("Business not found.",404,"BUSINESS_NOT_FOUND");
    const rows=await env.DB.prepare(
      "SELECT d.id,d.document_type,d.document_number,d.status,d.issue_date,d.due_date,d.expiry_date,d.currency_code,d.currency_exponent,d.subtotal_minor,d.tax_minor,d.total_minor,d.created_at,c.name AS client_name FROM documents d LEFT JOIN clients c ON c.id=d.client_id WHERE d.business_id=? ORDER BY d.issue_date DESC,d.created_at DESC LIMIT 100"
    ).bind(businessId).all();
    return json({documents:rows.results||[]});
  }

  if(path==="/api/documents"&&method==="POST"){
    const body=await readJson(request);
    const businessId=text(body.businessId,36);
    if(!await ownedBusiness(env.DB,businessId,user.uid))return fail("Business not found.",404,"BUSINESS_NOT_FOUND");
    if (await getUserPlan(env.DB, user.uid) === "starter") {
      const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM documents d JOIN businesses b ON b.id=d.business_id WHERE b.owner_uid=?").bind(user.uid).first();
      if (Number(count?.total || 0) >= 50) return fail("Starter includes up to 50 cloud-saved documents. Upgrade to Pro for unlimited saved documents.", 403, "STARTER_DOCUMENT_LIMIT");
    }
    const type=body.documentType;
    if(!["quote","invoice","receipt"].includes(type))return fail("Document type is invalid.");
    const number=text(body.documentNumber,80);
    if(!number)return fail("Document number is required.");
    if(!validDate(body.issueDate))return fail("A valid issue date is required.");
    if(body.dueDate&&!validDate(body.dueDate))return fail("The due date is invalid.");
    if(body.expiryDate&&!validDate(body.expiryDate))return fail("The expiry date is invalid.");
    const currency=(text(body.currencyCode,3)||"USD").toUpperCase();
    const exponent=Number.isInteger(body.currencyExponent)?body.currencyExponent:2;
    if(!/^[A-Z]{3}$/.test(currency)||exponent<0||exponent>3)return fail("Currency settings are invalid.");
    if(!Array.isArray(body.items)||body.items.length<1||body.items.length>100)return fail("A document must contain between 1 and 100 items.");
    const taxRateBps=body.taxRateBps===undefined?0:Number(body.taxRateBps);
    if(!Number.isInteger(taxRateBps)||taxRateBps<0||taxRateBps>10000)return fail("Tax rate must be between 0 and 100 percent.");
    let clientId=text(body.clientId,36);
    if(clientId){
      const client=await env.DB.prepare("SELECT id FROM clients WHERE id=? AND business_id=? AND archived_at IS NULL").bind(clientId,businessId).first();
      if(!client)return fail("The selected client does not belong to this business.",400,"INVALID_CLIENT");
    }
    const factor=Math.pow(10,exponent);
    const safeItems=[];
    let subtotal=0;
    for(let i=0;i<body.items.length;i++){
      const item=body.items[i]||{};
      const description=text(item.description,500);
      const quantity=Number(item.quantity);
      const unitPrice=Number(item.unitPrice);
      if(!description||!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(unitPrice)||unitPrice<0)return fail("One or more document items are invalid.");
      const lineSubtotal=Math.round(quantity*unitPrice*factor);
      const unitPriceMinor=Math.round(unitPrice*factor);
      const lineTax=Math.round(lineSubtotal*taxRateBps/10000);
      if(!Number.isSafeInteger(lineSubtotal)||!Number.isSafeInteger(unitPriceMinor)||!Number.isSafeInteger(lineTax))return fail("One or more item amounts are outside the supported range.");
      subtotal+=lineSubtotal;
      if(!Number.isSafeInteger(subtotal))return fail("The document subtotal is outside the supported range.");
      safeItems.push({description,quantity:String(quantity),unitPriceMinor,lineSubtotalMinor:lineSubtotal,lineTaxMinor:lineTax,lineTotalMinor:lineSubtotal+lineTax,sortOrder:i});
    }
    const tax=safeItems.reduce((sum,item)=>sum+item.lineTaxMinor,0);
    const total=subtotal+tax;
    if(!Number.isSafeInteger(total)||total<0)return fail("The document total is outside the supported range.");
    const id=crypto.randomUUID();
    const receipt=type==="receipt";
    const requestedStatus=text(body.status,20);
    const allowedStatuses=type==="quote"?["draft","sent","accepted","expired","cancelled"]:(type==="invoice"?["draft","sent","paid","overdue","cancelled"]:["paid"]);
    if(requestedStatus&&!allowedStatuses.includes(requestedStatus))return fail("The selected document status is not valid for this document type.");
    const documentStatus=receipt?"paid":(requestedStatus||"draft");
    if(receipt&&total<=0)return fail("A receipt must record a payment greater than zero.");
    const stmts=[
      env.DB.prepare(
        "INSERT INTO documents (id,business_id,client_id,document_type,document_number,status,issue_date,due_date,expiry_date,currency_code,currency_exponent,notes,terms,subtotal_minor,tax_minor,total_minor,tax_rate_bps,amount_paid_minor,paid_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(
        id,businessId,clientId,type,number,documentStatus,body.issueDate,
        body.dueDate||null,body.expiryDate||null,currency,exponent,text(body.notes,4000),text(body.terms,4000),
        subtotal,tax,total,taxRateBps,receipt?total:0,receipt?body.issueDate:null
      )
    ];
    for(const item of safeItems){
      stmts.push(env.DB.prepare(
        "INSERT INTO document_items (id,document_id,description,quantity,unit_price_minor,tax_rate_bps,line_subtotal_minor,line_tax_minor,line_total_minor,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)"
      ).bind(crypto.randomUUID(),id,item.description,item.quantity,item.unitPriceMinor,taxRateBps,item.lineSubtotalMinor,item.lineTaxMinor,item.lineTotalMinor,item.sortOrder));
    }
    if(taxRateBps>0){
      stmts.push(env.DB.prepare(
        "INSERT INTO document_tax_components (id,document_id,label,rate_bps,taxable_minor,amount_minor,sort_order) VALUES (?,?,?,?,?,?,?)"
      ).bind(crypto.randomUUID(),id,text(body.taxLabel,80)||"Tax",taxRateBps,subtotal,tax,0));
    }
    if(receipt){
      stmts.push(env.DB.prepare(
        "INSERT INTO document_payments (id,document_id,amount_minor,payment_date,payment_method,reference,notes) VALUES (?,?,?,?,?,?,?)"
      ).bind(crypto.randomUUID(),id,total,body.issueDate,text(body.paymentMethod,60),text(body.paymentReference,120),text(body.paymentNotes,1000)));
    }
    try{
      await env.DB.batch(stmts);
    }catch(error){
      if(String(error).includes("UNIQUE"))return fail("This document number is already in use for this document type.",409,"DUPLICATE_DOCUMENT_NUMBER");
      throw error;
    }
    return json({id,documentType:type,documentNumber:number,status:documentStatus,currencyCode:currency,subtotalMinor:subtotal,taxMinor:tax,totalMinor:total},201);
  }

  const paymentMatch=path.match(/^\/api\/documents\/([a-f0-9-]{36})\/payments$/i);
  if(paymentMatch&&method==="POST"){
    const documentId=paymentMatch[1];
    const doc=await env.DB.prepare(
      "SELECT d.id,d.document_type,d.status,d.total_minor,d.amount_paid_minor FROM documents d JOIN businesses b ON b.id=d.business_id WHERE d.id=? AND b.owner_uid=?"
    ).bind(documentId,user.uid).first();
    if(!doc)return fail("Document not found.",404,"DOCUMENT_NOT_FOUND");
    if(doc.document_type!=="invoice")return fail("Payments can only be recorded against invoices.",400,"INVALID_DOCUMENT_TYPE");
    const body=await readJson(request);
    const amountMinor=Number(body.amountMinor);
    if(!Number.isSafeInteger(amountMinor)||amountMinor<=0)return fail("Payment amount must be a positive whole number in the document currency's minor unit.");
    if(!validDate(body.paymentDate))return fail("A valid payment date is required.");
    const alreadyPaid=Number(doc.amount_paid_minor)||0;
    const total=Number(doc.total_minor)||0;
    if(amountMinor>total-alreadyPaid)return fail("Payment exceeds the outstanding invoice balance.",400,"PAYMENT_EXCEEDS_BALANCE");
    const newPaid=alreadyPaid+amountMinor;
    const nextStatus=newPaid===total?"paid":(doc.status==="draft"?"sent":doc.status);
    const paymentId=crypto.randomUUID();
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO document_payments (id,document_id,amount_minor,payment_date,payment_method,reference,notes) VALUES (?,?,?,?,?,?,?)"
      ).bind(paymentId,documentId,amountMinor,body.paymentDate,text(body.paymentMethod,60),text(body.reference,120),text(body.notes,1000)),
      env.DB.prepare(
        "UPDATE documents SET amount_paid_minor=?,paid_at=?,status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?"
      ).bind(newPaid,newPaid===total?body.paymentDate:null,nextStatus,documentId)
    ]);
    return json({paymentId,documentId,amountPaidMinor:newPaid,outstandingMinor:total-newPaid,status:nextStatus},201);
  }

  const documentMatch=path.match(/^\/api\/documents\/([a-f0-9-]{36})$/i);
  if(documentMatch&&method==="GET"){
    const documentId=documentMatch[1];
    const doc=await env.DB.prepare(
      "SELECT d.* FROM documents d JOIN businesses b ON b.id=d.business_id WHERE d.id=? AND b.owner_uid=?"
    ).bind(documentId,user.uid).first();
    if(!doc)return fail("Document not found.",404,"DOCUMENT_NOT_FOUND");
    const [items,taxes,payments]=await Promise.all([
      env.DB.prepare("SELECT * FROM document_items WHERE document_id=? ORDER BY sort_order").bind(documentId).all(),
      env.DB.prepare("SELECT * FROM document_tax_components WHERE document_id=? ORDER BY sort_order").bind(documentId).all(),
      env.DB.prepare("SELECT * FROM document_payments WHERE document_id=? ORDER BY payment_date DESC").bind(documentId).all()
    ]);
    return json({document:doc,items:items.results||[],taxes:taxes.results||[],payments:payments.results||[]});
  }

  if ((path === "/api/exports/clients.csv" || path === "/api/exports/documents.csv") && method === "GET") {
    const plan = await getUserPlan(env.DB, user.uid);
    if (plan !== "business") return fail("CSV exports are available on the Business plan. Upgrade to Business to export your records.", 403, "BUSINESS_PLAN_REQUIRED");
    const businessId = url.searchParams.get("businessId");
    if (!await ownedBusiness(env.DB, businessId, user.uid)) return fail("Business not found.", 404, "BUSINESS_NOT_FOUND");
    if (path === "/api/exports/clients.csv") {
      const result = await env.DB.prepare(
        "SELECT name,company,email,phone,tax_number,address_line1,address_line2,city,region,postal_code,country_code,notes,created_at FROM clients WHERE business_id=? AND archived_at IS NULL ORDER BY name COLLATE NOCASE"
      ).bind(businessId).all();
      const rows = [["Name","Company","Email","Phone","Tax number","Address line 1","Address line 2","City","Region","Postal code","Country code","Notes","Created at"]];
      for (const client of result.results || []) rows.push([client.name,client.company,client.email,client.phone,client.tax_number,client.address_line1,client.address_line2,client.city,client.region,client.postal_code,client.country_code,client.notes,client.created_at]);
      return csvDownload("business-studio-clients.csv", rows);
    }
    const result = await env.DB.prepare(
      "SELECT d.document_number,d.document_type,d.status,d.issue_date,d.due_date,d.expiry_date,d.currency_code,d.currency_exponent,d.subtotal_minor,d.tax_minor,d.total_minor,d.amount_paid_minor,c.name AS client_name FROM documents d LEFT JOIN clients c ON c.id=d.client_id WHERE d.business_id=? ORDER BY d.issue_date DESC,d.created_at DESC"
    ).bind(businessId).all();
    const rows = [["Document number","Type","Status","Issue date","Due date","Expiry date","Client","Currency","Subtotal","Tax","Total","Amount paid"]];
    for (const doc of result.results || []) {
      const exponent = Number.isInteger(Number(doc.currency_exponent)) ? Number(doc.currency_exponent) : 2;
      const factor = Math.pow(10, exponent);
      rows.push([doc.document_number,doc.document_type,doc.status,doc.issue_date,doc.due_date,doc.expiry_date,doc.client_name,doc.currency_code,
        Number(doc.subtotal_minor || 0) / factor,Number(doc.tax_minor || 0) / factor,Number(doc.total_minor || 0) / factor,Number(doc.amount_paid_minor || 0) / factor]);
    }
    return csvDownload("business-studio-document-history.csv", rows);
  }

  return fail("API route not found.",404,"NOT_FOUND");
}

export default {
  async fetch(request, env) {
    const publicUrl = new URL(request.url);
    const firstPathSegment = publicUrl.pathname.split("/")[1];
    const locale = ["pt","es","fr","zh"].includes(firstPathSegment) ? firstPathSegment : "en";
    let url = new URL(publicUrl);
    if (locale !== "en") {
      const prefix = "/" + locale;
      url.pathname = publicUrl.pathname.slice(prefix.length) || "/";
      request = new Request(url.toString(), request);
    }
    if (url.pathname.startsWith("/api/")) {
      try {
        return await routeApi(request, env, url);
      } catch (error) {
        const message = error && typeof error.message === "string" ? error.message : "";
        if (message === "Request body must be valid JSON." || message === "Request body is too large.") {
          return fail(message,400,"INVALID_REQUEST_BODY");
        }
        return fail("The request could not be completed. Check the submitted information and try again.",500,"INTERNAL_ERROR");
      }
    }

    // Let the Assets binding resolve directory index.html files using the
    // configured HTML handling; do not rewrite to index.html (it can create
    // redirect loops with auto-trailing-slash handling).
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("X-Content-Type-Options","nosniff");
    headers.set("Referrer-Policy","strict-origin-when-cross-origin");
    headers.set("X-Frame-Options","DENY");
    if ((env.APP_ENV || "test") !== "production") headers.set("X-Robots-Tag","noindex, nofollow");
    const privatePage = url.pathname === "/workspace" || url.pathname.startsWith("/workspace/") ||
      url.pathname === "/login" || url.pathname.startsWith("/login/");
    if (privatePage) headers.set("X-Robots-Tag","noindex, nofollow");

    let body = response.body;
    const contentType = headers.get("content-type") || "";
    if (response.ok && contentType.includes("text/html")) {
      let html = await response.text();
      html = html.replaceAll('content="#f4f8ff"', 'content="#0b1015"');
      html = injectEcosystemNavigation(html, locale);

      const titleText = (html.match(/<title>([\s\S]*?)<\/title>/i) || [,"Business Studio"])[1].replace(/<[^>]+>/g,"").trim();
      const descriptionText = (html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i) || [,"Free business tools and calculators for small businesses."])[1];
      if (!/property=["']og:title["']/.test(html)) html = html.replace(/<\/head>/i, '<meta property="og:title" content="' + titleText.replace(/&/g,"&amp;").replace(/"/g,"&quot;") + '"></head>');
      if (!/property=["']og:description["']/.test(html)) html = html.replace(/<\/head>/i, '<meta property="og:description" content="' + descriptionText.replace(/&/g,"&amp;").replace(/"/g,"&quot;") + '"></head>');
      if (!/name=["']twitter:card["']/.test(html)) html = html.replace(/<\/head>/i, '<meta name="twitter:card" content="summary"></head>');
      if (!/name=["']twitter:title["']/.test(html)) html = html.replace(/<\/head>/i, '<meta name="twitter:title" content="' + titleText.replace(/&/g,"&amp;").replace(/"/g,"&quot;") + '"></head>');
      if (!/name=["']twitter:description["']/.test(html)) html = html.replace(/<\/head>/i, '<meta name="twitter:description" content="' + descriptionText.replace(/&/g,"&amp;").replace(/"/g,"&quot;") + '"></head>');

      if (url.pathname.startsWith("/tools/") && url.pathname !== "/tools/" && !html.includes('"@type":"WebApplication"')) {
        const name = titleText.replace(/\s*\|\s*Business Studio.*$/i,"");
        const data = {"@context":"https://schema.org","@type":"WebApplication","name":name,"applicationCategory":"BusinessApplication","operatingSystem":"Any","description":descriptionText,"url":publicUrl.origin+publicUrl.pathname,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}};
        html = html.replace(/<\/head>/i, '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g,"\\u003c") + '</script></head>');
      }

      if (url.pathname.startsWith("/legal/") && !html.includes('"@type":"WebPage"')) {
        const data = {"@context":"https://schema.org","@type":"WebPage","name":titleText,"description":descriptionText,"url":publicUrl.origin+publicUrl.pathname,"isPartOf":{"@type":"WebSite","name":"Business Studio","url":url.origin+"/tools/"}};
        html = html.replace(/<\/head>/i, '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g,"\\u003c") + '</script></head>');
      }

      if (html.includes('class="faq-item"') && !html.includes('"@type":"FAQPage"')) {
        const items = [];
        const faqPattern = /<div class="faq-item">\s*<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>\s*<\/div>/gi;
        let match;
        while ((match = faqPattern.exec(html)) !== null) {
          const clean = value => value.replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
          items.push({"@type":"Question","name":clean(match[1]),"acceptedAnswer":{"@type":"Answer","text":clean(match[2])}});
        }
        if (items.length) {
          const data = {"@context":"https://schema.org","@type":"FAQPage","mainEntity":items};
          html = html.replace(/<\/head>/i, '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g,"\\u003c") + '</script></head>');
        }
      }

      const indexablePage = url.pathname === "/" || url.pathname.startsWith("/tools/") || url.pathname.startsWith("/pricing/") || url.pathname.startsWith("/legal/");
      if (indexablePage) {
        const canonicalUrl = publicUrl.origin + publicUrl.pathname;
        const canonicalTag = html.match(/<link\s+rel=["']canonical["']\s+href=["'][^"']*["'][^>]*>/i);
        if (canonicalTag) html = html.replace(canonicalTag[0], '<link rel="canonical" href="' + canonicalUrl + '">');
        else html = html.replace(/<\/head>/i, '<link rel="canonical" href="' + canonicalUrl + '"></head>');
        for (const tag of ["en","pt","es","fr","zh-CN"]) {
          const key = tag === "zh-CN" ? "zh" : tag;
          const href = getLocalePath(url.pathname, key, publicUrl.origin);
          html = html.replace(/<\/head>/i, '<link rel="alternate" hreflang="' + tag + '" href="' + href + '"></head>');
        }
        html = html.replace(/<\/head>/i, '<link rel="alternate" hreflang="x-default" href="' + publicUrl.origin + url.pathname + '"></head>');
      }
      html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*"[^>]*>/i,
        '<meta property="og:url" content="' + publicUrl.origin + publicUrl.pathname + '">');
      html = translateHtml(html, locale, publicUrl);
      if (!html.includes('id="bs-language-runtime"')) {
        html = html.replace(/<\/head>/i, '<script id="bs-language-runtime" src="/assets/i18n.js" defer></script></head>');
      }

      const analyticsPage = url.pathname === "/" || url.pathname.startsWith("/tools/") || url.pathname.startsWith("/legal/");
      if (env.APP_ENV === "production" && analyticsPage && !html.includes('id="bs-analytics-consent"')) {
        const firebaseConfigScript = html.includes('src="/assets/firebase-init.js"')
          ? ""
          : '<script id="bs-firebase-config" src="/assets/firebase-init.js" defer></script>';
        const analyticsIntegration =
          firebaseConfigScript +
          '<link rel="stylesheet" href="/assets/analytics-consent.css">' +
          '<script id="bs-analytics-consent" src="/assets/analytics-consent.js" defer></script>';
        html = html.replace(/<\/head>/i, analyticsIntegration + "</head>");
      }
      body = html;
      headers.delete("content-length");
      headers.delete("content-encoding");
      headers.delete("etag");
    }
    return new Response(body,{status:response.status,statusText:response.statusText,headers});
  }
};
