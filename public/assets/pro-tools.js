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
const proUi = {"en":{"Load assumptions":"Load assumptions","Scenario assumptions loaded. Review the values and save a new snapshot.":"Scenario assumptions loaded. Review the values and save a new snapshot.","This snapshot has no saved inputs.":"This snapshot has no saved inputs.","No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.":"No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.","Scenario":"Scenario","Result":"Result","Remove":"Remove","Save at least one scenario before exporting.":"Save at least one scenario before exporting.","Scenario comparison exported as CSV.":"Scenario comparison exported as CSV.","The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more.":"The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more.","This planner has reached its local storage limit.":"This planner has reached its local storage limit.","Enter valid figures and calculate a result before saving.":"Enter valid figures and calculate a result before saving.","Scenario saved in this browser. It is not uploaded to your account or cloud storage.":"Scenario saved in this browser. It is not uploaded to your account or cloud storage.","This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one.":"This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one.","Sign in with the account that holds your Pro or Business subscription to open this advanced planner.":"Sign in with the account that holds your Pro or Business subscription to open this advanced planner.","Account services could not be initialised. Reload the page or sign in again.":"Account services could not be initialised. Reload the page or sign in again.","Your plan could not be verified.":"Your plan could not be verified.","This planner is included with Pro and Business. Your current plan is Starter.":"This planner is included with Pro and Business. Your current plan is Starter.","Your plan could not be verified. Please refresh and try again.":"Your plan could not be verified. Please refresh and try again.","Account verification is unavailable. Please refresh the page.":"Account verification is unavailable. Please refresh the page.","Scenario removed.":"Scenario removed.","The scenario could not be removed from browser storage. Reload the page and try again.":"The scenario could not be removed from browser storage. Reload the page and try again.","Saved at":"Saved at","Value":"Value","Details":"Details"},"pt":{"Load assumptions":"Carregar valores","Scenario assumptions loaded. Review the values and save a new snapshot.":"Pressupostos carregados. Reveja os valores e guarde um novo cenário.","This snapshot has no saved inputs.":"Este cenário não tem valores guardados.","No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.":"Ainda não existem cenários guardados. Introduza os pressupostos, calcule um resultado e guarde um cenário para o comparar mais tarde.","Scenario":"Cenário","Result":"Resultado","Remove":"Remover","Save at least one scenario before exporting.":"Guarde pelo menos um cenário antes de exportar.","Scenario comparison exported as CSV.":"Comparação de cenários exportada em CSV.","The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more.":"O plano Pro permite guardar 10 cenários por planeador neste navegador. Remova um ou atualize para Business para guardar mais.","This planner has reached its local storage limit.":"Este planeador atingiu o limite de armazenamento local.","Enter valid figures and calculate a result before saving.":"Introduza valores válidos e calcule um resultado antes de guardar.","Scenario saved in this browser. It is not uploaded to your account or cloud storage.":"Cenário guardado neste navegador. Não é enviado para a sua conta nem para a nuvem.","This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one.":"Este navegador não tem espaço suficiente para outro cenário. Exporte os cenários guardados ou remova um mais antigo.","Sign in with the account that holds your Pro or Business subscription to open this advanced planner.":"Inicie sessão com a conta que possui a subscrição Pro ou Business para abrir este planeador avançado.","Account services could not be initialised. Reload the page or sign in again.":"Não foi possível iniciar os serviços da conta. Atualize a página ou inicie sessão novamente.","Your plan could not be verified.":"Não foi possível verificar o seu plano.","This planner is included with Pro and Business. Your current plan is Starter.":"Este planeador está incluído nos planos Pro e Business. O seu plano atual é Starter.","Your plan could not be verified. Please refresh and try again.":"Não foi possível verificar o seu plano. Atualize a página e tente novamente.","Account verification is unavailable. Please refresh the page.":"A verificação da conta está indisponível. Atualize a página.","Scenario removed.":"Cenário removido.","The scenario could not be removed from browser storage. Reload the page and try again.":"Não foi possível remover o cenário do armazenamento do navegador. Atualize a página e tente novamente.","Saved at":"Guardado em","Value":"Valor","Details":"Detalhes"},"es":{"Load assumptions":"Cargar supuestos","Scenario assumptions loaded. Review the values and save a new snapshot.":"Supuestos cargados. Revisa los valores y guarda una nueva instantánea.","This snapshot has no saved inputs.":"Esta instantánea no contiene datos guardados.","No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.":"Todavía no hay escenarios guardados. Introduce tus supuestos, calcula un resultado y guarda una instantánea para compararla más tarde.","Scenario":"Escenario","Result":"Resultado","Remove":"Eliminar","Save at least one scenario before exporting.":"Guarda al menos un escenario antes de exportar.","Scenario comparison exported as CSV.":"Comparación de escenarios exportada como CSV.","The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more.":"El plan Pro permite guardar 10 escenarios por planificador en este navegador. Elimina uno o cambia a Business para guardar más.","This planner has reached its local storage limit.":"Este planificador ha alcanzado el límite de almacenamiento local.","Enter valid figures and calculate a result before saving.":"Introduce cifras válidas y calcula un resultado antes de guardar.","Scenario saved in this browser. It is not uploaded to your account or cloud storage.":"El escenario se guarda en este navegador. No se carga en tu cuenta ni en la nube.","This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one.":"Este navegador no tiene espacio suficiente para otro escenario. Exporta tus escenarios o elimina uno anterior.","Sign in with the account that holds your Pro or Business subscription to open this advanced planner.":"Inicia sesión con la cuenta que tiene tu suscripción Pro o Business para abrir este planificador avanzado.","Account services could not be initialised. Reload the page or sign in again.":"No se pudieron iniciar los servicios de la cuenta. Recarga la página o vuelve a iniciar sesión.","Your plan could not be verified.":"No se pudo verificar tu plan.","This planner is included with Pro and Business. Your current plan is Starter.":"Este planificador está incluido en Pro y Business. Tu plan actual es Starter.","Your plan could not be verified. Please refresh and try again.":"No se pudo verificar tu plan. Actualiza la página e inténtalo de nuevo.","Account verification is unavailable. Please refresh the page.":"La verificación de la cuenta no está disponible. Actualiza la página.","Scenario removed.":"Escenario eliminado.","The scenario could not be removed from browser storage. Reload the page and try again.":"No se pudo eliminar el escenario del almacenamiento del navegador. Recarga la página e inténtalo de nuevo.","Saved at":"Guardado el","Value":"Valor","Details":"Detalles"},"fr":{"Load assumptions":"Charger les hypothèses","Scenario assumptions loaded. Review the values and save a new snapshot.":"Hypothèses chargées. Vérifiez les valeurs et enregistrez un nouvel instantané.","This snapshot has no saved inputs.":"Cet instantané ne contient aucune donnée enregistrée.","No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.":"Aucun scénario enregistré. Saisissez vos hypothèses, calculez un résultat et enregistrez un instantané pour le comparer ultérieurement.","Scenario":"Scénario","Result":"Résultat","Remove":"Supprimer","Save at least one scenario before exporting.":"Enregistrez au moins un scénario avant l’exportation.","Scenario comparison exported as CSV.":"Comparaison des scénarios exportée au format CSV.","The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more.":"L’offre Pro permet d’enregistrer 10 scénarios par planificateur dans ce navigateur. Supprimez-en un ou passez à Business pour en enregistrer davantage.","This planner has reached its local storage limit.":"Ce planificateur a atteint la limite de stockage local.","Enter valid figures and calculate a result before saving.":"Saisissez des valeurs valides et calculez un résultat avant l’enregistrement.","Scenario saved in this browser. It is not uploaded to your account or cloud storage.":"Le scénario est enregistré dans ce navigateur. Il n’est pas envoyé à votre compte ni au cloud.","This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one.":"Ce navigateur ne dispose pas de suffisamment d’espace pour un autre scénario. Exportez vos scénarios ou supprimez-en un ancien.","Sign in with the account that holds your Pro or Business subscription to open this advanced planner.":"Connectez-vous avec le compte associé à votre abonnement Pro ou Business pour ouvrir ce planificateur avancé.","Account services could not be initialised. Reload the page or sign in again.":"Les services du compte n’ont pas pu être initialisés. Actualisez la page ou reconnectez-vous.","Your plan could not be verified.":"Votre offre n’a pas pu être vérifiée.","This planner is included with Pro and Business. Your current plan is Starter.":"Ce planificateur est inclus dans les offres Pro et Business. Votre offre actuelle est Starter.","Your plan could not be verified. Please refresh and try again.":"Votre offre n’a pas pu être vérifiée. Actualisez la page et réessayez.","Account verification is unavailable. Please refresh the page.":"La vérification du compte est indisponible. Actualisez la page.","Scenario removed.":"Scénario supprimé.","The scenario could not be removed from browser storage. Reload the page and try again.":"Impossible de supprimer le scénario du stockage du navigateur. Actualisez la page et réessayez.","Saved at":"Enregistré le","Value":"Valeur","Details":"Détails"},"zh":{"Load assumptions":"加载假设","Scenario assumptions loaded. Review the values and save a new snapshot.":"假设已加载。请检查数值并保存新的方案快照。","This snapshot has no saved inputs.":"此快照没有已保存的输入数据。","No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.":"尚无已保存方案。请输入假设数据、计算结果并保存快照，以便日后比较。","Scenario":"方案","Result":"结果","Remove":"删除","Save at least one scenario before exporting.":"请至少保存一个方案后再导出。","Scenario comparison exported as CSV.":"方案比较已导出为 CSV。","The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more.":"Pro 方案允许每个规划器在此浏览器中保存 10 个方案。删除一个方案或升级至 Business 以保存更多。","This planner has reached its local storage limit.":"此规划器已达到本地存储上限。","Enter valid figures and calculate a result before saving.":"请输入有效数据并计算结果，然后再保存。","Scenario saved in this browser. It is not uploaded to your account or cloud storage.":"方案已保存在此浏览器中，不会上传到您的账户或云端存储。","This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one.":"此浏览器空间不足，无法保存其他方案。请导出已保存方案或删除较早的方案。","Sign in with the account that holds your Pro or Business subscription to open this advanced planner.":"请使用拥有 Pro 或 Business 订阅的账户登录，以打开此高级规划器。","Account services could not be initialised. Reload the page or sign in again.":"账户服务无法初始化。请重新加载页面或再次登录。","Your plan could not be verified.":"无法验证您的方案。","This planner is included with Pro and Business. Your current plan is Starter.":"此规划器包含在 Pro 和 Business 方案中。您当前使用的是 Starter 方案。","Your plan could not be verified. Please refresh and try again.":"无法验证您的方案。请刷新页面后重试。","Account verification is unavailable. Please refresh the page.":"账户验证暂不可用。请刷新页面。","Scenario removed.":"方案已删除。","The scenario could not be removed from browser storage. Reload the page and try again.":"无法从浏览器存储中删除该方案。请重新加载页面后重试。","Saved at":"保存时间","Value":"数值","Details":"详情"}};
function proText(key){const locale=(document.documentElement.lang||"en").toLowerCase().slice(0,2);return proUi[locale]?.[key]||proUi.en[key]||key;}
function scenarioCountLabel(count){const locale=(document.documentElement.lang||"en").toLowerCase().slice(0,2);const formats={en:maxScenarios===Infinity?`${count} saved · Business plan`:`${count} of ${maxScenarios} saved scenarios`,pt:maxScenarios===Infinity?`${count} guardados · Plano Business`:`${count} de ${maxScenarios} cenários guardados`,es:maxScenarios===Infinity?`${count} guardados · Plan Business`:`${count} de ${maxScenarios} escenarios guardados`,fr:maxScenarios===Infinity?`${count} enregistrés · Offre Business`:`${count} sur ${maxScenarios} scénarios enregistrés`,zh:maxScenarios===Infinity?`${count} 个已保存 · Business 方案`:`已保存 ${count}/${maxScenarios} 个方案`};return formats[locale]||formats.en;}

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
    scenarioLimit.textContent = scenarioCountLabel(saved.length);
  }
  if (!scenarioList) return;
  if (!saved.length) {
    scenarioList.innerHTML = '<div class="pro-empty-state">' + escapeHtml(proText("No saved scenarios yet. Enter your assumptions, calculate a result and save a snapshot to compare it later.")) + '</div>';
    return;
  }
  scenarioList.innerHTML = saved.slice().reverse().map(item =>
    '<article class="pro-scenario-card">' +
      '<div class="pro-scenario-copy"><strong>' + escapeHtml(item.name || proText("Scenario")) + '</strong>' +
      '<small>' + escapeHtml(new Date(item.createdAt).toLocaleString()) + '</small></div>' +
      '<div class="pro-scenario-result"><strong>' + escapeHtml(item.result?.value || "—") + '</strong>' +
      '<small>' + escapeHtml(item.result?.title || proText("Result")) + '</small></div>' +
      '<p>' + escapeHtml(item.result?.detail || "") + '</p>' +
      '<div class="pro-scenario-actions"><button type="button" class="pro-load-scenario" data-load-scenario="' + escapeHtml(item.id) + '">' + escapeHtml(proText("Load assumptions")) + '</button><button type="button" class="pro-remove-scenario" data-remove-scenario="' + escapeHtml(item.id) + '">' + escapeHtml(proText("Remove")) + '</button></div>' +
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
    showStatus(proText("Save at least one scenario before exporting."), true);
    return;
  }
  const rows = [[proText("Scenario"), proText("Saved at"), proText("Result"), proText("Value"), proText("Details")]];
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
  showStatus(proText("Scenario comparison exported as CSV."));
}
function saveScenario() {
  if (!activeUser || !form) return;
  const saved = getScenarios();
  if (saved.length >= maxScenarios) {
    showStatus(maxScenarios === 10
      ? proText("The Pro plan allows 10 saved scenarios per planner in this browser. Remove one or upgrade to Business for more.")
      : proText("This planner has reached its local storage limit."), true);
    return;
  }
  const result = currentResult();
  if (!result.value || result.value === "—") {
    showStatus(proText("Enter valid figures and calculate a result before saving."), true);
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
    showStatus(proText("Scenario saved in this browser. It is not uploaded to your account or cloud storage."));
  } catch {
    showStatus(proText("This browser does not have enough storage for another scenario. Export your saved scenarios or remove an older one."), true);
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
  lock(proText("Account services could not be initialised. Reload the page or sign in again."), true);
} else {
  try {
    auth = getAuth(initializeApp(config));
    onAuthStateChanged(auth, async user => {
      activeUser = user || null;
      if (!user) {
        lock(proText("Sign in with the account that holds your Pro or Business subscription to open this advanced planner."));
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
        if (!response.ok) throw new Error(billing.error || proText("Your plan could not be verified."));
        if (!["pro", "business"].includes(billing.plan)) {
          lock(proText("This planner is included with Pro and Business. Your current plan is Starter."));
          return;
        }
        unlock(billing.plan);
      } catch (error) {
        lock(error.message || proText("Your plan could not be verified. Please refresh and try again."), true);
      }
    });
  } catch (error) {
    lock(proText("Account verification is unavailable. Please refresh the page."), true);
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
    showStatus(proText("Scenario removed."));
  } catch {
    showStatus(proText("The scenario could not be removed from browser storage. Reload the page and try again."), true);
  }
});
