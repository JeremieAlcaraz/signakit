// Pont studio → extension : reçoit l'état du studio (localhost) et l'écrit dans chrome.storage.
(() => {
  // Déjà actif ? (injection à chaud). Un pont d'une version rechargée est mort : on le remplace.
  if (window.__signakitAlive?.()) return;
  window.__signakitAlive = () => !!chrome.runtime?.id;
  const VERSION = chrome.runtime.getManifest().version;
  const reply = (syncedAt) =>
    window.postMessage({ source: 'signakit-ext', version: VERSION, syncedAt }, window.location.origin);

  window.addEventListener('message', async function onMessage(event) {
    if (!chrome.runtime?.id) return window.removeEventListener('message', onMessage);
    if (event.source !== window || event.data?.source !== 'signakit-app') return;
    const { type, payload } = event.data;
    if (type === 'SYNC' && payload?.signatures) {
      await chrome.storage.local.set({ signakit: payload });
      reply(payload.syncedAt);
    } else if (type === 'PING') {
      const { signakit } = await chrome.storage.local.get('signakit');
      reply(signakit?.syncedAt ?? null);
    }
  });

  // Se signale tout de suite : le studio passe au vert sans attendre un PING.
  chrome.storage.local.get('signakit').then(({ signakit }) => reply(signakit?.syncedAt ?? null));
})();
