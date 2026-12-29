import { Buffer } from "node:buffer";

const mode = (process.env.PAYPAL_MODE || "sandbox").toLowerCase();
if (mode !== "sandbox") {
  throw new Error("This setup script only creates Sandbox products and plans. Set PAYPAL_MODE=sandbox.");
}
const clientId = process.env.PAYPAL_CLIENT_ID;
const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  throw new Error("Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in your local environment first.");
}

const base = "https://api-m.sandbox.paypal.com";
const auth = Buffer.from(clientId + ":" + clientSecret).toString("base64");

async function request(path, method, body, token) {
  const response = await fetch(base + path, {
    method,
    headers: {
      authorization: token ? "Bearer " + token : "Basic " + auth,
      "content-type": token ? "application/json" : "application/x-www-form-urlencoded",
      accept: "application/json"
    },
    body: token ? (body ? JSON.stringify(body) : undefined) : "grant_type=client_credentials"
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const issue = payload.message || payload.name || response.statusText;
    throw new Error("PayPal " + method + " " + path + " failed (" + response.status + "): " + issue);
  }
  return payload;
}

const tokenResult = await request("/v1/oauth2/token", "POST", null, null);
const token = tokenResult.access_token;
if (!token) throw new Error("PayPal did not return an access token.");

const product = process.env.PAYPAL_PRODUCT_ID ? { id: process.env.PAYPAL_PRODUCT_ID } : await request("/v1/catalogs/products", "POST", {
  name: "Business Studio",
  description: "Cloud document workspace and business productivity tools",
  type: "SERVICE",
  category: "SOFTWARE"
}, token);

async function createPlan(name, description, price, existingPlanId) {
  if (existingPlanId) return existingPlanId;
  const plan = await request("/v1/billing/plans", "POST", {
    product_id: product.id,
    name,
    description,
    billing_cycles: [{
      frequency: { interval_unit: "MONTH", interval_count: 1 },
      tenure_type: "REGULAR",
      sequence: 1,
      total_cycles: 0,
      pricing_scheme: {
        fixed_price: { value: price, currency_code: "USD" }
      }
    }],
    payment_preferences: {
      auto_bill_outstanding: true,
      setup_fee_failure_action: "CONTINUE",
      payment_failure_threshold: 3
    }
  }, token);
  if (!plan.id) throw new Error("PayPal did not return a plan ID for " + name + ".");
  return plan.id;
}

const pro = await createPlan("Business Studio Pro", "Monthly Pro subscription for Business Studio", "4.99", process.env.PAYPAL_PRO_PLAN_ID);
const business = await createPlan("Business Studio Business", "Monthly Business subscription for Business Studio", "9.99", process.env.PAYPAL_BUSINESS_PLAN_ID);

console.log("\nSandbox setup completed. Save these values securely:\n");
console.log("PAYPAL_PRODUCT_ID=" + product.id);
console.log("PAYPAL_PRO_PLAN_ID=" + pro);
console.log("PAYPAL_BUSINESS_PLAN_ID=" + business);
console.log("\nThe subscription API, approval flow and webhook verification are not implemented yet.");
console.log("Do not register a PayPal webhook until the server-side webhook endpoint is added and tested.");
console.log("Do not use these Sandbox IDs or credentials in production.");
