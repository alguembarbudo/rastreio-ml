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
  try { url = new URL(value); }
  catch { throw new Error("Cole um endereço HTTPS válido do Mercado Livre ou iFood."); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("O link precisa usar HTTPS e não pode conter credenciais.");
  }
  if (hostMatches(host, "mercadolivre.com.br") || hostMatches(host, "mercadolibre.com")) {
    return {url:url.href, provider:"Mercado Livre"};
  }
  if (hostMatches(host, "ifood.com.br")) {
    if (!/^\/pedido\/[^/]+\/acompanhar\/?$/i.test(url.pathname)) {
      throw new Error("No iFood, use a página Pedidos → Acompanhar pedido.");
    }
    return {url:url.href, provider:"iFood"};
  }
  throw new Error("Use um link HTTPS do Mercado Livre ou da página de acompanhamento do iFood.");
}

async function getCurrentTarget() {
  const tabs = await browser.tabs.query({active:true,currentWindow:true});
  if (!tabs[0] || !tabs[0].url) throw new Error("Não encontrei a página atual.");
  return parseTrackingUrl(tabs[0].url);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = "Preparando o acompanhamento…";
  try {
    const typedUrl = input.value.trim();
    const targetPromise = typedUrl
      ? Promise.resolve(parseTrackingUrl(typedUrl))
      : getCurrentTarget();
    const [target, granted] = await Promise.all([
      targetPromise,
      browser.permissions.request({origins:OPTIONAL_ORIGINS})
    ]);
    if (!granted) throw new Error("A permissão para acessar o serviço não foi concedida.");
    status.textContent = "Abrindo janela. O Firefox fechará esta janelinha; o processo continuará em segundo plano.";
    const result = await browser.runtime.sendMessage({type:"RML_OPEN_TRACKING",url:target.url});
    status.textContent = result && result.message ? result.message : "A janela foi aberta.";
    button.disabled = false;
  } catch (error) {
    status.textContent = error && error.message ? error.message : "Não foi possível abrir o acompanhamento.";
    button.disabled = false;
  }
});
