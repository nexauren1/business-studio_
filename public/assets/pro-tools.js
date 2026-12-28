import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const config = window.BUSINESS_STUDIO_FIREBASE_CONFIG || null;
const gate = document.getElementById("pro-gate");
const loading = document.getElementById("pro-loading");
const calculator = document.getElementById("pro-calculator");
const gateStatus = document.getElementById("pro-access-status");
const activeStatus = document.getElementById("pro-tool-status");
const form = document.querySelector("form[data-tool]");
const saveButton = document.getElementById("save-scenario");
const exportButton = document.getElementById("export-scenarios");
const scenarioList = document.getElementById("scenario-list");
const scenarioLimit = document.getElementById("scenario-limit");
const slug = document.body.dataset.proTool || "advanced-business-tool";
let auth = null;
let activeUser = null;
let activePlan = "starter";
let maxScenarios = 0;
const proUi = {"en":{"Load assumptions":"Load assumptions","Scenario assumptions loaded. Review the values and save a new snapshot.":"Scenario assumptions loaded. Review the values and save a new snapshot.","This snapshot has no saved inputs.":"This snapshot has no saved inputs."},"pt":{"Load assumptions":"Carregar valores","Scenario assumptions loaded. Review the values and save a new snapshot.":"Pressupostos carregados. Reveja os valores e guarde um novo cenário.","This snapshot has no saved inputs.":"Este cenário não tem valores guardados."},"es":{"Load assumptions":"Cargar supuestos","Scenario assumptions loaded. Review the values and save a new snapshot.":"Supuestos cargados. Revisa los valores y guarda una nueva instantánea.","This snapshot has no saved inputs.":"Esta instantánea no contiene datos guardados."},"fr":{"Load assumptions":"Charger les hypothèses","Scenario assumptions loaded. Review the values and save a new snapshot.":"Hypothèses chargées. Vérifiez les valeurs et enregistrez un nouvel instantané.","This snapshot has no saved inputs.":"Cet instantané ne contient aucune donnée enregistrée."},"zh":{"Load assumptions":"加载假设","Scenario assumptions loaded. Review the values and save a new snapshot.":"假设已加载。请检查数值并保存新的方案快照。","This snapshot has no saved inputs.":"此快照没有已保存的输入数据。"}};
function proText(key){const locale=(document.documentElement.lang||"en").toLowerCase().slice(0,2);return proUi[locale]?.[key]||proUi.en[key]||key;}

function showStatus(message, isError = false) {
  const target = calculator && !calculator.hidden ? (activeStatus || gateStatus) : (gateStatus || activeStatus);
  if (!target) return;
  target.textContent = message;
  target.hidden = !message;
  target.classList.toggle("error", isError);
}
function storageKey() {
  return "business-studio-pro-scenarios:" + slug + ":" + (activeUser?.uid || "guest");
}
function getScenarios() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || "[]");
    return Array.isArray(saved) ? saved.filter(item => item && typeof item === "object") : [];
  } catch {
    return [];
  }
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function formValues() {
  const values = {};
  if (!form) return values;
  for (const element of Array.from(form.elements)) {
    if (!element.name || element.type === "submit" || element.type === "button" || element.name === "scenarioName") continue;
    if (element.type === "checkbox") values[element.name] = element.checked ? "true" : "false";
    else values[element.name] = element.value;
  }
  return values;
}
function currentResult() {
  return {
    title: document.getElementById("result-label")?.textContent || "Result",
    value: document.getElementById("result-main")?.textContent || "—",
    detail: document.getElementById("result-detail")?.textContent || ""
  };
}
function renderScenarios() {
  const saved = getScenarios();
  if (scenarioLimit) {
    scenarioLimit.textContent = maxScenarios === Infinity
      ? saved.length + " saved · Business plan"
      : saved.length + " of " + maxScenarios + " saved scenarios";
  }
  if (!scenarioList) return;
  if (!saved.length) {
    scenarioList.innerHTML = '<div class="pro-empty-state">No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.</div>';
    return;
  }
  scenarioList.innerHTML = saved.slice().reverse().map(item =>
    '<article class="pro-scenario-card">' +
      '<div class="pro-scenario-copy"><strong>' + escapeHtml(item.name || "Scenario") + '</strong>' +
      '<small>' + escapeHtml(new Date(item.createdAt).toLocaleString()) + '</small></div>' +
      '<div class="pro-scenario-result"><strong>' + escapeHtml(item.result?.value || "—") + '</strong>' +
      '<small>' + escapeHtml(item.result?.title || "Result") + '</small></div>' +
      '<p>' + escapeHtml(item.result?.detail || "") + '</p>' +
      '<div class="pro-scenario-actions"><button type="button" class="pro-load-scenario" data-load-scenario="' + escapeHtml(item.id) + '">' + escapeHtml(proText("Load assumptions")) + '</button><button type="button" class="pro-remove-scenario" data-remove-scenario="' + escapeHtml(item.id) + '">Remove</button></div>' +
    '</article>'
  ).join("");
}
function csvCell(value) {
  let text = String(value ?? "");
  if (/^\s*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""').replace(/[\r\n]+/g, " ") + '"';
}
function exportScenarios() {
  const saved = getScenarios();
  if (!saved.length) {
    showStatus("Save at least one scenario before exporting.", true);
    return;
  }
  const rows = [["Scenario", "Saved at", "Result", "Value", "Details"]];
  for (const item of saved) rows.push([item.name, item.createdAt, item.result?.title, item.result?.value, item.result?.detail]);
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = slug + "-scenarios.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus("Scenario comparison exported as CSV.");
}
function saveScenario() {
  if (!activeUser || !form) return;
  const saved = getScenarios();
  if (saved.length >= maxScenarios) {
    showStatus(maxScenarios === 10
      ? "The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more."
      : "This planner has reached its local storage limit.", true);
    return;
  }
  const result = currentResult();
  if (!result.value || result.value === "—") {
    showStatus("Enter valid figures and calculate a result before saving.", true);
    return;
  }
  const nameInput = form.elements.scenarioName;
  const name = String(nameInput?.value || "").trim().slice(0, 80) ||
    "Scenario " + (saved.length + 1);
  saved.push({
    id: crypto.randomUUID(),
    name,
    createdAt: new Date().toISOString(),
    inputs: formValues(),
    result
  });
  try {
    localStorage.setItem(storageKey(), JSON.stringify(saved));
    renderScenarios();
    showStatus("Scenario saved in this browser. It is not uploaded to your account or cloud storage.");
  } catch {
    showStatus("This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one.", true);
  }
}
function unlock(plan) {
  activePlan = plan;
  maxScenarios = plan === "business" ? Infinity : 10;
  if (loading) loading.hidden = true;
  if (gate) gate.hidden = true;
  if (calculator) calculator.hidden = false;
  renderScenarios();
}
function lock(message, isError = false) {
  if (loading) loading.hidden = true;
  if (calculator) calculator.hidden = true;
  if (gate) gate.hidden = false;
  showStatus(message, isError);
}
if (!config?.projectId) {
  lock("Account services could not be initialised. Reload the page or sign in again.", true);
} else {
  try {
    auth = getAuth(initializeApp(config));
    onAuthStateChanged(auth, async user => {
      activeUser = user || null;
      if (!user) {
        lock("Sign in with the account that holds your Pro or Business subscription to open this advanced planner.");
        return;
      }
      if (loading) loading.hidden = false;
      if (gate) gate.hidden = true;
      if (calculator) calculator.hidden = true;
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/billing", {
          headers: { authorization: "Bearer " + token, accept: "application/json" },
          cache: "no-store"
        });
        const billing = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(billing.error || "Your plan could not be verified.");
        if (!["pro", "business"].includes(billing.plan)) {
          lock("This planner is included with Pro and Business. Your current plan is Starter.");
          return;
        }
        unlock(billing.plan);
      } catch (error) {
        lock(error.message || "Your plan could not be verified. Please refresh and try again.", true);
      }
    });
  } catch (error) {
    lock("Account verification is unavailable. Please refresh the page.", true);
  }
}
saveButton?.addEventListener("click", saveScenario);
exportButton?.addEventListener("click", exportScenarios);
scenarioList?.addEventListener("click", event => {
  const loadButton = event.target.closest("[data-load-scenario]");
  if (loadButton) {
    const selected = getScenarios().find(item => item.id === loadButton.dataset.loadScenario);
    if (!selected?.inputs || !form) { showStatus(proText("This snapshot has no saved inputs."), true); return; }
    const allowed = new Set(["starting","newCustomers","churnRate","averageRevenue","grossMargin","months","price","unitCost","volume","overhead","fee","fixed","variable","low","base","high","opening","inflows","growth"]);
    for (const [name,value] of Object.entries(selected.inputs)) {
      if (!allowed.has(name)) continue;
      const field = form.elements.namedItem(name);
      if (field && "value" in field) field.value = String(value);
    }
    form.dispatchEvent(new Event("input",{bubbles:true}));
    form.dispatchEvent(new Event("change",{bubbles:true}));
    showStatus(proText("Scenario assumptions loaded. Review the values and save a new snapshot."));
    return;
  }
  const button = event.target.closest("[data-remove-scenario]");
  if (!button) return;
  const id = button.dataset.removeScenario;
  const next = getScenarios().filter(item => item.id !== id);
  try {
    localStorage.setItem(storageKey(), JSON.stringify(next));
    renderScenarios();
    showStatus("Scenario removed.");
  } catch {
    showStatus("The scenario could not be removed from browser storage. Reload the page and try again.", true);
  }
});
