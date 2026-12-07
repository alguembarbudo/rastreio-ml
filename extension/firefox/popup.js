"use strict";

const form = document.getElementById("form");
const input = document.getElementById("url");
const toggleButton = document.getElementById("toggle-map");
const status = document.getElementById("status");

function validUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowed = host === "mercadolivre.com.br" ||
      host.endsWith(".mercadolivre.com.br") ||
      host === "mercadolibre.com" ||
      host.endsWith(".mercadolibre.com");
    return url.protocol === "https:" && allowed && !url.username && !url.password;
  } catch {
    return false;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const value = input.value.trim();

  if (!validUrl(value)) {
    status.textContent = "Informe um endereço HTTPS válido do Mercado Livre.";
    input.focus();
    return;
  }

  try {
    await browser.tabs.create({ url: value, active: true });
    status.textContent = "Página aberta normalmente. Nada será ocultado automaticamente.";
  } catch {
    status.textContent = "Não foi possível abrir a página.";
  }
});

toggleButton.addEventListener("click", async () => {
  toggleButton.disabled = true;
  status.textContent = "Verificando a página atual…";

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab || typeof tab.id !== "number") {
      status.textContent = "Não encontrei a aba atual.";
      return;
    }

    const results = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["map-only.js"]
    });
    const result = results && results[0] ? results[0].result : "unknown";

    const messages = {
      isolated: "Mapa isolado. Clique novamente para restaurar a página completa.",
      restored: "Página completa restaurada.",
      map_not_found: "Não encontrei o mapa nesta página. Abra o acompanhamento da compra e tente novamente; nada foi ocultado.",
      wrong_site: "Esta ação só funciona em páginas do Mercado Livre.",
      map_not_ready: "A página ainda está carregando. Tente novamente quando o rastreio estiver visível."
    };
    status.textContent = messages[result] || "Não foi possível alterar a visualização desta página.";
    toggleButton.textContent = result === "isolated"
      ? "Restaurar página completa"
      : "Isolar mapa desta página";
  } catch (error) {
    status.textContent = "O Firefox não conseguiu acessar esta aba. Abra uma página do Mercado Livre e tente novamente.";
  } finally {
    toggleButton.disabled = false;
  }
});
