(() => {
  "use strict";

  const form = document.getElementById("tracking-form");
  const input = document.getElementById("tracking-url");
  const message = document.getElementById("message");
  const fallbackLink = document.getElementById("fallback-link");
  const installButton = document.getElementById("install-app");
  const windowsButton = document.getElementById("windows-app");
  const platformHelp = document.getElementById("platform-help");

  let installPrompt = null;
  const isWindows = /Windows/i.test(navigator.userAgent);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function setMessage(text, kind) {
    message.textContent = text || "";
    message.className = "message" + (kind ? " " + kind : "");
  }

  function validateTrackingUrl(value) {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      const allowedHost =
        host === "mercadolivre.com.br" ||
        host.endsWith(".mercadolivre.com.br") ||
        host === "mercadolibre.com" ||
        host.endsWith(".mercadolibre.com");

      return url.protocol === "https:" &&
        allowedHost &&
        !url.username &&
        !url.password;
    } catch (_) {
      return false;
    }
  }

  function rememberUrl(value) {
    try {
      localStorage.setItem("ultimaUrl", value);
    } catch (_) {
      // O armazenamento local pode estar desativado; o app continua funcionando.
    }
  }

  try {
    input.value = localStorage.getItem("ultimaUrl") || "";
  } catch (_) {
    // O campo permanece vazio quando o armazenamento não está disponível.
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value.trim();

    if (!validateTrackingUrl(value)) {
      fallbackLink.hidden = true;
      setMessage(
        "Cole um endereço HTTPS válido do Mercado Livre (mercadolivre.com.br ou mercadolibre.com).",
        "error"
      );
      input.focus();
      return;
    }

    rememberUrl(value);
    fallbackLink.href = value;
    fallbackLink.hidden = false;

    // Abre o site diretamente no navegador, sem servidor intermediário.
    const link = document.createElement("a");
    link.href = value;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setMessage(
      "Solicitei a abertura do rastreio em outra aba. Caso o navegador bloqueie a nova aba, use o link abaixo.",
      "success"
    );
  });

  if (isWindows) {
    windowsButton.hidden = false;
    platformHelp.textContent =
      "A janela flutuante é o recurso legado do aplicativo Windows. Instale e execute o rastreio_ml.exe uma vez para registrar o protocolo rastreioml://.";
  } else {
    windowsButton.hidden = true;
    platformHelp.textContent =
      "Em outros sistemas, use “Abrir mapa no navegador”. A versão web não precisa de executável.";
  }

  windowsButton.addEventListener("click", () => {
    const value = input.value.trim();
    if (!validateTrackingUrl(value)) {
      setMessage("Cole primeiro um endereço HTTPS válido do Mercado Livre.", "error");
      input.focus();
      return;
    }

    rememberUrl(value);
    setMessage(
      "Se o navegador perguntar, permita abrir o aplicativo Rastreio ML do Windows.",
      "success"
    );
    window.location.href = "rastreioml://abrir?url=" + encodeURIComponent(value);
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    installButton.textContent = "Instalar aplicativo";
  });

  installButton.addEventListener("click", async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const result = await installPrompt.userChoice;
      installPrompt = null;
      setMessage(
        result.outcome === "accepted"
          ? "Instalação iniciada. Procure Rastreio ML no menu de aplicativos."
          : "Instalação não concluída. Você pode continuar usando pelo navegador.",
        result.outcome === "accepted" ? "success" : ""
      );
      return;
    }

    if (isIOS) {
      setMessage(
        "No iPhone/iPad: abra esta página no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.",
        ""
      );
    } else {
      setMessage(
        "No navegador compatível, abra o menu do navegador e escolha “Instalar aplicativo” ou “Adicionar à tela inicial”. A opção depende do navegador e do sistema.",
        ""
      );
    }
  });

  window.addEventListener("appinstalled", () => {
    setMessage("Rastreio ML foi instalado neste dispositivo.", "success");
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
      // A página continua funcionando mesmo sem Service Worker.
    });
  }
})();
