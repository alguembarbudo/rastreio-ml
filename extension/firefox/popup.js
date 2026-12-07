"use strict";

const form = document.getElementById("open-form");
const input = document.getElementById("tracking-url");
const button = document.getElementById("open-window");
const status = document.getElementById("status");

const ALLOWED_HOSTS = [
  "mercadolivre.com.br",
  "mercadolibre.com"
];
const OPTIONAL_ORIGINS = [
  "https://*.mercadolivre.com.br/*",
  "https://*.mercadolibre.com/*"
];

function validTrackingUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowed = ALLOWED_HOSTS.some((root) =>
      host === root || host.endsWith("." + root)
    );
    return url.protocol === "https:" && allowed && !url.username && !url.password;
  } catch {
    return false;
  }
}

async function getTargetUrl() {
  const typed = input.value.trim();
  if (typed) {
    if (!validTrackingUrl(typed)) {
      throw new Error("Cole um endereço HTTPS válido do Mercado Livre.");
    }
    return typed;
  }

  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !validTrackingUrl(tab.url)) {
    throw new Error("Abra primeiro a página da compra ou do rastreio no Mercado Livre, ou cole o link acima.");
  }
  return tab.url;
}

async function ensureSitePermission() {
  const existing = await browser.permissions.contains({ origins: OPTIONAL_ORIGINS });
  if (existing) return true;
  return browser.permissions.request({ origins: OPTIONAL_ORIGINS });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = "Preparando a janela limpa…";

  try {
    const targetUrl = await getTargetUrl();

    status.textContent = "O Firefox solicitará acesso ao domínio do Mercado Livre para recortar o mapa apenas na nova janela.";
    const granted = await ensureSitePermission();
    if (!granted) {
      throw new Error("A permissão para o Mercado Livre não foi concedida. Nenhuma janela foi aberta.");
    }

    const cleanWindow = await browser.windows.create({
      url: targetUrl,
      type: "popup",
      state: "maximized",
      focused: true
    });

    const tabId = cleanWindow.tabs && cleanWindow.tabs[0] && cleanWindow.tabs[0].id;
    if (typeof tabId !== "number") {
      throw new Error("A janela foi aberta, mas não consegui identificar a aba para preparar o mapa.");
    }

    const results = await browser.scripting.executeScript({
      target: { tabId },
      files: ["map-window.js"]
    });
    const injectionError = results && results.find((item) => item.error);
    if (injectionError) {
      throw new Error("A janela abriu, mas o Firefox não conseguiu preparar o mapa: " + injectionError.error.message);
    }

    status.textContent = "Janela limpa aberta. O mapa será expandido quando aparecer; a página original não foi alterada.";
    window.close();
  } catch (error) {
    status.textContent = error && error.message
      ? error.message
      : "Não foi possível abrir a janela limpa.";
    button.disabled = false;
  }
});
