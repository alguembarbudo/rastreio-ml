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

  // Inicia a solicitação de permissão diretamente no clique do usuário.
  const targetPromise = typedUrl ? Promise.resolve(typedUrl) : currentTabUrl();
  let permissionPromise;
  try {
    permissionPromise = browser.permissions.request({ origins: OPTIONAL_ORIGINS });
  } catch (error) {
    status.textContent = "O Firefox não conseguiu solicitar a permissão para o Mercado Livre.";
    button.disabled = false;
    return;
  }

  try {
    const [targetUrl, granted] = await Promise.all([targetPromise, permissionPromise]);
    if (!granted) {
      throw new Error("A permissão para acessar o Mercado Livre não foi concedida. Nenhuma janela foi aberta.");
    }

    status.textContent = "Abrindo a janela sem barras do navegador…";
    const cleanWindow = await browser.windows.create({
      url: targetUrl,
      type: "popup",
      state: "maximized",
      focused: true
    });

    const tabId = cleanWindow.tabs && cleanWindow.tabs[0] && cleanWindow.tabs[0].id;
    if (typeof tabId !== "number") {
      throw new Error("A janela foi aberta, mas não consegui identificar a página para preparar o mapa.");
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
      throw new Error("A janela abriu, mas o Firefox não conseguiu preparar o mapa: " + injectionError.error.message);
    }

    window.close();
  } catch (error) {
    status.textContent = error && error.message
      ? error.message
      : "Não foi possível abrir a janela limpa.";
    button.disabled = false;
  }
});
