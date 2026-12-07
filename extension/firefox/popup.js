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

function currentTabUrl() {
  return browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url || !validTrackingUrl(tab.url)) {
      throw new Error("Abra primeiro a página de acompanhamento do Mercado Livre no Firefox, ou cole o link acima.");
    }
    return tab.url;
  });
}

async function waitForTabComplete(tabId, timeoutMs) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const tab = await browser.tabs.get(tabId);
    if (tab.status === "complete") return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  throw new Error("A página demorou demais para carregar. A janela foi aberta, mas o conteúdo não foi alterado.");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const typedUrl = input.value.trim();
  if (typedUrl && !validTrackingUrl(typedUrl)) {
    status.textContent = "Cole um endereço HTTPS válido do Mercado Livre.";
    input.focus();
    return;
  }

  button.disabled = true;
  status.textContent = "Preparando a janela limpa…";

  const targetPromise = typedUrl ? Promise.resolve(typedUrl) : currentTabUrl();
  let permissionPromise;

  try {
    // A solicitação começa diretamente no clique do usuário, como exige a API.
    permissionPromise = browser.permissions.request({ origins: OPTIONAL_ORIGINS });
  } catch {
    status.textContent = "O Firefox não conseguiu solicitar a permissão para o Mercado Livre.";
    button.disabled = false;
    return;
  }

  try {
    const [targetUrl, granted] = await Promise.all([targetPromise, permissionPromise]);
    if (!granted) {
      throw new Error("A permissão para acessar o Mercado Livre não foi concedida. Nenhuma janela foi aberta.");
    }

    status.textContent = "Abrindo uma janela sem barras do navegador…";
    const cleanWindow = await browser.windows.create({
      url: targetUrl,
      type: "popup",
      state: "maximized",
      focused: true,
      populate: true
    });

    const tabId = cleanWindow.tabs && cleanWindow.tabs[0] && cleanWindow.tabs[0].id;
    if (typeof tabId !== "number") {
      throw new Error("A janela foi aberta, mas o Firefox não retornou a aba para preparar o mapa.");
    }

    status.textContent = "Aguardando o Mercado Livre terminar de carregar…";
    await waitForTabComplete(tabId, 90000);

    status.textContent = "Procurando o mapa na janela limpa…";
    const results = await browser.scripting.executeScript({
      target: { tabId },
      files: ["map-window.js"]
    });

    const injectionError = results && results.find((item) => item.error);
    if (injectionError) {
      throw new Error("A janela abriu, mas não foi possível preparar o mapa: " + injectionError.error.message);
    }

    window.close();
  } catch (error) {
    status.textContent = error && error.message
      ? error.message
      : "Não foi possível abrir a janela limpa.";
    button.disabled = false;
  }
});
