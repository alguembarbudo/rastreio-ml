(() => {
  "use strict";
  if (window.__rastreioMlMapOnly) return;
  window.__rastreioMlMapOnly = true;

  const STYLE_ID = "rastreio-ml-map-only-style";
  const HIDE = "rml-map-hidden";
  const KEEP = "rml-map-keep";

  function installStyle() {
    if (document.getElementById(STYLE_ID) || !document.head) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      html,body{width:100%!important;height:100%!important;margin:0!important;padding:0!important;overflow:hidden!important}
      body.${HIDE}{display:none!important}
      .${HIDE}{display:none!important}
      .${KEEP}{display:block!important;visibility:visible!important;box-sizing:border-box!important;
        width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;
        min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;
        border:0!important;position:relative!important;inset:auto!important;transform:none!important;
        overflow:hidden!important}
      .${KEEP} .gm-style{width:100%!important;height:100%!important}
    `;
    document.head.appendChild(style);
  }

  function isolateMap() {
    installStyle();
    const map = document.querySelector(".gm-style");
    if (!map || !map.parentElement || !document.body) return false;

    let node = map.parentElement;
    while (node && node !== document.body && node !== document.documentElement) {
      node.classList.add(KEEP);
      const parent = node.parentElement;
      if (parent) {
        for (const sibling of parent.children) {
          if (sibling !== node && !sibling.classList.contains(HIDE)) {
            sibling.classList.add(HIDE);
          }
        }
      }
      node = parent;
    }
    map.style.setProperty("width", "100%", "important");
    map.style.setProperty("height", "100%", "important");
    document.documentElement.style.setProperty("overflow", "hidden", "important");
    document.body.style.setProperty("overflow", "hidden", "important");
    window.dispatchEvent(new Event("resize"));
    return true;
  }

  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    if (isolateMap() || attempts >= 90) window.clearInterval(timer);
  }, 1000);

  const observer = new MutationObserver(() => {
    if (document.querySelector(".gm-style")) isolateMap();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("load", isolateMap, { once: true });
})();
