import { ChangeEvent, useMemo, useState } from 'react';
import { Check, Code2, Copy, HelpCircle, ImageUp, Laptop, Moon, Smartphone, Star, Sun } from 'lucide-react';
import { ACCENTS, FONTS, TEMPLATES } from '../data/presets';
import { EmailFont, SignatureConfig, TemplateId } from '../types/signature';
import { compressImageFile, copyPlainString, copyRichSignature } from '../utils/clipboard';
import { generateSignatureHtml, generateSignaturePlainText, iconSrc } from '../utils/htmlGenerator';
import { Badge, Button, cn, Dialog, Field, Input, Section, Segmented, Select, Switch, Textarea } from './ui';

type Notify = (msg: string, action?: { label: string; run: () => void }) => void;

/* =====================================================================
 * Aperçu central : la signature en grand, dans une vraie fenêtre de mail
 * ===================================================================== */

export function Canvas({
  signature,
  onChange,
  onMakeDefault,
  notify,
}: {
  signature: SignatureConfig;
  onChange: (next: SignatureConfig) => void;
  onMakeDefault: () => void;
  notify: Notify;
}) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [mailTheme, setMailTheme] = useState<'light' | 'dark'>('light');
  const [view, setView] = useState<'preview' | 'html'>('preview');
  const [zoom, setZoom] = useState<'1' | '1.25' | '1.5'>('1.25');
  const [copied, setCopied] = useState<'rich' | 'html' | null>(null);
  const [help, setHelp] = useState(false);

  const html = useMemo(() => generateSignatureHtml(signature, { absoluteOrigin: window.location.origin }), [signature]);
  const template = TEMPLATES.find((t) => t.id === signature.template);
  const dark = mailTheme === 'dark';

  const copyRich = async () => {
    if (!(await copyRichSignature(html, generateSignaturePlainText(signature)))) return;
    setCopied('rich');
    setTimeout(() => setCopied(null), 1800);
    notify('Signature copiée, prête à coller.', { label: 'Où la coller ?', run: () => setHelp(true) });
  };

  const copyHtml = async () => {
    if (!(await copyPlainString(html))) return;
    setCopied('html');
    setTimeout(() => setCopied(null), 1800);
    notify('Code HTML copié.');
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Barre d'outils */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <input
            aria-label="Nom de la signature"
            value={signature.label}
            onChange={(e) => onChange({ ...signature, label: e.target.value })}
            className="min-w-0 rounded-ui-sm bg-transparent px-1.5 py-1 text-sm font-semibold text-strong hover:bg-hover focus:bg-surface-2 focus:outline-none"
            style={{ width: `${Math.max(6, signature.label.length + 2)}ch` }}
          />
          {signature.isDefault ? (
            <Badge tone="accent">
              <Star className="size-3 fill-current" /> Par défaut
            </Badge>
          ) : (
            <Button size="sm" variant="ghost" onClick={onMakeDefault}>
              <Star /> Mettre par défaut
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'preview', label: 'Aperçu' },
              { value: 'html', label: <><Code2 />HTML</> },
            ]}
          />
          {view === 'preview' && (
            <>
              <Segmented
                value={device}
                onChange={setDevice}
                options={[
                  { value: 'desktop', label: <Laptop />, title: 'Ordinateur' },
                  { value: 'mobile', label: <Smartphone />, title: 'Mobile' },
                ]}
              />
              <Segmented
                value={mailTheme}
                onChange={setMailTheme}
                options={[
                  { value: 'light', label: <Sun />, title: 'Boîte mail claire' },
                  { value: 'dark', label: <Moon />, title: 'Boîte mail sombre (simulation)' },
                ]}
              />
              <Select aria-label="Zoom" value={zoom} onChange={(e) => setZoom(e.target.value as typeof zoom)} className="w-20">
                <option value="1">100 %</option>
                <option value="1.25">125 %</option>
                <option value="1.5">150 %</option>
              </Select>
            </>
          )}
        </div>
      </div>

      {/* Scène */}
      <div className="canvas-dots min-h-0 flex-1 overflow-auto px-6 py-8">
        {view === 'preview' ? (
          <div className="mx-auto" style={{ zoom: Number(zoom), width: device === 'mobile' ? 380 : 680, maxWidth: '100%' }}>
            <div className={cn('overflow-hidden rounded-[14px] shadow-ui-pop', dark ? 'bg-[#1f1f22] ring-1 ring-white/10' : 'bg-white ring-1 ring-black/5')}>
              <div className={cn('flex items-center gap-1.5 border-b px-4 py-2.5', dark ? 'border-white/10' : 'border-black/[0.06]')}>
                <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                <span className="size-2.5 rounded-full bg-[#febc2e]" />
                <span className="size-2.5 rounded-full bg-[#28c840]" />
                <span className={cn('ml-3 text-[11px] font-medium', dark ? 'text-white/50' : 'text-black/40')}>Nouveau message</span>
              </div>
              <div className={cn('space-y-1.5 border-b px-5 py-3 text-[12px]', dark ? 'border-white/10 text-white/45' : 'border-black/[0.06] text-black/45')}>
                <div>
                  À&nbsp;&nbsp;<span className={dark ? 'text-white/85' : 'text-black/85'}>julien@prospect.io</span>
                </div>
                <div>
                  Objet&nbsp;&nbsp;<span className={dark ? 'text-white/85' : 'text-black/85'}>Suite à notre échange</span>
                </div>
              </div>
              <div className="px-5 py-5">
                <p className={cn('mb-6 text-[13px] leading-relaxed', dark ? 'text-white/80' : 'text-black/75')}>
                  Bonjour Julien,
                  <br />
                  <br />
                  Merci pour ce moment, je vous envoie la proposition dans la journée.
                  <br />
                  <br />
                  Bien à vous,
                </p>
                {/* En sombre, on simule l'inversion des couleurs que font Gmail et Outlook. */}
                <div className={cn('overflow-x-auto', dark && 'mail-dark')} dangerouslySetInnerHTML={{ __html: html }} />
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-muted">
              {template?.name} · {dark ? 'simulation du mode sombre de Gmail et Outlook' : 'rendu dans une boîte mail claire'}
            </p>
          </div>
        ) : (
          <pre className="mx-auto max-w-3xl overflow-auto rounded-ui-xl bg-surface p-5 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-body shadow-ui">{html}</pre>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line bg-surface px-5 py-3">
        <Button variant="primary" className="h-9 px-5" onClick={copyRich}>
          {copied === 'rich' ? <Check /> : <Copy />}
          {copied === 'rich' ? 'Copiée !' : 'Copier la signature'}
        </Button>
        <Button className="h-9" onClick={copyHtml}>
          {copied === 'html' ? <Check /> : <Code2 />}
          Copier le HTML
        </Button>
        <Button variant="ghost" className="h-9" onClick={() => setHelp(true)}>
          <HelpCircle />
          Comment l'installer ?
        </Button>
      </div>

      <InstallHelp open={help} onClose={() => setHelp(false)} />
    </div>
  );
}

const CLIENTS = {
  gmail: ['Cliquez sur « Copier la signature ».', 'Dans Gmail : ⚙️ Paramètres → Voir tous les paramètres.', 'Onglet Général → Signature → Créer.', 'Collez (⌘V / Ctrl+V), puis « Enregistrer les modifications » en bas de page.'],
  outlook: ['Cliquez sur « Copier la signature ».', 'Dans Outlook : ⚙️ Paramètres → Comptes → Signatures.', 'Créez une signature et collez (⌘V / Ctrl+V).', 'Choisissez-la pour les nouveaux messages, puis Enregistrer.'],
  apple: ['Cliquez sur « Copier la signature ».', 'Dans Mail : Réglages → Signatures → +.', 'Décochez « Toujours utiliser ma police par défaut ».', 'Collez (⌘V) dans la zone de droite.'],
};

function InstallHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [client, setClient] = useState<keyof typeof CLIENTS>('gmail');
  return (
    <Dialog open={open} onClose={onClose} title="Installer la signature">
      <Segmented
        full
        value={client}
        onChange={setClient}
        options={[
          { value: 'gmail', label: 'Gmail' },
          { value: 'outlook', label: 'Outlook' },
          { value: 'apple', label: 'Apple Mail' },
        ]}
      />
      <ol className="mt-5 flex flex-col gap-3">
        {CLIENTS[client].map((step, i) => (
          <li key={step} className="flex gap-3 text-[13px] text-body">
            <span className="grid size-5 shrink-0 place-items-center rounded-ui-pill bg-accent-soft text-[11px] font-semibold text-accent-ink">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <p className="mt-5 rounded-ui-lg bg-surface-2 px-3.5 py-3 text-xs text-muted">
        Avec l'extension Chrome, rien à coller : la bonne signature s'ajoute toute seule selon le destinataire.
      </p>
    </Dialog>
  );
}

/* =====================================================================
 * Inspecteur : tout ce qu'on règle, rangé en quatre onglets
 * ===================================================================== */

type Pane = 'template' | 'content' | 'style' | 'extras';

export function Inspector({ signature, onChange, notify }: { signature: SignatureConfig; onChange: (next: SignatureConfig) => void; notify: Notify }) {
  const [pane, setPane] = useState<Pane>('template');

  const set = <K extends keyof SignatureConfig>(key: K, value: SignatureConfig[K]) =>
    onChange({ ...signature, [key]: value, updatedAt: new Date().toISOString() });

  const text = (key: keyof SignatureConfig, label: string, placeholder = '', type = 'text') => (
    <Field label={label}>
      {(id) => <Input id={id} type={type} value={String(signature[key] ?? '')} placeholder={placeholder} onChange={(e) => set(key, e.target.value as never)} />}
    </Field>
  );

  const upload = (key: 'avatarUrl' | 'bannerImageUrl', max: number) => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      set(key, await compressImageFile(file, max));
      notify('Image importée et allégée.');
    } catch {
      notify("Impossible d'importer cette image.");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line p-3">
        <Segmented
          full
          value={pane}
          onChange={setPane}
          options={[
            { value: 'template', label: 'Modèle' },
            { value: 'content', label: 'Infos' },
            { value: 'style', label: 'Style' },
            { value: 'extras', label: 'Extras' },
          ]}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {pane === 'template' && <TemplatePicker signature={signature} onPick={(t) => set('template', t)} />}

        {pane === 'content' && (
          <>
            <Section title="Identité">
              <div className="flex flex-col gap-4">
                <ImageField label="Photo" round value={signature.avatarUrl} onUpload={upload('avatarUrl', 192)} onUrl={(v) => set('avatarUrl', v)} />
                {text('fullName', 'Nom complet', 'Prénom Nom')}
                <div className="grid grid-cols-2 gap-3">
                  {text('jobTitle', 'Poste')}
                  {text('company', 'Entreprise')}
                </div>
              </div>
            </Section>
            <Section title="Coordonnées">
              <div className="grid grid-cols-1 gap-4">
                {text('email', 'Email', 'vous@exemple.fr', 'email')}
                <div className="grid grid-cols-2 gap-3">
                  {text('phone', 'Téléphone', '+33 6 …', 'tel')}
                  {text('website', 'Site web', 'exemple.fr')}
                </div>
                {text('address', 'Adresse', 'Paris')}
              </div>
            </Section>
            <Section title="Bouton d'action" description="Un lien mis en avant, par exemple vers votre agenda.">
              <div className="grid grid-cols-2 gap-3">
                {text('ctaLabel', 'Texte', 'Réserver 20 min')}
                {text('ctaUrl', 'Lien', 'cal.com/vous')}
              </div>
            </Section>
          </>
        )}

        {pane === 'style' && (
          <>
            <Section title="Couleur d'accent">
              <div className="grid grid-cols-9 gap-2">
                {ACCENTS.map((a) => {
                  const active = signature.accentColor.toLowerCase() === a.hex.toLowerCase();
                  return (
                    <button
                      key={a.hex}
                      type="button"
                      title={a.name}
                      aria-label={a.name}
                      aria-pressed={active}
                      onClick={() => set('accentColor', a.hex)}
                      className={cn('grid aspect-square place-items-center rounded-ui-pill transition-transform hover:scale-110', active && 'ring-2 ring-[var(--ui-line-strong)] ring-offset-2 ring-offset-[var(--ui-surface)]')}
                      style={{ backgroundColor: a.hex }}
                    >
                      {active && <Check className="size-3.5 text-white" />}
                    </button>
                  );
                })}
                <label className="relative grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-ui-pill shadow-ui" title="Couleur libre">
                  <span className="size-full" style={{ background: 'conic-gradient(#f43f5e, #f59e0b, #84cc16, #06b6d4, #6366f1, #d946ef, #f43f5e)' }} />
                  <input type="color" value={signature.accentColor} onChange={(e) => set('accentColor', e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
                </label>
              </div>
              <p className="mt-3 font-mono text-[11px] text-muted uppercase">{signature.accentColor}</p>
            </Section>
            <Section
              title="Icônes"
              description="Pictos devant le téléphone, l'email, le site, et logos des réseaux."
              action={<Switch label="Afficher les icônes" checked={signature.showIcons !== false} onChange={(v) => set('showIcons', v)} />}
            >
              <div className="flex gap-2">
                {(['phone', 'mail', 'web', 'pin', 'linkedin', 'instagram', 'x', 'github'] as const).map((n) => (
                  <span key={n} className="grid size-8 place-items-center rounded-ui bg-surface-2">
                    <img src={iconSrc(n, signature.accentColor)} alt="" className={cn('size-4', signature.showIcons === false && 'opacity-30 grayscale')} />
                  </span>
                ))}
              </div>
            </Section>
            <Section title="Police" description="Polices sûres, présentes chez tous vos destinataires.">
              <div className="grid grid-cols-1 gap-1.5">
                {FONTS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => set('fontFamily', f.value as EmailFont)}
                    className={cn(
                      'flex items-center justify-between rounded-ui px-3 py-2 text-left transition-colors',
                      signature.fontFamily === f.value ? 'bg-accent-soft text-accent-ink' : 'text-ink hover:bg-hover'
                    )}
                  >
                    <span style={{ fontFamily: f.value }} className="text-[15px]">
                      {f.name}
                    </span>
                    {signature.fontFamily === f.value && <Check className="size-3.5" />}
                  </button>
                ))}
              </div>
            </Section>
          </>
        )}

        {pane === 'extras' && (
          <>
            <Section title="Réseaux sociaux">
              <div className="grid grid-cols-1 gap-3">
                {text('linkedin', 'LinkedIn', 'linkedin.com/in/…')}
                {text('instagram', 'Instagram', 'instagram.com/…')}
                {text('x', 'X', 'x.com/…')}
                {text('github', 'GitHub', 'github.com/…')}
              </div>
            </Section>
            <Section
              title="Bannière"
              description="Une image cliquable sous la signature."
              action={<Switch label="Afficher la bannière" checked={signature.bannerEnabled} onChange={(v) => set('bannerEnabled', v)} />}
            >
              {signature.bannerEnabled ? (
                <div className="flex flex-col gap-4">
                  <ImageField label="Image" value={signature.bannerImageUrl} onUpload={upload('bannerImageUrl', 920)} onUrl={(v) => set('bannerImageUrl', v)} />
                  {text('bannerCaption', 'Légende', 'Notre nouvelle étude →')}
                  {text('bannerLinkUrl', 'Lien', 'exemple.fr/campagne')}
                </div>
              ) : (
                <p className="text-xs text-faint">Désactivée.</p>
              )}
            </Section>
            <Section title="Mention légale">
              <Textarea aria-label="Mention légale" value={signature.disclaimer} onChange={(e) => set('disclaimer', e.target.value)} placeholder="Optionnel" />
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

function ImageField({ label, value, onUpload, onUrl, round }: { label: string; value: string; onUpload: (e: ChangeEvent<HTMLInputElement>) => void; onUrl: (v: string) => void; round?: boolean }) {
  const isData = value.startsWith('data:');
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-body">{label}</span>
      <div className="flex items-center gap-3">
        <div className={cn('grid shrink-0 place-items-center overflow-hidden bg-surface-2 shadow-ui', round ? 'size-12 rounded-ui-pill' : 'h-12 w-20 rounded-ui')}>
          {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImageUp className="size-4 text-faint" />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Input value={isData ? '' : value} placeholder={isData ? 'Image importée' : 'https://… (lien public)'} onChange={(e) => onUrl(e.target.value)} aria-label={`URL ${label}`} />
          <div className="flex gap-1.5">
            <label className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-ui bg-surface px-2.5 text-xs font-medium text-ink shadow-ui hover:bg-surface-2">
              <ImageUp className="size-3.5" />
              Importer
              <input type="file" accept="image/*" className="hidden" onChange={onUpload} />
            </label>
            {value && (
              <Button size="sm" variant="ghost" onClick={() => onUrl('')}>
                Retirer
              </Button>
            )}
          </div>
        </div>
      </div>
      {isData && <p className="text-[11px] text-muted">Pour Gmail, un lien public (https://…) s'affiche mieux chez vos destinataires.</p>}
    </div>
  );
}

function TemplatePicker({ signature, onPick }: { signature: SignatureConfig; onPick: (t: TemplateId) => void }) {
  const origin = window.location.origin;
  const thumbs = useMemo(
    () => TEMPLATES.map((t) => ({ ...t, html: generateSignatureHtml({ ...signature, template: t.id, bannerEnabled: false, disclaimer: '' }, { absoluteOrigin: origin }) })),
    // Les vignettes ignorent la bannière et la mention légale.
    [signature.fullName, signature.jobTitle, signature.company, signature.avatarUrl, signature.accentColor, signature.fontFamily, signature.email, signature.phone, signature.website, signature.address, signature.ctaLabel, signature.ctaUrl, signature.linkedin, signature.instagram, signature.x, signature.github, signature.showIcons]
  );

  return (
    <div className="grid grid-cols-2 gap-3 p-4">
      {thumbs.map((t) => {
        const active = signature.template === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onPick(t.id)}
            aria-pressed={active}
            className={cn(
              'group flex flex-col overflow-hidden rounded-ui-lg bg-surface text-left transition-all duration-150',
              active ? 'shadow-[0_0_0_2px_var(--ui-accent)]' : 'shadow-ui hover:-translate-y-0.5 hover:shadow-ui-pop'
            )}
          >
            {/* Toujours sur papier blanc : c'est le fond d'un email. */}
            <div className="relative h-28 overflow-hidden bg-white">
              <div aria-hidden className="pointer-events-none absolute top-3 left-3 w-[460px] origin-top-left scale-[0.34]" dangerouslySetInnerHTML={{ __html: t.html }} />
            </div>
            <div className="flex items-center justify-between gap-1 border-t border-line px-2.5 py-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-ink">{t.name}</div>
                <div className="truncate text-[11px] text-muted">{t.hint}</div>
              </div>
              {active && <Check className="size-3.5 shrink-0 text-accent" />}
            </div>
          </button>
        );
      })}
    </div>
  );
}
