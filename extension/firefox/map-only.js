(() => {
  "use strict";

  const host = location.hostname.toLowerCase();
  const allowedHost = host === "mercadolivre.com.br" ||
    host.endsWith(".mercadolivre.com.br") ||
    host === "mercadolibre.com" ||
    host.endsWith(".mercadolibre.com");

  if (!allowedHost) return "wrong_site";

  const STATE_KEY = "__rastreioMlMapOnlyState";
  const STYLE_ID = "rastreio-ml-map-only-style";
  const HIDE = "rml-map-hidden";
  const KEEP = "rml-map-keep";
  const MAP = "rml-map-target";

  const previous = window[STATE_KEY];
  if (previous && previous.active) {
    previous.hiddenElements.forEach((element) => element.classList.remove(HIDE));
    previous.keptElements.forEach((element) => element.classList.remove(KEEP));
    if (previous.mapElement) previous.mapElement.classList.remove(MAP);
    const oldStyle = document.getElementById(STYLE_ID);
    if (oldStyle) oldStyle.remove();
    delete window[STATE_KEY];
    window.dispatchEvent(new Event("resize"));
    return "restored";
  }

  const map = document.querySelector(".gm-style");
  if (!map) return "map_not_found";
  if (!document.head || !document.body || !map.parentElement) return "map_not_ready";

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
  window[STATE_KEY] = {
    active: true,
    hiddenElements,
    keptElements,
    mapElement: map
  };
  window.dispatchEvent(new Event("resize"));
  return "isolated";
})();
