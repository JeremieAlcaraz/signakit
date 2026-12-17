import { FormEvent, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { newId } from '../data/presets';
import { RecipientRule, RuleMatchType, SignatureConfig } from '../types/signature';
import { resolveSignatureForRecipients } from '../utils/ruleMatcher';
import { Badge, Button, Card, CardHeader, Field, Input, Select, Switch } from './ui';

const MATCH_LABELS: Record<RuleMatchType, string> = {
  domain: 'Domaine',
  exact: 'Adresse exacte',
  contains: 'Contient',
};

interface Props {
  rules: RecipientRule[];
  signatures: SignatureConfig[];
  onChange: (rules: RecipientRule[]) => void;
  notify: (msg: string) => void;
}

export function Rules({ rules, signatures, onChange, notify }: Props) {
  const [matchType, setMatchType] = useState<RuleMatchType>('domain');
  const [pattern, setPattern] = useState('');
  const [signatureId, setSignatureId] = useState(signatures[0]?.id ?? '');
  const [test, setTest] = useState('sophie@ateliernord.fr');

  const result = useMemo(() => resolveSignatureForRecipients(test, signatures, rules), [test, signatures, rules]);
  const labelOf = (id: string) => signatures.find((s) => s.id === id)?.label ?? '—';

  const add = (e: FormEvent) => {
    e.preventDefault();
    const p = pattern.trim();
    if (!p) return;
    onChange([...rules, { id: newId('rule'), name: p, matchType, pattern: p, signatureId: signatureId || signatures[0].id, enabled: true }]);
    setPattern('');
    notify('Règle ajoutée.');
  };

  const move = (i: number, dir: -1 | 1) => {
    const next = [...rules];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  const patch = (id: string, p: Partial<RecipientRule>) => onChange(rules.map((r) => (r.id === id ? { ...r, ...p } : r)));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Card>
        <CardHeader title="Tester un destinataire" description="La première règle qui correspond l'emporte, sinon la signature par défaut." />
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <Input value={test} onChange={(e) => setTest(e.target.value)} placeholder="paul@client.fr" className="sm:max-w-72" />
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
            <Badge tone={result.matchedRule ? 'accent' : 'neutral'}>{result.signature?.label}</Badge>
            <span className="truncate">{result.reason}</span>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Règles" description={`${rules.filter((r) => r.enabled).length} active(s), évaluées de haut en bas.`} />
        {rules.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-muted">Aucune règle : la signature par défaut sera toujours utilisée.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rules.map((r, i) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <Switch label="Activer la règle" checked={r.enabled} onChange={(v) => patch(r.id, { enabled: v })} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-ink">
                    <span className="text-muted">{MATCH_LABELS[r.matchType]}</span> {r.pattern}
                  </div>
                </div>
                <Select value={r.signatureId} onChange={(e) => patch(r.id, { signatureId: e.target.value })} className="w-40">
                  {signatures.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
                <div className="flex">
                  <Button size="icon" variant="ghost" aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label="Descendre" disabled={i === rules.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown />
                  </Button>
                  <Button size="icon" variant="danger" aria-label="Supprimer" onClick={() => onChange(rules.filter((x) => x.id !== r.id))}>
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={add} className="grid grid-cols-1 items-end gap-3 border-t border-line bg-canvas/60 px-5 py-4 sm:grid-cols-[140px_1fr_160px_auto]">
          <Field label="Type">
            {(id) => (
              <Select id={id} value={matchType} onChange={(e) => setMatchType(e.target.value as RuleMatchType)}>
                {Object.entries(MATCH_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Valeur">
            {(id) => <Input id={id} value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder={matchType === 'domain' ? 'client.fr' : 'paul@client.fr'} />}
          </Field>
          <Field label="Signature">
            {(id) => (
              <Select id={id} value={signatureId} onChange={(e) => setSignatureId(e.target.value)}>
                {signatures.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" variant="primary">
            <Plus />
            Ajouter
          </Button>
        </form>
      </Card>
      <p className="text-center text-[11px] text-faint">Signature par défaut : {labelOf(signatures.find((s) => s.isDefault)?.id ?? '')}</p>
    </div>
  );
}
