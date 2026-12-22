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
    '.nx-ecosystem-nav{position:relative;display:inline-block;flex:0 0 auto;margin-left:8px}' +
    '.nx-ecosystem-nav>summary{list-style:none;cursor:pointer;color:#b6c4bd;font-size:12px;font-weight:700;white-space:nowrap}' +
    '.nx-ecosystem-nav>summary::-webkit-details-marker{display:none}' +
    '.nx-ecosystem-nav[open]>summary,.nx-ecosystem-nav>summary:hover{color:var(--accent,#a6efc5)}' +
    '.nx-ecosystem-nav-panel{position:absolute;top:calc(100% + 10px);right:0;z-index:250;min-width:225px;padding:8px;border:1px solid var(--line,rgba(222,239,231,.12));border-radius:13px;background:#111b21;box-shadow:0 18px 42px rgba(0,0,0,.38);display:grid;gap:3px}' +
    '.nx-ecosystem-nav-panel a{display:block!important;padding:9px 10px;border-radius:8px;color:#dce9e1!important;font-size:12px!important;font-weight:650;white-space:nowrap}' +
    '.nx-ecosystem-nav-panel a:hover{background:rgba(255,255,255,.07);color:var(--accent,#a6efc5)!important}' +
    '.side-nav .nx-ecosystem-nav{margin:7px 4px 0;padding:11px 9px;border-top:1px solid var(--line)}' +
    '.side-nav .nx-ecosystem-nav>summary{font-size:11px;color:#a9b7b1}' +
    '.side-nav .nx-ecosystem-nav-panel{position:static;min-width:0;margin-top:10px;box-shadow:none;background:#0c1419}' +
    '@media(max-width:600px){.site-header .nx-ecosystem-nav{margin-left:0}.site-header .nx-ecosystem-nav-panel{right:0;min-width:205px}.side-nav .nx-ecosystem-nav-panel{position:static}}' +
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

async function routeApi(request, env, url) {
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (path === "/api/health") {
    if (method !== "GET") return fail("Method not allowed.", 405, "METHOD_NOT_ALLOWED");
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      const schema = await env.DB.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('users','businesses','clients','documents','document_items','document_tax_components','document_payments','document_templates')"
      ).all();
      const found = new Set((schema.results || []).map((row) => row.name));
      const schemaReady = ["users","businesses","clients","documents","document_items","document_tax_components","document_payments","document_templates"].every((name) => found.has(name));
      return json({
        status: schemaReady ? "ok" : "needs_migrations",
        database: "connected",
        schemaReady,
        environment: env.APP_ENV || "unknown",
        product: "Business Studio"
      }, schemaReady ? 200 : 503);
    } catch (error) {
      return fail("The D1 database binding could not be queried.", 503, "DATABASE_UNAVAILABLE");
    }
  }

  if (!path.startsWith("/api/")) return fail("API route not found.", 404, "NOT_FOUND");

  const auth = await verifyFirebaseUser(request, env);
  if (auth.response) return auth.response;
  const user = auth.user;
  await ensureUser(env.DB, user);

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

      const indexablePage = url.pathname === "/" || url.pathname.startsWith("/tools/") || url.pathname.startsWith("/legal/");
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
