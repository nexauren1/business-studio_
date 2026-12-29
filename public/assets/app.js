import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = window.BUSINESS_STUDIO_FIREBASE_CONFIG || null;
let firebaseAuth = null;
try {
  if (firebaseConfig && firebaseConfig.projectId) {
    firebaseAuth = getAuth(initializeApp(firebaseConfig));
    firebaseAuth.languageCode = navigator.language || "en";
  }
} catch (error) {
  console.error("Firebase initialization failed.", error);
}

const root = document.getElementById("page-root");
const modal = document.getElementById("modal");
const modalContent = document.getElementById("modal-content");
const modalTitle = document.getElementById("modal-title");
const connectionPill = document.getElementById("connection-pill");
const connectionText = document.getElementById("connection-text");
const toast = document.getElementById("toast");

const pageNames = { overview: "Overview", create: "Create document", documents: "My documents", clients: "Clients", profile: "Business profile" };
const state = { page: "overview", profile: readProfile(), draft: null, authUser: null, businessId: null, authReady: false, plan: "starter", planSubscription: null };
function loginUrl() {
  const firstPathSegment = window.location.pathname.split("/")[1];
  return ["pt","es","fr","zh"].includes(firstPathSegment) ? "/" + firstPathSegment + "/login/" : "/login/";
}
const exponentByCurrency = { JPY: 0, KRW: 0, BHD: 3, KWD: 3, OMR: 3, TND: 3 };


function authInstance() {
  return firebaseAuth;
}

function authErrorMessage(error) {
  const code = error && error.code ? error.code : "";
  const messages = {
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/user-not-found": "No account was found with this email.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/email-already-in-use": "An account with this email already exists. Sign in instead.",
    "auth/weak-password": "Choose a stronger password with at least 6 characters.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase Authentication yet.",
    "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication.",
    "auth/popup-closed-by-user": "The Google sign-in window was closed before completion.",
    "auth/popup-blocked": "The browser blocked the Google sign-in window. Allow pop-ups and try again.",
    "auth/network-request-failed": "Network error. Check your internet connection and try again.",
    "auth/too-many-requests": "Too many attempts. Try again later."
  };
  return messages[code] || (error && error.message) || "Authentication failed. Try again.";
}
async function apiRequest(path, options) {
  const auth = authInstance();
  const user = auth && auth.currentUser;
  if (!user) throw new Error("Sign in to save data to your account.");
  const token = await user.getIdToken();
  const response = await fetch(path, Object.assign({}, options || {}, {
    headers: Object.assign({ "content-type": "application/json", authorization: "Bearer " + token }, options && options.headers || {})
  }));
  const data = await response.json().catch(function(){ return {}; });
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}
function updateAccountUi(user) {
  const name = document.getElementById("account-name");
  const status = document.getElementById("account-status");
  const avatar = document.getElementById("account-avatar");
  const action = document.getElementById("auth-action");
  if (!name || !status || !avatar || !action) return;
  name.textContent = user ? (user.displayName || user.email || "Your account") : "Guest workspace";
  status.textContent = user ? "Signed in · Cloud account" : "Not signed in";
  avatar.textContent = user ? (user.displayName || user.email || "B").slice(0,1).toUpperCase() : "G";
  action.setAttribute("aria-label", user ? "Sign out of Business Studio" : "Sign in to Business Studio");
  const topAuth = document.getElementById("top-auth");
  if (topAuth) {
    topAuth.hidden = Boolean(user);
    topAuth.style.display = user ? "none" : "";
  }
}
function updatePlanCard(billing) {
  state.plan = billing?.plan || "starter";
  state.planSubscription = billing?.subscription || null;
  const kicker = document.getElementById("workspace-plan-kicker");
  const name = document.getElementById("workspace-plan-name");
  const detail = document.getElementById("workspace-plan-detail");
  const link = document.getElementById("workspace-plan-link");
  if (!kicker || !name || !detail || !link) return;

  const labels = { starter: "Starter", pro: "Pro", business: "Business" };
  const subscription = state.planSubscription;
  const active = Boolean(subscription && subscription.status === "ACTIVE" && state.plan !== "starter");
  name.textContent = active ? labels[state.plan] + " plan" : "Starter · Free";
  if (active) {
    kicker.textContent = "PAID SUBSCRIPTION · ACTIVE";
    detail.textContent = subscription.next_billing_time
      ? "Next billing date: " + new Date(subscription.next_billing_time).toLocaleDateString() + " · Monthly billing via PayPal."
      : "Your paid features are enabled. Monthly billing via PayPal.";
    link.textContent = "Manage subscription →";
  } else if (subscription && ["APPROVAL_PENDING", "APPROVED"].includes(subscription.status)) {
    kicker.textContent = "PAYPAL APPROVAL";
    name.textContent = labels[subscription.plan_key] + " · Pending";
    detail.textContent = "PayPal has not confirmed activation yet. Refresh the plan status on Plans & Billing.";
    link.textContent = "Check plan status →";
  } else if (subscription && subscription.status === "PAYMENT_FAILED") {
    kicker.textContent = "PAYMENT NEEDS ATTENTION";
    name.textContent = "Starter · Free";
    detail.textContent = "The latest PayPal subscription payment failed. Review Plans & Billing.";
    link.textContent = "Review billing →";
  } else if (subscription && ["CANCELLED", "EXPIRED", "SUSPENDED"].includes(subscription.status)) {
    kicker.textContent = "CURRENT PLAN";
    name.textContent = "Starter · Free";
    detail.textContent = "The previous paid subscription is " + subscription.status.toLowerCase() + ".";
    link.textContent = "View billing history →";
  } else {
    kicker.textContent = "CURRENT PLAN";
    detail.textContent = "Free workspace with Starter limits. Upgrade whenever your business needs more.";
    link.textContent = "Compare plans →";
  }
}
function showAuthDialog() {
  openModal("Sign in to Business Studio",
    '<div class="auth-panel"><p>Sign in to save your business profile, clients and documents securely.</p>' +
    '<button class="button button-secondary auth-wide" type="button" data-auth="google">Continue with Google</button>' +
    '<div class="auth-divider">OR USE EMAIL</div>' +
    '<form id="auth-form" class="form-grid">' +
    '<div class="field full"><label for="auth-email">Email address</label><input id="auth-email" type="email" autocomplete="email" required placeholder="you@example.com"></div>' +
    '<div class="field full"><label for="auth-password">Password</label><input id="auth-password" type="password" autocomplete="current-password" minlength="6" required placeholder="At least 6 characters"></div>' +
    '<div class="field full auth-buttons"><button class="button button-primary" type="submit">Sign in</button><button class="button button-secondary" type="button" data-auth="signup">Create account</button></div>' +
    '<div class="field full"><button class="text-link" type="button" data-auth="reset">Forgot your password?</button></div>' +
    '</form><p class="muted-copy">Your documents are stored in your private Business Studio account. Do not share your password.</p></div>');
}
async function ensureCloudBusiness(user) {
  const result = await apiRequest("/api/me");
  let business = (result.businesses || [])[0];
  if (!business) {
    const created = await apiRequest("/api/businesses", { method:"POST", body:JSON.stringify({
      name: state.profile.name || user.displayName || "My Business",
      email: state.profile.email || user.email || "",
      phone: state.profile.phone || "",
      website: state.profile.website || "",
      addressLine1: state.profile.address || "",
      city: state.profile.city || "",
      countryCode: state.profile.countryCode || "",
      defaultCurrencyCode: state.profile.currency || "USD",
      defaultCurrencyExponent: exponentByCurrency[state.profile.currency || "USD"] === undefined ? 2 : exponentByCurrency[state.profile.currency || "USD"]
    })});
    business = { id: created.id, name: created.name };
  }
  state.businessId = business.id;
  if (!state.profile.name && business.name) state.profile.name = business.name;
  if (business.email) state.profile.email = business.email;
  if (business.phone) state.profile.phone = business.phone;
  if (business.website) state.profile.website = business.website;
  if (business.address_line1) state.profile.address = business.address_line1;
  if (business.city) state.profile.city = business.city;
  if (business.country_code) state.profile.countryCode = business.country_code;
  if (business.default_currency_code) state.profile.currency = business.default_currency_code;
  localStorage.setItem("bs_profile", JSON.stringify(state.profile));
}
async function saveDocumentToCloud(data) {
  if (!state.authUser || !state.businessId) return;
  let clientId = null;
  if (data.client) {
    const existing = await apiRequest("/api/clients?businessId=" + encodeURIComponent(state.businessId));
    const match = (existing.clients || []).find(function(client) {
      return client.name.toLowerCase() === data.client.toLowerCase() &&
        (!data.email || String(client.email || "").toLowerCase() === data.email.toLowerCase());
    });
    if (match) clientId = match.id;
    else {
      const client = await apiRequest("/api/clients", { method:"POST", body:JSON.stringify({
        businessId:state.businessId,name:data.client,email:data.email || null
      })});
      clientId = client.id;
    }
  }
  const exponent = exponentByCurrency[data.currency] === undefined ? 2 : exponentByCurrency[data.currency];
  const payload = {
    businessId:state.businessId, documentType:data.type, documentNumber:data.number,
    issueDate:data.date, dueDate:data.type === "invoice" ? data.dueDate : null,
    expiryDate:data.type === "quote" ? data.dueDate : null, currencyCode:data.currency,
    currencyExponent:exponent, taxRateBps:Math.round(data.taxRate*100), taxLabel:"Tax",
    clientId, notes:data.notes, items:data.items.map(function(item){
      return {description:item.description,quantity:item.quantity,unitPrice:item.unitPrice};
    }),
    paymentMethod:""
  };
  const saved = await apiRequest("/api/documents", {method:"POST",body:JSON.stringify(payload)});
  data.cloudDocumentId = saved.id;
  return saved;
}

function readProfile() {
  try { return JSON.parse(localStorage.getItem("bs_profile") || "{}"); }
  catch (error) { return {}; }
}
function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function money(value, currency) {
  const code = currency || "USD";
  const decimals = exponentByCurrency[code] === undefined ? 2 : exponentByCurrency[code];
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: code, minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Number(value) || 0);
  } catch (error) { return code + " " + (Number(value) || 0).toFixed(decimals); }
}
function localDate() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(function () { toast.classList.remove("show"); }, 2600);
}
async function checkApi() {
  try {
    const response = await fetch("/api/health", { headers: { accept: "application/json" } });
    const data = await response.json();
    if (data.status === "needs_migrations") {
      connectionPill.className = "connection-pill pending";
      connectionText.textContent = "D1 connected · migration pending";
      return;
    }
    if (!response.ok || data.status !== "ok") throw new Error("Health check failed");
    connectionPill.className = "connection-pill online";
    connectionText.textContent = data.environment === "test" ? "Test database connected" : "Database connected";
  } catch (error) {
    connectionPill.className = "connection-pill offline";
    connectionText.textContent = "Connection unavailable";
  }
}
function setPage(page) {
  state.page = pageNames[page] ? page : "overview";
  document.getElementById("page-title").textContent = pageNames[state.page];
  document.querySelectorAll(".nav-link").forEach(function (b) { b.classList.toggle("active", b.dataset.page === state.page); });
  document.getElementById("sidebar").classList.remove("open");
  renderPage();
}
function renderPage() {
  if (state.page === "overview") {
    renderOverview();
    loadOverviewSnapshot();
  } else if (state.page === "create") renderCreate();
  else if (state.page === "documents") renderDocuments();
  else if (state.page === "clients") renderClients();
  else if (state.page === "profile") renderProfile();
}
async function loadOverviewSnapshot() {
  if (!state.authUser || !state.businessId) return;
  const docsTarget = document.getElementById("overview-doc-count");
  const clientsTarget = document.getElementById("overview-client-count");
  const recentTarget = document.getElementById("overview-recent-list");
  try {
    const results = await Promise.all([
      apiRequest("/api/documents?businessId=" + encodeURIComponent(state.businessId)),
      apiRequest("/api/clients?businessId=" + encodeURIComponent(state.businessId))
    ]);
    const docs = results[0].documents || [];
    const clients = results[1].clients || [];
    if (docsTarget) docsTarget.textContent = docs.length === 100 ? "100+" : String(docs.length);
    if (clientsTarget) clientsTarget.textContent = String(clients.length);
    if (!recentTarget) return;
    if (!docs.length) {
      recentTarget.innerHTML = '<div class="empty-state"><div class="empty-illustration">▤</div><strong>No saved documents yet</strong><p>Create your first quote, invoice or receipt. Saved documents will appear here.</p><button class="button button-secondary" data-action="create">Create your first document</button></div>';
      return;
    }
    recentTarget.innerHTML = docs.slice(0, 4).map(function(doc) {
      const exponent = Number.isInteger(Number(doc.currency_exponent)) ? Number(doc.currency_exponent) : 2;
      const factor = Math.pow(10, exponent);
      const amount = money(Number(doc.total_minor || 0) / factor, doc.currency_code);
      const type = String(doc.document_type || "document").toUpperCase();
      const status = String(doc.status || "draft").toLowerCase().replace(/[^a-z0-9-]/g, "");
      const date = doc.issue_date ? new Date(doc.issue_date + "T00:00:00").toLocaleDateString() : "";
      return '<div class="overview-document-row"><div class="overview-document-copy"><strong>' + esc(doc.document_number || type) + '</strong><small>' + esc(type) + ' · ' + esc(doc.client_name || "No customer") + (date ? " · " + esc(date) : "") + '</small></div><div class="overview-document-total"><strong>' + esc(amount) + '</strong><span class="document-status status-' + status + '">' + esc(doc.status || "draft") + '</span></div></div>';
    }).join("");
  } catch (error) {
    if (recentTarget) recentTarget.innerHTML = '<div class="empty-state"><strong>Could not load the business overview</strong><p>' + esc(error.message) + '</p></div>';
  }
}
function card(type, icon, title, description, compact) {
  return '<button class="' + (compact ? "quick-card" : "type-card") + '" data-doc-type="' + type + '">' +
    '<span class="quick-icon">' + icon + '</span><strong>' + title + '</strong><' + (compact ? "small" : "p") + '>' + description + '</' + (compact ? "small" : "p") + '></button>';
}
function tip(n, title, description) {
  return '<div class="tip-row"><span class="tip-number">' + n + '</span><div><strong>' + title + '</strong><p>' + description + '</p></div></div>';
}
function renderOverview() {
  const business = state.profile.name ? esc(state.profile.name) : "your business";
  const recentCopy = state.authUser
    ? "Your saved documents are stored in your Business Studio account and can be opened from My Documents."
    : "Guest documents can be prepared and exported. Sign in when you are ready to sync your business data.";
  const paidPlanBanner = state.plan !== "starter"
    ? '<section class="account-plan-banner"><div><span class="eyebrow">YOUR SUBSCRIPTION</span><strong>' + state.plan.toUpperCase() + ' PLAN · ACTIVE</strong><p>Paid workspace features are enabled for this account.</p></div><a href="/pricing/">Manage subscription →</a></section>'
    : "";
  root.innerHTML = paidPlanBanner +
    '<div class="hero-panel"><div class="hero-content"><div class="eyebrow">A CLEARER WAY TO WORK</div><h1>Your business,<br><span>organized.</span></h1>' +
    '<p>Create professional quotes, invoices and receipts in one focused workspace. Start with a document and keep the details simple.</p>' +
    '<div class="hero-actions"><button class="button button-primary" data-action="create">＋ Create a document</button><button class="button button-secondary" data-page="profile">Set up business profile</button>' + (state.authUser ? "" : '<a class="button button-quiet" href="/login/">Sign in / Create account</a>') + '</div></div>' +
    '<div class="hero-note">A workspace for ' + business + '</div></div>' +
    '<div class="stats-grid"><div class="stat-card"><div class="stat-label">Documents created</div><div class="stat-value" id="overview-doc-count">—</div><div class="stat-foot">Saved in your workspace</div></div>' +
    '<div class="stat-card"><div class="stat-label">Saved clients</div><div class="stat-value" id="overview-client-count">—</div><div class="stat-foot">Private customer records</div></div>' +
    '<div class="stat-card"><div class="stat-label">Business profile</div><div class="stat-value">' + (state.profile.name ? "Ready" : "Not set") + '</div><div class="stat-foot">Stored in this browser for now</div></div></div>' +
    '<div class="section-head"><h2>Start with a document</h2><button class="text-link" data-page="create">View all document types →</button></div>' +
    '<div class="quick-grid">' + card("quote", "Q", "Quote", "Outline a price before work begins.", true) +
    card("invoice", "↗", "Invoice", "Request payment with clear details.", true) +
    card("receipt", "✓", "Receipt", "Confirm that a payment was received.", true) + '</div>' +
    '<div class="section-head"><h2>Business tools</h2><a class="text-link" href="/tools/">Explore all tools →</a></div>' +
    '<div class="quick-grid">' +
    '<a class="quick-card" href="/tools/profit-margin-calculator/"><span class="quick-icon">%</span><strong>Profit margin</strong><small>Check profit and markup from your costs.</small></a>' +
    '<a class="quick-card" href="/tools/break-even-calculator/"><span class="quick-icon">⌁</span><strong>Break-even point</strong><small>Estimate the sales you need to cover costs.</small></a>' +
    '<a class="quick-card" href="/tools/vat-calculator/"><span class="quick-icon">▤</span><strong>VAT calculator</strong><small>Add or remove a tax rate you choose.</small></a>' +
    '<a class="quick-card" href="/tools/commission-calculator/"><span class="quick-icon">％</span><strong>Commission</strong><small>Estimate sales commission and payout.</small></a>' +
    '<a class="quick-card" href="/tools/net-profit-calculator/"><span class="quick-icon">＋</span><strong>Net profit</strong><small>Subtract costs from revenue.</small></a>' +
    '<a class="quick-card" href="/tools/cash-runway-calculator/"><span class="quick-icon">◷</span><strong>Cash runway</strong><small>Estimate how long cash may last.</small></a>' +
    '</div>' +
    '<div class="section-head"><h2>Your workspace</h2></div><div class="lower-grid">'
    '<div class="content-card"><div class="section-head"><h2>Recent documents</h2><button class="text-link" data-page="documents">View all</button></div>' +
    '<div class="overview-recent-list" id="overview-recent-list"><div class="empty-state"><div class="empty-illustration">▤</div><strong>Loading saved documents…</strong><p>Your latest quotes, invoices and receipts will appear here.</p></div></div></div>' +
    '<div class="content-card"><div class="section-head"><h2>Getting started</h2></div><div class="tip-list">' +
    tip("1", "Add your business details", "Your name and contact details appear on documents.") +
    tip("2", "Choose a document", "Start with a quote, invoice or receipt.") +
    tip("3", "Export when ready", "Use the print dialog to save a PDF.") +
    '</div><div class="notice">' + (state.authUser ? "Your account is connected. Save each document from its preview to store it in D1." : "Guest documents stay in this browser until exported. Sign in to save business records to your private account.") + '</div></div></div>';
}
function renderCreate() {
  root.innerHTML = '<div class="page-heading"><div><div class="eyebrow">DOCUMENT WORKSPACE</div><h1>Create a document</h1><p>Choose the document that matches the next step in your business.</p></div></div>' +
    '<div class="document-type-grid">' +
    card("quote", "Q", "Quote", "Set out the work, price and terms before a customer agrees.", false) +
    card("invoice", "↗", "Invoice", "Request payment for products or services delivered.", false) +
    card("receipt", "✓", "Receipt", "Give your customer a clear record of a payment received.", false) +
    '</div><div class="notice">' + (state.authUser ? "Your account is connected. Save each document to D1 from its preview." : "You can create and export a document without signing in. Sign in to save it to your account.") + '</div>';
}
async function renderDocuments() {
  const exportAction = state.plan === "business"
    ? '<button class="button button-secondary" data-export="documents">Export CSV</button>'
    : '<a class="button button-secondary" href="/pricing/">Unlock CSV exports</a>';
  root.innerHTML = '<div class="page-heading"><div><div class="eyebrow">YOUR RECORDS</div><h1>My documents</h1><p>Quotes, invoices and receipts in one place.</p></div><div class="page-actions">' + exportAction + '<button class="button button-primary" data-action="create">＋ New document</button></div></div><div class="content-card"><div class="empty-state"><strong>Loading your documents…</strong></div></div>';
  if (!state.authUser || !state.businessId) { window.location.replace(loginUrl()); return; }
  try {
    const result = await apiRequest("/api/documents?businessId=" + encodeURIComponent(state.businessId));
    const docs = result.documents || [];
    if (!docs.length) {
      root.querySelector(".content-card").innerHTML = '<div class="empty-state"><div class="empty-illustration">▤</div><strong>No saved documents yet</strong><p>Your saved quotes, invoices and receipts will appear here.</p><button class="button button-secondary" data-action="create">Create your first document</button></div>';
      return;
    }
    root.querySelector(".content-card").innerHTML = '<div class="document-list">' + docs.map(function(doc) {
      return '<div class="document-list-row"><div><strong>' + esc(doc.document_number) + '</strong><small>' + esc(doc.document_type) + ' · ' + esc(doc.client_name || "No customer") + ' · ' + esc(doc.issue_date) + '</small></div><div class="document-list-total"><strong>' + money(Number(doc.total_minor)/Math.pow(10,Number.isInteger(Number(doc.currency_exponent))?Number(doc.currency_exponent):2),doc.currency_code) + '</strong><small>' + esc(doc.status) + '</small></div></div>';
    }).join("") + '</div>';
  } catch(error) {
    root.querySelector(".content-card").innerHTML = '<div class="empty-state"><strong>Could not load documents</strong><p>' + esc(error.message) + '</p></div>';
  }
}
async function renderClients() {
  const exportAction = state.plan === "business"
    ? '<button class="button button-secondary" data-export="clients">Export CSV</button>'
    : '<a class="button button-secondary" href="/pricing/">Unlock CSV exports</a>';
  root.innerHTML = '<div class="page-heading"><div><div class="eyebrow">CUSTOMER DETAILS</div><h1>Clients</h1><p>Customer records saved with your business documents.</p></div><div class="page-actions">' + exportAction + '</div></div><div class="content-card"><div class="empty-state"><strong>Loading your clients…</strong></div></div>';
  if (!state.authUser || !state.businessId) { window.location.replace(loginUrl()); return; }
  try {
    const result = await apiRequest("/api/clients?businessId=" + encodeURIComponent(state.businessId));
    const clients = result.clients || [];
    const rows = clients.length ? clients.map(function(client) {
      return '<div class="document-list-row"><div><strong>' + esc(client.name) + '</strong><small>' + esc(client.company || client.email || "Customer") + '</small></div><div class="document-list-total"><small>' + esc(client.phone || "") + '</small><button class="text-link" type="button" data-archive-client="' + esc(client.id) + '">Archive</button></div></div>';
    }).join("") : '<div class="empty-state"><strong>No clients saved yet</strong><p>Add your first customer here, or a customer will be added when you save a document.</p></div>';
    root.querySelector(".content-card").innerHTML =
      '<form id="client-form" class="form-card form-grid client-form">' +
      '<div class="form-section-title">Add a client</div>' +
      inputField("Customer or company name", "client-new-name", "", "Customer name", "text", false) +
      inputField("Company", "client-new-company", "", "Company (optional)", "text", false) +
      inputField("Email", "client-new-email", "", "customer@example.com", "email", false) +
      inputField("Phone", "client-new-phone", "", "+1 ...", "tel", false) +
      '<div class="field full"><button class="button button-primary" type="submit">Save client to account</button></div></form>' +
      '<div class="section-head"><h2>Your clients (' + clients.length + ')</h2></div><div class="document-list">' + rows + '</div>';
  } catch(error) {
    root.querySelector(".content-card").innerHTML = '<div class="empty-state"><strong>Could not load clients</strong><p>' + esc(error.message) + '</p></div>';
  }
}
function inputField(label, id, value, placeholder, type, full) {
  const cls = full ? "field full" : "field";
  if (type === "currency") {
    const values = ["USD","EUR","GBP","MZN","ZAR","KES","NGN","GHS","INR","CNY","JPY","AUD","CAD","BRL","CHF","AED"];
    return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><select id="' + id + '">' +
      values.map(function (c) { return '<option value="' + c + '"' + (value === c ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select></div>';
  }
  if (type === "textarea") return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" placeholder="' + esc(placeholder) + '">' + esc(value) + '</textarea></div>';
  return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + type + '" value="' + esc(value) + '" placeholder="' + esc(placeholder) + '"></div>';
}
function renderProfile() {
  const p = state.profile;
  root.innerHTML = '<div class="page-heading"><div><div class="eyebrow">YOUR IDENTITY</div><h1>Business profile</h1><p>Set the details that should appear on the documents you create.</p></div></div>' +
    '<div class="content-card form-card"><div class="profile-preview"><div class="profile-logo">' + esc((p.name || "B").slice(0, 1).toUpperCase()) + '</div><div><strong>' + esc(p.name || "Your business name") + '</strong><div class="muted-copy">Profile preview · ' + (state.authUser && state.businessId ? "Connected to your account" : "Saved in this browser") + '</div></div></div>' +
    '<form id="profile-form" class="form-grid">' +
    inputField("Business name", "profile-name", p.name || "", "e.g. Northstar Studio", "text", false) +
    inputField("Email address", "profile-email", p.email || "", "name@example.com", "email", false) +
    inputField("Phone", "profile-phone", p.phone || "", "+258 ...", "tel", false) +
    inputField("Website", "profile-website", p.website || "", "https://", "url", false) +
    inputField("Address", "profile-address", p.address || "", "Street and number", "text", true) +
    inputField("City / region", "profile-city", p.city || "", "City", "text", false) +
    inputField("Country code", "profile-country", p.countryCode || "", "2-letter code, e.g. MZ", "text", false) +
    inputField("Default currency", "profile-currency", p.currency || "USD", "", "currency", false) +
    '<div class="field full"><button class="button button-primary" type="submit">Save profile on this device</button></div></form>' +
    '<div class="notice">This profile is currently saved only in this browser. It is not yet synced to your D1 account data.</div></div>';
}
function openModal(title, html) {
  modalTitle.textContent = title;
  modalContent.innerHTML = html;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  state.draft = null;
}
function chooseDocument() {
  openModal("Create a document", '<div class="document-type-grid">' +
    card("quote", "Q", "Quote", "A price proposal for work or products.", false) +
    card("invoice", "↗", "Invoice", "A payment request for your customer.", false) +
    card("receipt", "✓", "Receipt", "A confirmation of payment received.", false) + '</div>');
}
function lineRow() {
  return '<div class="line-row"><input class="line-input item-description" type="text" aria-label="Item description" placeholder="Product or service" required>' +
    '<input class="line-input item-quantity" type="number" aria-label="Quantity" value="1" min="0.01" step="0.01" required>' +
    '<input class="line-input item-price" type="number" aria-label="Unit price" value="0" min="0" step="0.01" required>' +
    '<button type="button" class="remove-line" aria-label="Remove item" title="Remove item">×</button></div>';
}
function totalsHtml(subtotal, tax, total, currency) {
  return '<div class="total-row"><span>Subtotal</span><strong>' + money(subtotal, currency) + '</strong></div>' +
    '<div class="total-row"><span>Tax</span><strong>' + money(tax, currency) + '</strong></div>' +
    '<div class="total-row grand"><span>Total</span><strong>' + money(total, currency) + '</strong></div>';
}
function openDocument(type) {
  const prefix = { quote: "QUO", invoice: "INV", receipt: "REC" }[type];
  const currency = state.profile.currency || "USD";
  state.draft = { type: type };
  openModal("New " + type, '<form id="document-form"><div class="form-grid">' +
    '<div class="form-section-title">Document details</div>' +
    inputField("Document number", "doc-number", prefix + "-" + String(Date.now()).slice(-6), "e.g. " + prefix + "-0001", "text", false) +
    inputField("Currency", "doc-currency", currency, "", "currency", false) +
    inputField("Issue date", "doc-date", localDate(), "", "date", false) +
    inputField(type === "quote" ? "Valid until" : (type === "invoice" ? "Due date" : "Payment date"), "doc-due", localDate(), "", "date", false) +
    '<div class="form-section-title">Customer</div>' +
    inputField("Customer name", "client-name", "", "Customer or company name", "text", false) +
    inputField("Customer email", "client-email", "", "customer@example.com", "email", false) +
    '<div class="form-section-title">Items</div><div class="field full">' +
    '<div class="line-head"><span>Description</span><span>Qty</span><span>Unit price</span><span></span></div>' +
    '<div class="line-items" id="line-items">' + lineRow() + '</div><button type="button" class="add-line" id="add-line">＋ Add another item</button></div>' +
    inputField("Tax rate (%)", "doc-tax", "0", "0", "number", false) +
    inputField("Notes", "doc-notes", "", "Optional details for your customer", "textarea", false) +
    '</div><div class="totals-box" id="totals-box">' + totalsHtml(0, 0, 0, currency) + '</div>' +
    '<div class="modal-actions"><button type="button" class="button button-quiet" data-action="close-modal">Cancel</button><button type="submit" class="button button-primary">Preview document →</button></div></form>');
  attachDocumentForm();
}
function attachDocumentForm() {
  const form = document.getElementById("document-form");
  form.addEventListener("input", function (event) {
    if (event.target.matches(".item-quantity,.item-price,#doc-tax,#doc-currency")) calculateTotals();
  });
  form.addEventListener("click", function (event) {
    if (event.target.id === "add-line") {
      document.getElementById("line-items").insertAdjacentHTML("beforeend", lineRow());
      calculateTotals();
    }
    if (event.target.classList.contains("remove-line")) {
      const rows = document.querySelectorAll("#line-items .line-row");
      if (rows.length === 1) notify("Keep at least one item in the document.");
      else { event.target.closest(".line-row").remove(); calculateTotals(); }
    }
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = collectDocument();
    if (data) { state.draft = data; showPreview(data); }
  });
}
function getAmounts() {
  const currency = document.getElementById("doc-currency").value;
  const exponent = exponentByCurrency[currency] === undefined ? 2 : exponentByCurrency[currency];
  const factor = Math.pow(10, exponent);
  const rate = Math.min(100, Math.max(0, Number(document.getElementById("doc-tax").value) || 0));
  let subtotal = 0;
  document.querySelectorAll("#line-items .line-row").forEach(function (row) {
    const quantity = Math.max(0, Number(row.querySelector(".item-quantity").value) || 0);
    const price = Math.max(0, Number(row.querySelector(".item-price").value) || 0);
    subtotal += Math.round(quantity * price * factor) / factor;
  });
  subtotal = Math.round(subtotal * factor) / factor;
  const tax = Math.round(subtotal * factor * rate / 100) / factor;
  return { currency: currency, subtotal: subtotal, tax: tax, total: subtotal + tax, rate: rate };
}
function calculateTotals() {
  const a = getAmounts();
  document.getElementById("totals-box").innerHTML = totalsHtml(a.subtotal, a.tax, a.total, a.currency);
}
function collectDocument() {
  const amounts = getAmounts();
  const items = [];
  document.querySelectorAll("#line-items .line-row").forEach(function (row) {
    const description = row.querySelector(".item-description").value.trim();
    const quantity = Number(row.querySelector(".item-quantity").value);
    const unitPrice = Number(row.querySelector(".item-price").value);
    if (description && Number.isFinite(quantity) && quantity > 0 && Number.isFinite(unitPrice) && unitPrice >= 0) {
      const decimals = exponentByCurrency[amounts.currency] === undefined ? 2 : exponentByCurrency[amounts.currency];
      const factor = Math.pow(10, decimals);
      items.push({ description: description, quantity: quantity, unitPrice: unitPrice, lineTotal: Math.round(quantity * unitPrice * factor) / factor });
    }
  });
  if (!items.length) { notify("Add at least one valid item before continuing."); return null; }
  return {
    type: state.draft.type,
    number: document.getElementById("doc-number").value.trim(),
    currency: amounts.currency,
    date: document.getElementById("doc-date").value,
    dueDate: document.getElementById("doc-due").value,
    client: document.getElementById("client-name").value.trim(),
    email: document.getElementById("client-email").value.trim(),
    business: state.profile.name || "Your business",
    businessEmail: state.profile.email || "",
    businessPhone: state.profile.phone || "",
    businessAddress: [state.profile.address, state.profile.city, state.profile.countryCode].filter(Boolean).join(", "),
    notes: document.getElementById("doc-notes").value.trim(),
    items: items,
    subtotal: amounts.subtotal,
    taxRate: amounts.rate,
    tax: amounts.tax,
    total: amounts.total
  };
}
function showPreview(data) {
  const title = data.type.charAt(0).toUpperCase() + data.type.slice(1);
  const dateLabel = data.type === "quote" ? "Valid until" : (data.type === "invoice" ? "Due date" : "Payment date");
  const rows = data.items.map(function (item) {
    return '<tr><td>' + esc(item.description) + '</td><td>' + esc(item.quantity) + '</td><td>' + money(item.unitPrice, data.currency) + '</td><td>' + money(item.lineTotal, data.currency) + '</td></tr>';
  }).join("");
  modalTitle.textContent = title + " preview";
  modalContent.innerHTML = '<div class="preview-sheet"><div class="preview-top"><div><div class="preview-brand">' + esc(data.business) + '</div>' +
    '<div style="font-size:10px;color:#718078;line-height:1.7;margin-top:6px">' + esc(data.businessEmail) + '<br>' + esc(data.businessPhone) + '<br>' + esc(data.businessAddress) + '</div></div>' +
    '<div class="preview-meta"><strong>' + esc(data.number) + '</strong><br>Issued ' + esc(data.date) + '<br>' + dateLabel + ': ' + esc(data.dueDate || "—") + '</div></div>' +
    '<div class="preview-doc-title">' + title + '</div><div class="preview-parties"><div><small>BILLED TO</small><strong>' + esc(data.client || "Customer") + '</strong><p>' + esc(data.email) + '</p></div>' +
    '<div><small>FROM</small><strong>' + esc(data.business) + '</strong><p>' + esc(data.businessEmail) + '</p></div></div>' +
    '<table class="preview-table"><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<div class="preview-totals"><div><span>Subtotal</span><strong>' + money(data.subtotal, data.currency) + '</strong></div>' +
    '<div><span>Tax (' + data.taxRate + '%)</span><strong>' + money(data.tax, data.currency) + '</strong></div>' +
    '<div class="preview-grand"><span>Total</span><strong>' + money(data.total, data.currency) + '</strong></div></div>' +
    (data.notes ? '<div class="preview-notes"><strong>Notes</strong><br>' + esc(data.notes) + '</div>' : '') + '</div>' +
    '<div class="modal-actions">' +
    (data.cloudDocumentId ? '<span class="muted-copy">Saved to your Business Studio account</span>' : '<button class="button button-secondary" data-action="save-document">Save to account</button>') +
    '<button class="button button-quiet" data-action="edit-document">← Back to edit</button><button class="button button-primary" data-action="print-document">Print / Save PDF</button></div>';
}
async function saveCurrentDocument(button) {
  if (!state.draft || state.draft.cloudDocumentId) return;
  if (!state.authUser) { window.location.assign(loginUrl()); return; }
  button.disabled = true;
  button.textContent = "Saving…";
  try {
    await saveDocumentToCloud(state.draft);
    notify("Document saved to your Business Studio account.");
    showPreview(state.draft);
  } catch (error) {
    notify("Could not save document: " + error.message);
    button.disabled = false;
    button.textContent = "Save to account";
  }
}
function editDraft() {
  const old = state.draft;
  if (!old || !old.items) return chooseDocument();
  openDocument(old.type);
  document.getElementById("doc-number").value = old.number;
  document.getElementById("doc-currency").value = old.currency;
  document.getElementById("doc-date").value = old.date;
  document.getElementById("doc-due").value = old.dueDate;
  document.getElementById("client-name").value = old.client;
  document.getElementById("client-email").value = old.email;
  document.getElementById("doc-tax").value = old.taxRate;
  document.getElementById("doc-notes").value = old.notes;
  document.getElementById("line-items").innerHTML = old.items.map(lineRow).join("");
  const rows = document.querySelectorAll("#line-items .line-row");
  old.items.forEach(function (item, i) {
    rows[i].querySelector(".item-description").value = item.description;
    rows[i].querySelector(".item-quantity").value = item.quantity;
    rows[i].querySelector(".item-price").value = item.unitPrice;
  });
  state.draft = old;
  calculateTotals();
}
async function downloadBusinessCsv(kind, button) {
  if (!state.authUser || !state.businessId) {
    notify("Sign in to export your business records.");
    return;
  }
  if (kind !== "clients" && kind !== "documents") return;
  if (state.plan !== "business") {
    notify("CSV exports are available on the Business plan.");
    window.location.assign("/pricing/");
    return;
  }
  const original = button ? button.textContent : "Export CSV";
  if (button) { button.disabled = true; button.textContent = "Preparing…"; }
  try {
    const token = await state.authUser.getIdToken();
    const response = await fetch("/api/exports/" + kind + ".csv?businessId=" + encodeURIComponent(state.businessId), {
      headers: { authorization: "Bearer " + token, accept: "text/csv" },
      cache: "no-store"
    });
    if (!response.ok) {
      const data = await response.json().catch(function(){ return {}; });
      throw new Error(data.error || "The CSV export could not be completed.");
    }
    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") || "";
    const filenameMatch = disposition.match(/filename="([^"]+)"/i);
    const filename = filenameMatch ? filenameMatch[1] : "business-studio-" + kind + ".csv";
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(function(){ URL.revokeObjectURL(objectUrl); }, 1000);
    notify("CSV export ready.");
  } catch (error) {
    notify(error.message);
  } finally {
    if (button) { button.disabled = false; button.textContent = original; }
  }
}

document.addEventListener("click", function (event) {
  const exportButton = event.target.closest("[data-export]");
  if (exportButton) { downloadBusinessCsv(exportButton.dataset.export, exportButton); return; }
  const nav = event.target.closest("[data-page]");
  if (nav) { event.preventDefault(); setPage(nav.dataset.page); return; }
  const doc = event.target.closest("[data-doc-type]");
  if (doc) { openDocument(doc.dataset.docType); return; }
  const action = event.target.closest("[data-action]");
  if (action) {
    const name = action.dataset.action;
    if (name === "create") chooseDocument();
    if (name === "close-modal") closeModal();
    if (name === "edit-document") editDraft();
    if (name === "print-document") window.print();
    if (name === "save-document") saveCurrentDocument(action);
  }
});

document.getElementById("top-create").addEventListener("click", chooseDocument);
document.getElementById("modal-close").addEventListener("click", closeModal);
modal.addEventListener("click", function (event) { if (event.target === modal) closeModal(); });
document.getElementById("mobile-menu").addEventListener("click", function () { document.getElementById("sidebar").classList.toggle("open"); });
document.addEventListener("submit", async function (event) {
  if (event.target.id === "auth-form") {
    event.preventDefault();
    const auth = authInstance();
    if (!auth) { notify("Firebase could not be initialized. Check the Firebase configuration."); return; }
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      closeModal();
    } catch (error) {
      notify(authErrorMessage(error));
    }
    return;
  }

  if (event.target.id === "client-form") {
    event.preventDefault();
    if (!state.businessId) { notify("Sign in and create a business profile first."); return; }
    const name = document.getElementById("client-new-name").value.trim();
    if (!name) { notify("Enter a customer name."); return; }
    try {
      await apiRequest("/api/clients", { method:"POST", body:JSON.stringify({
        businessId:state.businessId,
        name:name,
        company:document.getElementById("client-new-company").value.trim(),
        email:document.getElementById("client-new-email").value.trim(),
        phone:document.getElementById("client-new-phone").value.trim()
      })});
      notify("Client saved to your account.");
      await renderClients();
    } catch (error) {
      notify("Could not save client: " + error.message);
    }
    return;
  }

  if (event.target.id !== "profile-form") return;
  event.preventDefault();
  state.profile = {
    name: document.getElementById("profile-name").value.trim(),
    email: document.getElementById("profile-email").value.trim(),
    phone: document.getElementById("profile-phone").value.trim(),
    website: document.getElementById("profile-website").value.trim(),
    address: document.getElementById("profile-address").value.trim(),
    city: document.getElementById("profile-city").value.trim(),
    countryCode: document.getElementById("profile-country").value.trim().toUpperCase(),
    currency: document.getElementById("profile-currency").value
  };
  localStorage.setItem("bs_profile", JSON.stringify(state.profile));
  if (state.authUser) {
    try {
      if (!state.businessId) await ensureCloudBusiness(state.authUser);
      await apiRequest("/api/businesses/" + state.businessId, {method:"PATCH",body:JSON.stringify({
        name:state.profile.name,email:state.profile.email,phone:state.profile.phone,
        website:state.profile.website,addressLine1:state.profile.address,city:state.profile.city,
        countryCode:state.profile.countryCode || null,
        defaultCurrencyCode:state.profile.currency,
        defaultCurrencyExponent:exponentByCurrency[state.profile.currency] === undefined ? 2 : exponentByCurrency[state.profile.currency]
      })});
      notify("Business profile saved to your account.");
    } catch (error) { notify("Could not sync profile: " + error.message); }
  } else notify("Business profile saved on this device. Sign in to sync it.");
  renderProfile();
});
document.addEventListener("keydown", function (event) { if (event.key === "Escape" && modal.classList.contains("open")) closeModal(); });


document.getElementById("auth-action").addEventListener("click", async function(){
  const auth = authInstance();
  if (!auth) { notify("Firebase could not be initialized."); return; }
  if (auth.currentUser) {
    try {
      await signOut(auth);
      state.businessId = null;
      state.profile = {};
      localStorage.removeItem("bs_profile");
      window.location.replace(loginUrl());
    } catch (error) {
      notify(authErrorMessage(error));
    }
  } else {
    showAuthDialog();
  }
});

document.addEventListener("click", async function(event){
  const authOpen = event.target.closest("[data-auth-open]");
  if (authOpen) { window.location.assign(loginUrl()); return; }

  const archive = event.target.closest("[data-archive-client]");
  if (archive) {
    const clientId = archive.dataset.archiveClient;
    if (!clientId) return;
    archive.disabled = true;
    try {
      await apiRequest("/api/clients/" + clientId, {method:"DELETE"});
      notify("Client archived.");
      await renderClients();
    } catch (error) {
      notify("Could not archive client: " + error.message);
      archive.disabled = false;
    }
    return;
  }

  const control = event.target.closest("[data-auth]");
  if (!control) return;
  const auth = authInstance();
  if (!auth) { notify("Firebase could not be initialized."); return; }

  try {
    if (control.dataset.auth === "google") {
      await signInWithPopup(auth, new GoogleAuthProvider());
      closeModal();
    }
    if (control.dataset.auth === "signup") {
      const email = document.getElementById("auth-email").value.trim();
      const password = document.getElementById("auth-password").value;
      if (!email || password.length < 6) {
        notify("Enter an email and a password with at least 6 characters.");
        return;
      }
      await createUserWithEmailAndPassword(auth, email, password);
      closeModal();
    }
    if (control.dataset.auth === "reset") {
      const email = document.getElementById("auth-email").value.trim();
      if (!email) { notify("Enter your email address first."); return; }
      await sendPasswordResetEmail(auth, email);
      notify("Password reset email sent. Check your inbox.");
    }
  } catch (error) {
    notify(authErrorMessage(error));
  }
});

if (authInstance()) {
  onAuthStateChanged(authInstance(), async function(user) {
    state.authUser = user || null;
    state.authReady = true;
    if (!user) { window.location.replace(loginUrl()); return; }
    updateAccountUi(user);
    try { await ensureCloudBusiness(user); }
    catch (error) { notify("Account is signed in, but cloud sync needs attention: " + error.message); }
    try {
      const billing = await apiRequest("/api/billing");
      updatePlanCard(billing);
    } catch (error) {
      updatePlanCard({ plan: "starter", subscription: null });
      console.warn("Business Studio plan status could not be loaded.", error);
    }
    const shell = document.querySelector(".app-shell");
    if (shell) shell.style.visibility = "visible";
    root.style.visibility = "visible";
    renderPage();
    checkApi();
    const requestedDocument = new URLSearchParams(window.location.search).get("create");
    if (["quote","invoice","receipt"].includes(requestedDocument)) openDocument(requestedDocument);
  });
} else {
  window.location.replace(loginUrl());
}
