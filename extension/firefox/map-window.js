(() => {
  "use strict";

  const host = location.hostname.toLowerCase();
  const allowedHost = host === "mercadolivre.com.br" ||
    host.endsWith(".mercadolivre.com.br") ||
    host === "mercadolibre.com" ||
    host.endsWith(".mercadolibre.com");
  if (!allowedHost || window.__rastreioMlCleanWindowStarted) return;

  window.__rastreioMlCleanWindowStarted = true;

  const STYLE_ID = "rastreio-ml-clean-window-style";
  const HIDE = "rml-clean-hidden";
  const KEEP = "rml-clean-keep";
  const MAP = "rml-clean-map";
  let observer = null;
  let timeoutId = null;

  function restorePage() {
    const state = window.__rastreioMlCleanWindowState;
    if (!state) return;

    state.hiddenElements.forEach((element) => element.classList.remove(HIDE));
    state.keptElements.forEach((element) => element.classList.remove(KEEP));
    if (state.mapElement) state.mapElement.classList.remove(MAP);

    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
    delete window.__rastreioMlCleanWindowState;
    window.dispatchEvent(new Event("resize"));
  }

  function isolateMap(map) {
    if (window.__rastreioMlCleanWindowState) return true;
    if (!map || !map.parentElement || !document.body || !document.head) return false;
    const rect = map.getBoundingClientRect();
    if (rect.width < 120 || rect.height < 120) return false;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      html,body{width:100%!important;height:100%!important;margin:0!important;padding:0!important;overflow:hidden!important}
      .${HIDE}{display:none!important;visibility:hidden!important}
      .${KEEP}{display:block!important;visibility:visible!important;box-sizing:border-box!important;
        width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;
        min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;
        border:0!important;position:relative!important;inset:auto!important;transform:none!important;
        overflow:hidden!important}
      .${MAP}{width:100vw!important;height:100vh!important;min-height:100vh!important}
      .${KEEP} .gm-style{width:100%!important;height:100%!important}
    `;
    document.head.appendChild(style);

    const hiddenElements = [];
    const keptElements = [];
    let node = map.parentElement;

    while (node && node !== document.body && node !== document.documentElement) {
      if (!node.classList.contains(KEEP)) {
        node.classList.add(KEEP);
        keptElements.push(node);
      }

      const parent = node.parentElement;
      if (parent) {
        for (const sibling of parent.children) {
          if (sibling !== node && !sibling.classList.contains(HIDE)) {
            sibling.classList.add(HIDE);
            hiddenElements.push(sibling);
          }
        }
      }
      node = parent;
    }

    map.classList.add(MAP);
    window.__rastreioMlCleanWindowState = {
      hiddenElements,
      keptElements,
      mapElement: map
    };
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") restorePage();
    });
    window.dispatchEvent(new Event("resize"));

    if (observer) observer.disconnect();
    if (timeoutId) clearTimeout(timeoutId);
    return true;
  }

  function findMap() {
    const candidates = document.querySelectorAll(".gm-style");
    for (const map of candidates) {
      if (isolateMap(map)) return true;
    }
    return false;
  }

  function showNotice(message, isError = false) {
    let notice = document.getElementById("rastreio-ml-map-notice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "rastreio-ml-map-notice";
      notice.style.cssText = "position:fixed;z-index:2147483647;left:12px;right:12px;bottom:12px;padding:10px 14px;border-radius:8px;background:#202733;color:#fff;font:13px system-ui,sans-serif;box-shadow:0 2px 12px #0005";
      (document.body || document.documentElement).appendChild(notice);
    }
    notice.textContent = message;
    notice.style.background = isError ? "#8f2626" : "#202733";
  }

  if (findMap()) return;
  showNotice("Rastreio ML: aguardando o mapa aparecer nesta página…");

  observer = new MutationObserver(() => {
    findMap();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });

  timeoutId = setTimeout(() => {
    if (observer) observer.disconnect();
    if (!window.__rastreioMlCleanWindowState) {
      showNotice("Não encontrei o mapa nesta página. Abra o acompanhamento da entrega; a página foi mantida sem alterações.", true);
    }
  }, 120000);
})();
