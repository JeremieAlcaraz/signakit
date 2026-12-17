import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Moon, Plus, Star, Sun, Trash2 } from 'lucide-react';
import { Canvas, Inspector } from './components/Editor';
import { Extension } from './components/Extension';
import { Rules } from './components/Rules';
import { Badge, Button, cn, Segmented } from './components/ui';
import { createSignature, INITIAL_RULES, INITIAL_SIGNATURES, newId, TEMPLATES } from './data/presets';
import { ExtensionStatus, RecipientRule, SignatureConfig } from './types/signature';
import { buildSyncPayload, onExtensionStatus, pingExtension, syncToExtension } from './utils/extensionBridge';

type Tab = 'editor' | 'rules' | 'extension';
type Toast = { msg: string; action?: { label: string; run: () => void } };

const KEY = 'signakit_v2';

function load(): { signatures: SignatureConfig[]; rules: RecipientRule[] } {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (data && Array.isArray(data.signatures) && data.signatures.length) return data;
  } catch {
    /* état neuf */
  }
  return { signatures: INITIAL_SIGNATURES, rules: INITIAL_RULES };
}

export default function App() {
  const [initial] = useState(load);
  const [tab, setTab] = useState<Tab>('editor');
  const [signatures, setSignatures] = useState(initial.signatures);
  const [rules, setRules] = useState(initial.rules);
  const [selectedId, setSelectedId] = useState(initial.signatures[0].id);
  const [status, setStatus] = useState<ExtensionStatus>({ connected: false, version: null, lastSyncedAt: null });
  const [toast, setToast] = useState<Toast | null>(null);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  const timer = useRef<number>(0);

  const notify = useCallback((msg: string, action?: Toast['action']) => {
    setToast({ msg, action });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), action ? 5000 : 2600);
  }, []);

  const selected = signatures.find((s) => s.id === selectedId) ?? signatures[0];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('signakit_theme', theme);
  }, [theme]);

  // Sauvegarde locale + synchro (regroupée) vers l'extension
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ signatures, rules }));
    const t = window.setTimeout(() => syncToExtension(buildSyncPayload(signatures, rules)), 400);
    return () => window.clearTimeout(t);
  }, [signatures, rules]);

  useEffect(() => onExtensionStatus(setStatus), []);

  // L'extension vient d'apparaître (installation à chaud) : on lui envoie tout de suite les signatures.
  useEffect(() => {
    if (status.connected) syncToExtension(buildSyncPayload(signatures, rules));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.connected]);

  const update = (next: SignatureConfig) => setSignatures((all) => all.map((s) => (s.id === next.id ? next : s)));

  const add = () => {
    const s = createSignature(signatures.length + 1);
    setSignatures((all) => [...all, s]);
    setSelectedId(s.id);
    setTab('editor');
  };

  const duplicate = (src: SignatureConfig) => {
    const s = { ...src, id: newId('sig'), label: `${src.label} (copie)`, isDefault: false };
    setSignatures((all) => [...all, s]);
    setSelectedId(s.id);
  };

  const remove = (id: string) => {
    if (signatures.length <= 1) return;
    const before = { signatures, rules, selectedId };
    const gone = signatures.find((s) => s.id === id);
    const rest = signatures.filter((s) => s.id !== id);
    if (!rest.some((s) => s.isDefault)) rest[0] = { ...rest[0], isDefault: true };
    setSignatures(rest);
    setRules((all) => all.map((r) => (r.signatureId === id ? { ...r, signatureId: rest[0].id } : r)));
    if (selectedId === id) setSelectedId(rest[0].id);
    notify(`« ${gone?.label} » supprimée.`, {
      label: 'Annuler',
      run: () => {
        setSignatures(before.signatures);
        setRules(before.rules);
        setSelectedId(before.selectedId);
      },
    });
  };

  const makeDefault = (id: string) => setSignatures((all) => all.map((s) => ({ ...s, isDefault: s.id === id })));

  return (
    <div className="flex h-dvh flex-col">
      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4">
        <div className="flex w-56 items-center gap-2.5">
          <div className="grid size-7 place-items-center rounded-ui bg-strong text-[13px] font-bold text-canvas">S</div>
          <span className="text-sm font-semibold text-strong">Signakit</span>
        </div>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'editor', label: 'Signatures' },
            { value: 'rules', label: 'Règles' },
            { value: 'extension', label: 'Extension' },
          ]}
        />
        <div className="flex w-56 items-center justify-end gap-2">
          <button type="button" onClick={() => setTab('extension')} className="hidden sm:block" title="État de l'extension Chrome">
            {status.connected ? <Badge tone="green">● Extension active</Badge> : <Badge tone="accent">+ Installer l'extension</Badge>}
          </button>
          <Button size="icon" variant="ghost" aria-label="Changer de thème" title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      {tab === 'editor' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:grid xl:grid-cols-[232px_minmax(0,1fr)_380px] xl:overflow-hidden">
          {/* Liste des signatures */}
          <aside className="flex shrink-0 flex-col border-b border-line bg-surface xl:min-h-0 xl:border-r xl:border-b-0">
            <div className="px-4 pt-4 pb-2 text-[11px] font-medium tracking-wide text-muted uppercase">Mes signatures</div>
            <ul className="flex flex-col gap-0.5 px-2 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
              {signatures.map((s) => {
                const active = s.id === selected.id;
                return (
                  <li key={s.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => setSelectedId(s.id)}
                      className={cn('flex w-full items-center gap-2.5 rounded-ui px-2.5 py-2 text-left transition-colors', active ? 'bg-accent-soft' : 'hover:bg-hover')}
                    >
                      <span className="size-6 shrink-0 rounded-ui-pill ring-1 ring-line-strong" style={{ background: `linear-gradient(135deg, ${s.accentColor}, ${s.accentColor}99)` }} />
                      <span className="min-w-0 flex-1">
                        <span className={cn('flex items-center gap-1 truncate text-[13px] font-medium', active ? 'text-accent-ink' : 'text-ink')}>
                          {s.label || 'Sans nom'}
                          {s.isDefault && <Star className="size-3 shrink-0 fill-current opacity-60" />}
                        </span>
                        <span className="block truncate text-[11px] text-muted">{TEMPLATES.find((t) => t.id === s.template)?.name}</span>
                      </span>
                    </button>
                    <div className="absolute top-1/2 right-1.5 hidden -translate-y-1/2 gap-0.5 rounded-ui bg-surface p-0.5 shadow-ui group-focus-within:flex group-hover:flex">
                      {!s.isDefault && (
                        <Button size="icon" variant="ghost" className="size-6" aria-label="Mettre par défaut" title="Mettre par défaut" onClick={() => makeDefault(s.id)}>
                          <Star />
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" className="size-6" aria-label="Dupliquer" title="Dupliquer" onClick={() => duplicate(s)}>
                        <Copy />
                      </Button>
                      {signatures.length > 1 && (
                        <Button size="icon" variant="danger" className="size-6" aria-label="Supprimer" title="Supprimer" onClick={() => remove(s.id)}>
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="p-3">
              <Button className="w-full" onClick={add}>
                <Plus />
                Nouvelle signature
              </Button>
            </div>
          </aside>

          <main className="h-[75vh] shrink-0 xl:h-auto xl:min-h-0">
            <Canvas signature={selected} onChange={update} onMakeDefault={() => makeDefault(selected.id)} notify={notify} />
          </main>

          <aside className="shrink-0 border-t border-line bg-surface xl:min-h-0 xl:border-t-0 xl:border-l">
            <Inspector key={selected.id} signature={selected} onChange={update} notify={notify} />
          </aside>
        </div>
      ) : (
        <main className="min-h-0 flex-1 overflow-y-auto p-6">
          {tab === 'rules' && <Rules rules={rules} signatures={signatures} onChange={setRules} notify={notify} />}
          {tab === 'extension' && (
            <Extension
              status={status}
              onSync={() => {
                pingExtension();
                syncToExtension(buildSyncPayload(signatures, rules));
                notify(status.connected ? 'Synchronisé.' : "Signal envoyé. L'extension est-elle chargée ?");
              }}
              signatures={signatures}
              rules={rules}
              onImport={(d) => {
                setSignatures(d.signatures);
                setRules(d.rules);
                setSelectedId(d.signatures[0].id);
              }}
              notify={notify}
            />
          )}
        </main>
      )}

      {toast && (
        <div role="status" className={`fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-ui-lg bg-strong py-2 pl-3.5 ${toast.action ? "pr-2" : "pr-3.5"} text-xs font-medium text-canvas shadow-ui-pop`}>
          {toast.msg}
          {toast.action && (
            <button
              type="button"
              className="rounded-ui-sm bg-canvas/15 px-2 py-1 font-semibold hover:bg-canvas/25"
              onClick={() => {
                toast.action?.run();
                setToast(null);
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
