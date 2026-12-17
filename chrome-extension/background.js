// À l'installation : branche l'extension sur le studio déjà ouvert et le ramène au premier plan,
// sans avoir à recharger la page.
async function attachStudio() {
  const tabs = await chrome.tabs.query({ url: ['http://localhost/*', 'http://127.0.0.1/*'] });
  for (const tab of tabs) {
    try {
      const [{ result: isStudio }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => document.querySelector('meta[name="application-name"]')?.content === 'Signakit',
      });
      if (!isStudio) continue;
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['bridge.js'] });
      await chrome.tabs.update(tab.id, { active: true });
      await chrome.windows.update(tab.windowId, { focused: true });
    } catch {
      // onglet inaccessible : le studio se connectera au prochain chargement
    }
  }
}

chrome.runtime.onInstalled.addListener(attachStudio);
