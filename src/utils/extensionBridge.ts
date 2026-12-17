import { ExtensionStatus, ExtensionSyncPayload, RecipientRule, SignatureConfig } from '../types/signature';
import { generateSignatureHtml } from './htmlGenerator';

const FROM_APP = 'signakit-app';
const FROM_EXT = 'signakit-ext';

export function buildSyncPayload(
  signatures: SignatureConfig[],
  rules: RecipientRule[]
): ExtensionSyncPayload {
  const origin = window.location.origin;
  return {
    version: 2,
    syncedAt: new Date().toISOString(),
    signatures: signatures.map((s) => ({
      id: s.id,
      label: s.label,
      isDefault: s.isDefault,
      html: generateSignatureHtml(s, { absoluteOrigin: origin }),
    })),
    rules: rules.filter((r) => r.enabled),
  };
}

const post = (type: string, payload?: unknown) =>
  window.postMessage({ source: FROM_APP, type, payload }, window.location.origin);

export const syncToExtension = (payload: ExtensionSyncPayload) => post('SYNC', payload);
export const pingExtension = () => post('PING');

/** Écoute les réponses de bridge.js (injecté par l'extension sur localhost). */
export function onExtensionStatus(cb: (s: ExtensionStatus) => void): () => void {
  const handler = (event: MessageEvent) => {
    if (event.source !== window || event.data?.source !== FROM_EXT) return;
    cb({
      connected: true,
      version: event.data.version ?? null,
      lastSyncedAt: event.data.syncedAt ?? null,
    });
  };
  window.addEventListener('message', handler);
  pingExtension();
  return () => window.removeEventListener('message', handler);
}
