import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const config = window.BUSINESS_STUDIO_FIREBASE_CONFIG || null;
const statusBox = document.getElementById("pricing-status");
const billingPanel = document.getElementById("billing-panel");
const planName = document.getElementById("current-plan-name");
const planDetail = document.getElementById("current-plan-detail");
const cancelButton = document.getElementById("cancel-subscription");
let auth = null;
let activeUser = null;

function showStatus(message, isError = false) {
  if (!statusBox) return;
  statusBox.textContent = message;
  statusBox.hidden = false;
  statusBox.classList.toggle("error", isError);
}
function hideStatus() {
  if (!statusBox) return;
  statusBox.hidden = true;
  statusBox.textContent = "";
  statusBox.classList.remove("error");
}
function localizedLoginUrl() {
  const next = window.location.pathname + window.location.search;
  return "/login/?next=" + encodeURIComponent(next.startsWith("/") && !next.startsWith("//") ? next : "/pricing/");
}
async function api(path, method = "GET", body = null) {
  if (!activeUser) throw new Error("Sign in to manage your Business Studio plan.");
  const token = await activeUser.getIdToken();
  const response = await fetch(path, {
    method,
    headers: {
      authorization: "Bearer " + token,
      ...(body === null ? {} : { "content-type": "application/json" })
    },
    body: body === null ? undefined : JSON.stringify(body),
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The billing request could not be completed.");
  return data;
}
function setBilling(subscription, plan) {
  if (!billingPanel) return;
  billingPanel.hidden = false;
  const current = (subscription && ["APPROVAL_PENDING", "APPROVED"].includes(subscription.status) && subscription.plan_key)
    ? subscription.plan_key : (plan || "starter");
  const labels = { starter: "Starter", pro: "Pro", business: "Business" };
  planName.textContent = (labels[current] || "Starter") + " plan";
  if (subscription && subscription.status === "ACTIVE") {
    const next = subscription.next_billing_time
      ? "Next billing date: " + new Date(subscription.next_billing_time).toLocaleDateString()
      : "Your PayPal subscription is active.";
    planDetail.textContent = next + " · Monthly billing in USD.";
    cancelButton.hidden = false;
  } else if (subscription && ["APPROVAL_PENDING", "APPROVED"].includes(subscription.status)) {
    planDetail.textContent = subscription.status === "APPROVED"
      ? "PayPal has received your approval. Business Studio is checking activation; paid features appear after the status becomes ACTIVE."
      : "PayPal approval is pending. Complete the approval step to activate the paid plan.";
    cancelButton.hidden = true;
  } else if (subscription && subscription.status === "SUSPENDED") {
    planDetail.textContent = "Your PayPal subscription is suspended. Check your PayPal account for the reason.";
    cancelButton.hidden = false;
  } else if (subscription && subscription.status === "PAYMENT_FAILED") {
    planDetail.textContent = "The latest subscription payment failed. Check your PayPal account before trying again.";
    cancelButton.hidden = true;
  } else if (subscription && subscription.status === "CANCELLED") {
    planDetail.textContent = "The previous paid subscription is cancelled. You are on Starter.";
    cancelButton.hidden = true;
  } else if (!activeUser) {
    planDetail.textContent = "Sign in to see the plan linked to your account.";
    cancelButton.hidden = true;
  } else {
    planDetail.textContent = "Your free plan includes all 33 public tools and the Starter workspace limits.";
    cancelButton.hidden = true;
  }
}
async function refreshBilling() {
  if (!activeUser) {
    setBilling(null, "starter");
    return null;
  }
  try {
    const data = await api("/api/billing");
    setBilling(data.subscription, data.plan);
    if (!data.modeReady) {
      showStatus("PayPal billing mode is not configured for this environment. Checkout is unavailable until the Worker configuration is corrected.", true);
    } else if (!data.credentialsReady || !data.planIdsReady || !data.webhookReady) {
      showStatus("PayPal checkout is not fully configured yet. Please contact Business Studio support before starting another checkout.", true);
    }
    return data;
  } catch (error) {
    showStatus(error.message, true);
    return null;
  }
}
async function confirmReturnedSubscription() {
  const params = new URLSearchParams(window.location.search);
  const billingState = params.get("billing");
  const subscriptionId = params.get("subscription_id") || params.get("subscriptionId");
  if (billingState === "cancel") {
    showStatus("The PayPal approval was cancelled. No paid plan was activated.");
    history.replaceState({}, "", window.location.pathname);
    return;
  }
  if (billingState !== "return") return;
  if (!activeUser) {
    showStatus("Your PayPal return is ready to be checked. Sign in to the same Business Studio account used before checkout; the approval will then be matched to your account.");
    return;
  }

  showStatus("Confirming your PayPal subscription with the Business Studio account…");
  try {
    const result = await api("/api/billing/confirm", "POST", { subscriptionId: subscriptionId || null });
    if (result.active) {
      showStatus("Your " + result.plan.toUpperCase() + " plan is active. Your paid features are now available.");
      history.replaceState({}, "", window.location.pathname);
      await refreshBilling();
      return;
    }

    let latest = null;
    for (let attempt = 0; attempt < 7; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 2500));
      latest = await refreshBilling();
      if (latest?.subscription?.status === "ACTIVE" && latest.plan === result.plan) break;
    }
    if (latest?.subscription?.status === "ACTIVE" && latest.plan === result.plan) {
      showStatus("Payment approved. Your " + result.plan.toUpperCase() + " plan is now active.");
      history.replaceState({}, "", window.location.pathname);
    } else {
      const status = latest?.subscription?.status || result.status || "PENDING";
      showStatus("PayPal returned your subscription and Business Studio has linked it to your account. Current status: " + status + ". Keep this page and use Refresh plan status shortly; do not start a second checkout.", status === "PAYMENT_FAILED");
    }
  } catch (error) {
    showStatus(error.message + " Your pending approval has not been deleted. Refresh this page or open Plans & Billing to retry the check.", true);
  }
}
const refreshButton = document.getElementById("refresh-billing");
refreshButton?.addEventListener("click", async () => {
  if (!activeUser) return;
  refreshButton.disabled = true;
  refreshButton.textContent = "Checking…";
  try {
    const data = await refreshBilling();
    if (data?.subscription?.status === "ACTIVE") showStatus("Your " + String(data.plan).toUpperCase() + " plan is active.");
    else if (data?.subscription) showStatus("Latest PayPal status: " + data.subscription.status + ". Your account record is up to date.");
  } finally {
    refreshButton.disabled = false;
    refreshButton.textContent = "Refresh plan status";
  }
});
document.querySelectorAll("[data-plan]").forEach(button => {
  button.addEventListener("click", async event => {
    event.preventDefault();
    const plan = button.getAttribute("data-plan");
    if (!activeUser) {
      window.location.assign(localizedLoginUrl());
      return;
    }
    const original = button.textContent;
    button.setAttribute("aria-busy", "true");
    button.style.pointerEvents = "none";
    button.textContent = "Connecting to PayPal…";
    hideStatus();
    try {
      const result = await api("/api/billing/subscribe", "POST", { plan });
      window.location.assign(result.approvalUrl);
    } catch (error) {
      showStatus(error.message, true);
      button.removeAttribute("aria-busy");
      button.style.pointerEvents = "";
      button.textContent = original;
    }
  });
});
cancelButton?.addEventListener("click", async () => {
  if (!activeUser) return;
  if (!window.confirm("Cancel your Business Studio subscription through PayPal?")) return;
  cancelButton.disabled = true;
  cancelButton.textContent = "Cancelling…";
  try {
    await api("/api/billing/cancel", "POST", {});
    showStatus("Your subscription cancellation was submitted to PayPal.");
    await refreshBilling();
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    cancelButton.disabled = false;
    cancelButton.textContent = "Cancel subscription";
  }
});

try {
  if (!config?.projectId) throw new Error("Firebase project configuration is missing.");
  auth = getAuth(initializeApp(config));
  onAuthStateChanged(auth, async user => {
    activeUser = user || null;
    if (user) {
      await confirmReturnedSubscription();
      await refreshBilling();
    } else {
      setBilling(null, "starter");
      await confirmReturnedSubscription();
    }
  });
} catch (error) {
  setBilling(null, "starter");
  if (new URLSearchParams(window.location.search).has("billing")) showStatus("Account verification is unavailable. Sign in to your Business Studio account and refresh this page.", true);
  console.error("Business Studio billing UI could not initialise.", error);
}
