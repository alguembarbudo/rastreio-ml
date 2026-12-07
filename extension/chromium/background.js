"use strict";

const PENDING_KEY = "rmlPendingTrackingTabId";

async function injectWhenReady(tabId) {
  const data = await chrome.storage.session.get(PENDING_KEY);
  if (data[PENDING_KEY] !== tabId) return;
  await chrome.storage.session.remove(PENDING_KEY);
  try {
    await chrome.scripting.executeScript({
      target: {tabId},
      files: ["map-window.js"]
    });
  } catch (error) {
    console.warn("Rastreio ML: não foi possível preparar o mapa.", error);
  }
}

// This listener is registered at service-worker startup, so Chrome can wake
// the worker when the tracking tab finishes loading.
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "complete") {
    injectWhenReady(tabId).catch(error => console.warn("Rastreio ML:", error));
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "RML_OPEN_TRACKING") return false;

  chrome.windows.create({
    url: message.url,
    type: "popup",
    focused: true
  }).then(async cleanWindow => {
    const tabId = cleanWindow.tabs && cleanWindow.tabs[0] && cleanWindow.tabs[0].id;
    if (typeof tabId !== "number") throw new Error("O navegador não retornou a aba da janela.");

    await chrome.storage.session.set({[PENDING_KEY]:tabId});
    const tab = await chrome.tabs.get(tabId);
    if (tab.status === "complete") await injectWhenReady(tabId);
    sendResponse({ok:true,message:"Janela aberta. O mapa será isolado assim que o site terminar de carregar."});
  }).catch(error => {
    sendResponse({ok:false,message:error && error.message ? error.message : "Falha ao abrir a janela."});
  });

  return true;
});
