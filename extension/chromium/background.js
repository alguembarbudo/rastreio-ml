"use strict";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "RML_OPEN_TRACKING") return false;

  (async () => {
    const cleanWindow = await chrome.windows.create({
      url: message.url,
      type: "popup",
      focused: true
    });
    const tabId = cleanWindow.tabs && cleanWindow.tabs[0] && cleanWindow.tabs[0].id;
    if (typeof tabId !== "number") throw new Error("O navegador não retornou a aba da janela.");

    await new Promise((resolve, reject) => {
      let finished = false;
      const timeout = setTimeout(() => {
        if (finished) return;
        finished = true;
        chrome.tabs.onUpdated.removeListener(onUpdated);
        reject(new Error("A página demorou demais para carregar."));
      }, 90000);

      const onUpdated = (updatedTabId, changeInfo) => {
        if (updatedTabId !== tabId || changeInfo.status !== "complete" || finished) return;
        finished = true;
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(onUpdated);
        resolve();
      };

      chrome.tabs.get(tabId).then(tab => {
        if (tab.status === "complete" && !finished) {
          finished = true;
          clearTimeout(timeout);
          chrome.tabs.onUpdated.removeListener(onUpdated);
          resolve();
        }
      }).catch(error => {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(onUpdated);
        reject(error);
      });

      chrome.tabs.onUpdated.addListener(onUpdated);
    });

    await chrome.scripting.executeScript({
      target: {tabId},
      files: ["map-window.js"]
    });
    return {ok:true, message:"Janela aberta. O mapa está sendo procurado."};
  })().then(sendResponse).catch(error => {
    sendResponse({ok:false,message:error && error.message ? error.message : "Falha ao preparar a janela."});
  });

  return true;
});
