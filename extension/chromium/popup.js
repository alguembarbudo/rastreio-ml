"use strict";

const form = document.getElementById("form");
const input = document.getElementById("url");
const status = document.getElementById("status");

function parseTrackingUrl(value) {
  let url;
  try { url = new URL(value); }
  catch { throw new Error("Cole um endereço HTTPS válido do Mercado Livre ou iFood."); }

  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("O link precisa usar HTTPS e não pode conter credenciais.");
  }
  const ml = host === "mercadolivre.com.br" || host.endsWith(".mercadolivre.com.br") ||
    host === "mercadolibre.com" || host.endsWith(".mercadolibre.com");
  if (ml) return url.href;

  if (host === "ifood.com.br" || host.endsWith(".ifood.com.br")) {
    if (!/^\/pedido\/[^/]+\/acompanhar\/?$/i.test(url.pathname)) {
      throw new Error("No iFood, use a página Pedidos → Acompanhar pedido.");
    }
    return url.href;
  }
  throw new Error("Use um link HTTPS do Mercado Livre ou da página de acompanhamento do iFood.");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  let target;
  try { target = parseTrackingUrl(input.value.trim()); }
  catch (error) { status.textContent = error.message; input.focus(); return; }

  const button = form.querySelector("button");
  button.disabled = true;
  status.textContent = "Solicitando acesso ao site…";
  try {
    const granted = await chrome.permissions.request({
      origins: [
        "https://*.mercadolivre.com.br/*","https://mercadolivre.com.br/*",
        "https://*.mercadolibre.com/*","https://mercadolibre.com/*",
        "https://ifood.com.br/*","https://*.ifood.com.br/*"
      ]
    });
    if (!granted) throw new Error("A permissão para acessar o serviço não foi concedida.");
    status.textContent = "Abrindo janela limpa…";
    const result = await chrome.runtime.sendMessage({type:"RML_OPEN_TRACKING",url:target});
    if (!result || !result.ok) throw new Error(result && result.message ? result.message : "Não foi possível abrir a janela.");
    status.textContent = result.message;
    window.close();
  } catch (error) {
    status.textContent = error && error.message ? error.message : "Falha ao abrir o acompanhamento.";
    button.disabled = false;
  }
});
