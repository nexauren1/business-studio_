(() => {
  "use strict";

  const measurementId = window.BUSINESS_STUDIO_GA_ID;
  if (typeof measurementId !== "string" || !/^G-[A-Z0-9]+$/i.test(measurementId)) return;

  const consentKey = "nexauren-business-studio.analytics-consent.v1";
  const language = (document.documentElement.lang || "en").toLowerCase();
  const copy = {
    en: {
      title: "Your privacy choices",
      body: "Business Studio uses optional Google Analytics to understand visits to public tools and information pages. Analytics stays off unless you accept.",
      accept: "Accept analytics",
      reject: "Reject analytics",
      policy: "Cookie policy"
    },
    pt: {
      title: "As suas escolhas de privacidade",
      body: "O Business Studio utiliza o Google Analytics opcional para compreender as visitas às ferramentas e páginas públicas. A análise fica desativada até aceitar.",
      accept: "Aceitar análise",
      reject: "Rejeitar opcionais",
      policy: "Política de cookies"
    },
    es: {
      title: "Tus opciones de privacidad",
      body: "Business Studio utiliza Google Analytics opcional para comprender las visitas a las herramientas y páginas públicas. La analítica permanece desactivada hasta que la aceptes.",
      accept: "Aceptar analítica",
      reject: "Rechazar opcionales",
      policy: "Política de cookies"
    },
    fr: {
      title: "Vos choix de confidentialité",
      body: "Business Studio utilise Google Analytics en option pour comprendre les visites des outils et pages publics. Les mesures restent désactivées tant que vous ne les acceptez pas.",
      accept: "Accepter les mesures",
      reject: "Refuser les options",
      policy: "Politique relative aux cookies"
    },
    "zh-cn": {
      title: "您的隐私选择",
      body: "Business Studio 使用可选的 Google Analytics 来了解公开工具和信息页面的访问情况。只有在您同意后才会启用分析。",
      accept: "接受分析",
      reject: "拒绝可选项",
      policy: "Cookie 政策"
    }
  };
  const labels = copy[language] || copy.en;

  function readConsent() {
    try { return window.localStorage.getItem(consentKey); }
    catch (_) { return null; }
  }

  function writeConsent(value) {
    try { window.localStorage.setItem(consentKey, value); }
    catch (_) { /* The choice still applies for this page session. */ }
  }

  function updateGoogleConsent(value) {
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        analytics_storage: value === "granted" ? "granted" : "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied"
      });
    }
  }

  function loadAnalytics() {
    if (window.__businessStudioAnalyticsLoaded) {
      updateGoogleConsent("granted");
      return;
    }
    window.__businessStudioAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });
    window.gtag("js", new Date());
    updateGoogleConsent("granted");
    window.gtag("config", measurementId);
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    document.head.appendChild(script);
  }

  function makeButton(text, className, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.addEventListener("click", action);
    return button;
  }

  function showBanner() {
    if (document.getElementById("bs-consent-banner")) return;
    const panel = document.createElement("section");
    panel.id = "bs-consent-banner";
    panel.className = "bs-consent-banner";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", labels.title);

    const title = document.createElement("h2");
    title.className = "bs-consent-banner__title";
    title.textContent = labels.title;

    const message = document.createElement("p");
    message.className = "bs-consent-banner__message";
    message.textContent = labels.body;

    const policy = document.createElement("a");
    policy.className = "bs-consent-banner__policy";
    const policyLocale = language === "zh-cn" ? "zh" : language;
    policy.href = policyLocale === "en" ? "/legal/cookie-policy/" : "/" + policyLocale + "/legal/cookie-policy/";
    policy.textContent = labels.policy;

    const actions = document.createElement("div");
    actions.className = "bs-consent-banner__actions";
    actions.append(
      makeButton(labels.reject, "bs-consent-banner__button bs-consent-banner__button--secondary", () => {
        writeConsent("denied");
        updateGoogleConsent("denied");
        panel.remove();
      }),
      makeButton(labels.accept, "bs-consent-banner__button bs-consent-banner__button--primary", () => {
        writeConsent("granted");
        loadAnalytics();
        panel.remove();
      })
    );

    panel.append(title, message, policy, actions);
    document.body.appendChild(panel);
  }

  function manageConsent(event) {
    if (event) event.preventDefault();
    try { window.localStorage.removeItem(consentKey); } catch (_) {}
    updateGoogleConsent("denied");
    showBanner();
  }

  window.BSOpenAnalyticsSettings = manageConsent;

  function initializeConsentUi() {
    document.querySelectorAll("[data-manage-analytics]").forEach((link) => {
      link.addEventListener("click", manageConsent);
    });
    const consent = readConsent();
    if (consent === "granted") loadAnalytics();
    else if (consent !== "denied") showBanner();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeConsentUi, { once: true });
  } else {
    initializeConsentUi();
  }
})();
