(() => {
  "use strict";

  const host = location.hostname.toLowerCase();
  const debug = window.__rastreioMlCleanWindowDebug = { state: "started", host, href: location.href };
  const isMercadoLivre = host === "mercadolivre.com.br" ||
    host.endsWith(".mercadolivre.com.br") ||
    host === "mercadolibre.com" ||
    host.endsWith(".mercadolibre.com");
  const isIFood = host === "ifood.com.br" || host.endsWith(".ifood.com.br");

  if (!isMercadoLivre && !isIFood) { debug.state = "unsupported-host"; return; }
  if (window.__rastreioMlCleanWindowStarted) { debug.state = "already-started"; return; }
  window.__rastreioMlCleanWindowStarted = true;

  const STYLE_ID = "rastreio-ml-clean-window-style";
  const NOTICE_ID = "rastreio-ml-map-notice";
  const HIDE = "rml-clean-hidden";
  const KEEP = "rml-clean-keep";
  const MAP = "rml-clean-map";
  let observer = null;
  let timeoutId = null;

  const MAP_TYPES = [
    { selector: ".gm-style", root: "parent", label: "Google Maps" },
    { selector: ".mapboxgl-map", root: "self", label: "Mapbox" },
    { selector: ".maplibregl-map", root: "self", label: "MapLibre" },
    { selector: ".leaflet-container", root: "self", label: "Leaflet" },
    { selector: ".ol-viewport", root: "self", label: "OpenLayers" },
    { selector: ".H_mapContainer", root: "self", label: "HERE Maps" },
    { selector: 'iframe[src*="google.com/maps"], iframe[src*="maps.google."]', root: "self", label: "Google Maps incorporado" },
    { selector: 'iframe[src*="mapbox"], iframe[src*="maplibre"]', root: "self", label: "Mapa incorporado" }
  ];

  function showNotice(message, isError = false) {
    let notice = document.getElementById(NOTICE_ID);
    if (!notice) {
      notice = document.createElement("div");
      notice.id = NOTICE_ID;
      notice.style.cssText = "position:fixed;z-index:2147483647;left:12px;right:12px;bottom:12px;padding:10px 14px;border-radius:8px;background:#202733;color:#fff;font:13px system-ui,sans-serif;box-shadow:0 2px 12px #0005";
      (document.body || document.documentElement).appendChild(notice);
    }
    notice.textContent = message;
    notice.style.background = isError ? "#8f2626" : "#202733";
    debug.notice = message;
  }

  function restorePage() {
    const state = window.__rastreioMlCleanWindowState;
    if (!state) return;

    state.hiddenElements.forEach((element) => element.classList.remove(HIDE));
    state.keptElements.forEach((element) => element.classList.remove(KEEP));
    if (state.mapElement) state.mapElement.classList.remove(MAP);

    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
    const notice = document.getElementById(NOTICE_ID);
    if (notice) notice.remove();
    delete window.__rastreioMlCleanWindowState;
    window.dispatchEvent(new Event("resize"));
  }

  function isolateMap(mapElement, mapRoot, label) {
    if (window.__rastreioMlCleanWindowState) return true;
    if (!mapElement || !mapRoot || !document.body || !document.head) return false;

    const rect = mapRoot.getBoundingClientRect();
    if (rect.width < 120 || rect.height < 120) return false;

    const computed = window.getComputedStyle(mapRoot);
    if (computed.display === "none" || computed.visibility === "hidden") return false;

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
      .${MAP}{display:block!important;visibility:visible!important;width:100vw!important;height:100vh!important;
        min-width:100vw!important;min-height:100vh!important;max-width:none!important;max-height:none!important}
      .${KEEP} .gm-style,.${KEEP} .mapboxgl-canvas,.${KEEP} .maplibregl-canvas,
      .${KEEP} .leaflet-pane,.${KEEP} .ol-viewport{width:100%!important;height:100%!important}
    `;
    document.head.appendChild(style);

    const hiddenElements = [];
    const keptElements = [];
    let node = mapRoot;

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

    mapRoot.classList.add(MAP);
    window.__rastreioMlCleanWindowState = {
      hiddenElements,
      keptElements,
      mapElement: mapRoot
    };
    debug.state = "map-found";
    debug.mapType = label;
    showNotice("Mapa identificado: " + label + ". Pressione Esc para restaurar a página.");
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") restorePage();
    });
    window.dispatchEvent(new Event("resize"));

    if (observer) observer.disconnect();
    if (timeoutId) clearTimeout(timeoutId);
    return true;
  }

  function findMap() {
    for (const type of MAP_TYPES) {
      const elements = document.querySelectorAll(type.selector);
      for (const element of elements) {
        const root = type.root === "parent" ? element.parentElement : element;
        if (isolateMap(element, root, type.label)) return true;
      }
    }
    return false;
  }

  if (findMap()) return;
  debug.state = "searching";
  showNotice("Rastreio ML: procurando mapa compatível (Google Maps, Mapbox, MapLibre, Leaflet, OpenLayers ou HERE)…");

  observer = new MutationObserver(() => {
    findMap();
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style", "hidden"]
  });

  timeoutId = setTimeout(() => {
    if (observer) observer.disconnect();
    if (!window.__rastreioMlCleanWindowState) {
      const reason = isIFood
        ? "O iFood não exibiu um mapa reconhecido neste pedido. Alguns tipos de entrega não mostram mapa; a página foi mantida intacta."
        : "Não encontrei um mapa compatível nesta página. O conteúdo foi mantido intacto.";
      debug.state = "not-found";
      showNotice(reason, true);
    }
  }, 120000);
})();
