"use strict";

const form = document.getElementById("open-form");
const input = document.getElementById("tracking-url");
const button = document.getElementById("open-window");
const status = document.getElementById("status");

const OPTIONAL_ORIGINS = [
  "https://*.mercadolivre.com.br/*",
  "https://*.mercadolibre.com/*",
  "https://ifood.com.br/*",
  "https://*.ifood.com.br/*"
];

function hostMatches(host, root) {
  return host === root || host.endsWith("." + root);
}

function parseTrackingUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Cole um endereço HTTPS válido do Mercado Livre ou iFood.");
  }

  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("O link precisa usar HTTPS e não pode conter credenciais.");
  }

  if (hostMatches(host, "mercadolivre.com.br") ||
      hostMatches(host, "mercadolibre.com")) {
    return { url: url.href, provider: "Mercado Livre" };
  }

  if (hostMatches(host, "ifood.com.br")) {
    if (!/^\/pedido\/[^/]+\/acompanhar\/?$/i.test(url.pathname)) {
      throw new Error("No iFood, abra Pedidos → Acompanhar pedido. A extensão aceita a página /pedido/…/acompanhar, não a página inicial.");
    }
    return { url: url.href, provider: "iFood" };
  }

  throw new Error("Use um link HTTPS do Mercado Livre ou da página de acompanhamento do iFood.");
}

async function getCurrentTarget() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (!tab || !tab.url) {
    throw new Error("Não encontrei a página atual. Abra um acompanhamento ou cole o link.");
  }

  return parseTrackingUrl(tab.url);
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
  button.disabled = true;
  status.textContent = "Preparando a janela limpa…";

  let permissionPromise;
  try {
    permissionPromise = browser.permissions.request({ origins: OPTIONAL_ORIGINS });
  } catch {
    status.textContent = "O Firefox não conseguiu solicitar a permissão aos sites.";
    button.disabled = false;
    return;
  }

  try {
    const targetPromise = typedUrl
      ? Promise.resolve(parseTrackingUrl(typedUrl))
      : getCurrentTarget();

    const [target, granted] = await Promise.all([targetPromise, permissionPromise]);
    if (!granted) {
      throw new Error("A permissão para acessar o serviço não foi concedida. Nenhuma janela foi aberta.");
    }

    status.textContent = "Abrindo o acompanhamento do " + target.provider + "…";
    const cleanWindow = await browser.windows.create({
      url: target.url,
      type: "popup",
      state: "maximized",
      focused: true
    });

    const tabId = cleanWindow.tabs && cleanWindow.tabs[0] && cleanWindow.tabs[0].id;
    if (typeof tabId !== "number") {
      throw new Error("A janela foi aberta, mas o Firefox não retornou a aba para preparar o mapa.");
    }

    status.textContent = "Aguardando o site terminar de carregar…";
    await waitForTabComplete(tabId, 90000);

    status.textContent = "Procurando um mapa reconhecido…";
    const results = await browser.scripting.executeScript({
      target: { tabId },
      files: ["map-window.js"]
    });

    const injectionError = results && results.find((item) => item.error);
    if (injectionError) {
      throw new Error("A janela abriu, mas não foi possível preparar o mapa: " + injectionError.error.message);
    }

    const diagnostic = await browser.scripting.executeScript({
      target: { tabId },
      func: () => window.__rastreioMlCleanWindowDebug || null
    });
    const state = diagnostic && diagnostic[0] && diagnostic[0].result;
    if (!state) {
      throw new Error("O arquivo foi injetado, mas o diagnóstico não apareceu. A página pode estar em um frame diferente ou ter sido recarregada.");
    }
    if (state.state === "unsupported-host") {
      throw new Error("O script abriu na página errada: " + state.host);
    }

    window.close();
  } catch (error) {
    status.textContent = error && error.message
      ? error.message
      : "Não foi possível abrir a janela limpa.";
    button.disabled = false;
  }
});
