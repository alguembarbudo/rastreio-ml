"use strict";

async function waitForTabComplete(tabId, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const tab = await browser.tabs.get(tabId);
    if (tab.status === "complete") return;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error("A página demorou demais para carregar.");
}

browser.runtime.onMessage.addListener((message) => {
  if (!message || message.type !== "RML_OPEN_TRACKING") return undefined;
  return (async () => {
    const cleanWindow = await browser.windows.create({
      url: message.url,
      type: "popup",
      state: "maximized",
      focused: true
    });
    const tabId = cleanWindow.tabs && cleanWindow.tabs[0] && cleanWindow.tabs[0].id;
    if (typeof tabId !== "number") throw new Error("O Firefox não retornou a aba da janela.");
    await waitForTabComplete(tabId, 90000);
    await browser.scripting.executeScript({target:{tabId}, files:["map-window.js"]});

    const deadline = Date.now() + 120000;
    let state = null;
    while (Date.now() < deadline) {
      const result = await browser.scripting.executeScript({
        target:{tabId},
        func:() => window.__rastreioMlCleanWindowDebug || null
      });
      state = result && result[0] && result[0].result;
      if (state && state.state === "map-found") {
        return {ok:true, message:"Mapa identificado e isolado."};
      }
      if (state && state.state === "not-found") {
        return {ok:false, message:state.notice || "Nenhum mapa compatível foi encontrado."};
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    return {ok:false, message:"O mapa não foi identificado em 2 minutos. Estado: " + (state ? state.state : "script sem resposta")};
  })();
});
