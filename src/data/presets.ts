import { EmailFont, RecipientRule, SignatureConfig, TemplateId } from '../types/signature';

export const SAMPLE_AVATAR = '/samples/avatar.jpg';
export const SAMPLE_BANNER = '/samples/banner.jpg';

export const TEMPLATES: Array<{ id: TemplateId; name: string; hint: string }> = [
  { id: 'classic', name: 'Classique', hint: 'Photo, filet de couleur' },
  { id: 'minimal', name: 'Minimal', hint: 'Texte seul, discret' },
  { id: 'card', name: 'Carte', hint: 'Encadré net' },
  { id: 'aurora', name: 'Aurore', hint: 'Bandeau dégradé' },
  { id: 'pastel', name: 'Pastel', hint: 'Fond teinté, tout doux' },
  { id: 'midnight', name: 'Minuit', hint: 'Carte sombre, accent lumineux' },
  { id: 'poster', name: 'Affiche', hint: 'Grand nom, typographie forte' },
  { id: 'ticket', name: 'Ticket', hint: 'Billet pointillé' },
  { id: 'script', name: 'Plume', hint: 'Nom manuscrit, élégant' },
  { id: 'sunset', name: 'Couchant', hint: 'Photo cerclée, pastilles' },
];

export const ACCENTS: Array<{ name: string; hex: string }> = [
  { name: 'Bleu', hex: '#2F7BE6' },
  { name: 'Encre', hex: '#18181B' },
  { name: 'Violet', hex: '#7C3AED' },
  { name: 'Rose', hex: '#E11D74' },
  { name: 'Corail', hex: '#F2643D' },
  { name: 'Ambre', hex: '#D97706' },
  { name: 'Émeraude', hex: '#059669' },
  { name: 'Lagon', hex: '#0891B2' },
];

export const FONTS: Array<{ name: string; value: EmailFont }> = [
  { name: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { name: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { name: 'Trebuchet', value: 'Trebuchet MS, Helvetica, sans-serif' },
  { name: 'Georgia', value: 'Georgia, Times New Roman, serif' },
  { name: 'Courier', value: 'Courier New, Courier, monospace' },
];

const now = () => new Date().toISOString();
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const base: Omit<SignatureConfig, 'id' | 'label' | 'isDefault' | 'template' | 'accentColor'> = {
  fontFamily: 'Arial, Helvetica, sans-serif',
  showIcons: true,
  fullName: 'Claire Moreau',
  jobTitle: 'Directrice Produit',
  company: 'Atelier Nord',
  avatarUrl: SAMPLE_AVATAR,
  email: 'claire@ateliernord.fr',
  phone: '+33 6 42 18 90 34',
  website: 'ateliernord.fr',
  address: '',
  ctaLabel: '',
  ctaUrl: '',
  linkedin: 'linkedin.com/in/claire-moreau',
  instagram: '',
  x: '',
  github: '',
  bannerEnabled: false,
  bannerImageUrl: '',
  bannerLinkUrl: '',
  bannerCaption: '',
  disclaimer: '',
  updatedAt: now(),
};

export const INITIAL_SIGNATURES: SignatureConfig[] = [
  {
    ...base,
    id: 'sig-externe',
    label: 'Externe',
    isDefault: true,
    template: 'aurora',
    accentColor: '#7C3AED',
    ctaLabel: 'Réserver 20 min',
    ctaUrl: 'cal.com/claire-moreau',
    bannerEnabled: true,
    bannerImageUrl: SAMPLE_BANNER,
    bannerLinkUrl: 'ateliernord.fr/etude-2026',
    bannerCaption: 'Étude Produit 2026 · Lire le rapport →',
  },
  {
    ...base,
    id: 'sig-interne',
    label: 'Interne',
    isDefault: false,
    template: 'minimal',
    accentColor: '#18181B',
    avatarUrl: '',
    linkedin: '',
  },
  {
    ...base,
    id: 'sig-vip',
    label: 'Clients VIP',
    isDefault: false,
    template: 'script',
    accentColor: '#E11D74',
    fontFamily: 'Georgia, Times New Roman, serif',
    address: 'Paris · Lyon',
    ctaLabel: 'Planifier une démo',
    ctaUrl: 'cal.com/claire-moreau/vip',
  },
];

export const INITIAL_RULES: RecipientRule[] = [
  { id: 'rule-interne', name: 'Collègues', matchType: 'domain', pattern: 'ateliernord.fr', signatureId: 'sig-interne', enabled: true },
  { id: 'rule-vip', name: 'Comptes clés', matchType: 'domain', pattern: 'client-vip.fr', signatureId: 'sig-vip', enabled: true },
];

export function createSignature(index: number): SignatureConfig {
  return {
    ...base,
    id: newId('sig'),
    label: `Signature ${index}`,
    isDefault: false,
    template: 'classic',
    accentColor: '#2F7BE6',
    updatedAt: now(),
  };
}
