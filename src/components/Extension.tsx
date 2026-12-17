import { ChangeEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, FolderOpen, Mail, Puzzle, RefreshCw, Upload } from 'lucide-react';
import { ExtensionStatus, RecipientRule, SignatureConfig } from '../types/signature';
import { Badge, Button, Card, CardHeader, cn } from './ui';

interface Props {
  status: ExtensionStatus;
  onSync: () => void;
  signatures: SignatureConfig[];
  rules: RecipientRule[];
  onImport: (data: { signatures: SignatureConfig[]; rules: RecipientRule[] }) => void;
  notify: (msg: string) => void;
}

export function Extension({ status, onSync, signatures, rules, onImport, notify }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ signatures, rules }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'signakit-sauvegarde.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.signatures) || !data.signatures.length) throw new Error();
      onImport({ signatures: data.signatures, rules: Array.isArray(data.rules) ? data.rules : [] });
      notify('Sauvegarde importée.');
    } catch {
      notify('Fichier de sauvegarde invalide.');
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {status.connected ? (
        <Card className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-ui-pill bg-green-bg text-green-ink">
              <Check className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">L'extension est prête</p>
              <p className="text-xs text-muted">Écrivez un mail : la signature s'ajoute selon le destinataire.</p>
            </div>
          </div>
          <Button variant="primary" onClick={() => window.open('https://mail.google.com/mail/u/0/#inbox?compose=new', '_blank')}>
            <Mail />
            Essayer dans Gmail
          </Button>
        </Card>
      ) : (
        <Install notify={notify} />
      )}
      {status.connected && (
        <Card>
        <CardHeader
          title="Extension Chrome"
          description="Injecte la signature dans Gmail et Outlook Web."
          action={<Badge tone="green">● Connectée {status.version && `v${status.version}`}</Badge>}
        />
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <p className="text-xs text-muted">
            {status.lastSyncedAt ? `Dernière synchro : ${new Date(status.lastSyncedAt).toLocaleTimeString('fr-FR')}` : 'Pas encore synchronisée.'}
          </p>
          <Button onClick={onSync}>
            <RefreshCw />
            Synchroniser
          </Button>
        </div>
      </Card>
      )}

      <Card>
        <CardHeader title="Sauvegarde" description="Vos signatures restent dans ce navigateur. Exportez-les pour les garder." />
        <div className="flex gap-2 p-5">
          <Button onClick={exportBackup}>
            <Download />
            Exporter
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Upload />
            Importer
          </Button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importBackup} />
        </div>
      </Card>
    </div>
  );
}

async function helper(action: string): Promise<boolean> {
  try {
    const res = await fetch(`/__signakit/${action}`, { method: 'POST' });
    return res.ok && (await res.json()).ok;
  } catch {
    return false;
  }
}

function Install({ notify }: { notify: (msg: string) => void }) {
  const [path, setPath] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    fetch('/__signakit/info')
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => info?.path && setPath(info.path))
      .catch(() => {});
  }, []);

  const copy = async (text: string, msg: string) => {
    await navigator.clipboard.writeText(text);
    notify(msg);
  };

  const openChrome = async () => {
    if (!(await helper('open-chrome'))) copy('chrome://extensions', 'Adresse copiée : collez-la dans un nouvel onglet Chrome.');
  };
  const reveal = async () => {
    if (!(await helper('reveal')) && path) copy(path, 'Chemin du dossier copié.');
  };

  const start = async () => {
    setStarted(true);
    await reveal();
    await openChrome();
  };

  return (
    <Card>
      <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-ui-lg bg-accent-soft text-accent-ink">
            <Puzzle className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Installer l'extension</p>
            <p className="text-xs text-muted">Trois gestes, une seule fois. On ouvre tout pour vous.</p>
          </div>
        </div>
        <Button variant="primary" onClick={start}>
          {started ? 'Tout rouvrir' : "Lancer l'installation"}
        </Button>
      </div>

      <ol className="flex flex-col">
        <Step n={1} title="Chrome s'ouvre sur la page des extensions">
          <Button size="sm" variant="ghost" onClick={openChrome}>Ouvrir</Button>
          <Button size="sm" variant="ghost" onClick={() => copy('chrome://extensions', 'Adresse copiée.')}>
            <Copy />
            Copier l'adresse
          </Button>
        </Step>
        <Step n={2} title="Activez « Mode développeur », en haut à droite de la page">
          <span className="inline-flex items-center gap-2 rounded-ui-pill border border-line px-2.5 py-1 text-[11px] text-muted">
            Mode développeur
            <span className="flex h-3.5 w-6 items-center justify-end rounded-ui-pill bg-accent p-0.5">
              <span className="size-2.5 rounded-ui-pill bg-white" />
            </span>
          </span>
        </Step>
        <Step
          n={3}
          title="Glissez le dossier chrome-extension, sélectionné dans le Finder, sur la page"
          hint={<>Ou : « Charger l'extension non empaquetée », puis <Kbd>⌘</Kbd><Kbd>⇧</Kbd><Kbd>G</Kbd>, collez le chemin et validez.</>}
        >
          <Button size="sm" variant="ghost" onClick={reveal}>
            <FolderOpen />
            Montrer le dossier
          </Button>
          {path && (
            <Button size="sm" variant="ghost" onClick={() => copy(path, 'Chemin copié.')}>
              <Copy />
              Copier le chemin
            </Button>
          )}
        </Step>
      </ol>

      <div className="flex items-center gap-2.5 rounded-b-ui-xl border-t border-line bg-surface-2 px-5 py-3 text-xs text-muted">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-ui-pill bg-accent opacity-60" />
          <span className="relative inline-flex size-2 rounded-ui-pill bg-accent" />
        </span>
        En attente de l'extension… Ce studio passera au vert tout seul.
      </div>
    </Card>
  );
}

function Step({ n, title, hint, children }: { n: number; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <li className={cn('flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between', n > 1 && 'border-t border-line')}>
      <div className="flex gap-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-ui-pill bg-surface-2 text-[11px] font-semibold text-ink ring-1 ring-line">{n}</span>
        <div className="pt-0.5">
          <p className="text-[13px] font-medium text-ink">{title}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 pl-9 sm:pl-0">{children}</div>
    </li>
  );
}

const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="mx-0.5 rounded-ui-sm border border-line bg-surface px-1 font-sans text-[10px] text-ink">{children}</kbd>
);
