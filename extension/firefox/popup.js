"use strict";
const form = document.getElementById("form");
const input = document.getElementById("url");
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
    status.textContent = "Informe um link HTTPS válido do Mercado Livre.";
    input.focus();
    return;
  }

  try {
    await browser.tabs.create({ url: value, active: true });
    status.textContent = "Nova aba aberta. O mapa será isolado quando carregar.";
    window.close();
  } catch {
    status.textContent = "Não foi possível abrir a nova aba.";
  }
});
