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
  const current = (subscription && subscription.status === "APPROVAL_PENDING" && subscription.plan_key)
    ? subscription.plan_key : (plan || "starter");
  const labels = { starter: "Starter", pro: "Pro", business: "Business" };
  planName.textContent = (labels[current] || "Starter") + " plan";
  if (subscription && subscription.status === "ACTIVE") {
    const next = subscription.next_billing_time
      ? "Next billing date: " + new Date(subscription.next_billing_time).toLocaleDateString()
      : "Your PayPal subscription is active.";
    planDetail.textContent = next + " · Monthly billing in USD.";
    cancelButton.hidden = false;
  } else if (subscription && subscription.status === "APPROVAL_PENDING") {
    planDetail.textContent = "PayPal approval is pending. Complete the approval step to activate the paid plan.";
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
    planDetail.textContent = "Your free plan includes all 24 public tools and the Starter workspace limits.";
    cancelButton.hidden = true;
  }
}
async function refreshBilling() {
  if (!activeUser) {
    setBilling(null, "starter");
    return;
  }
  try {
    const data = await api("/api/billing");
    setBilling(data.subscription, data.plan);
    if (!data.modeReady) {
      showStatus("The test Worker is not in PayPal Sandbox mode. PAYPAL_MODE must be the plain-text Worker variable sandbox; it is not a PayPal dashboard credential.", true);
    } else if (!data.credentialsReady) {
      showStatus("PayPal Sandbox REST credentials are missing from the test Worker. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET as Worker secrets.", true);
    } else if (!data.planIdsReady) {
      showStatus("PayPal Sandbox REST credentials are present, but one or both plan IDs are missing. Add PAYPAL_PRO_PLAN_ID and PAYPAL_BUSINESS_PLAN_ID as Worker secrets.", true);
    } else if (!data.webhookReady) {
      showStatus("PayPal Sandbox checkout is configured. One final setup remains: create a Sandbox webhook for https://businesstest.nexaurenstory.com/api/paypal/webhook, then save its Webhook ID as PAYPAL_WEBHOOK_ID on the test Worker.", false);
    }
  } catch (error) {
    showStatus(error.message, true);
  }
}
async function confirmReturnedSubscription() {
  const params = new URLSearchParams(window.location.search);
  const subscriptionId = params.get("subscription_id") || params.get("subscriptionId");
  if (params.get("billing") === "cancel") {
    showStatus("The PayPal approval was cancelled. No subscription was activated.");
    history.replaceState({}, "", window.location.pathname);
    return;
  }
  if (params.get("billing") !== "return") return;
  if (!subscriptionId) {
    showStatus("PayPal returned to Business Studio without a subscription ID. Sign in again or contact support before retrying.", true);
    return;
  }
  if (!activeUser) {
    showStatus("PayPal returned successfully. Sign in to confirm the subscription on your Business Studio account.");
    return;
  }
  showStatus("Checking the subscription status with PayPal…");
  try {
    const result = await api("/api/billing/confirm", "POST", { subscriptionId });
    if (result.active) showStatus("Your " + result.plan.toUpperCase() + " plan is active. Welcome to Business Studio.");
    else showStatus("PayPal has received the approval. Current subscription status: " + result.status + ". Paid features activate after PayPal confirms ACTIVE.");
    history.replaceState({}, "", window.location.pathname);
    await refreshBilling();
  } catch (error) {
    showStatus(error.message, true);
  }
}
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
