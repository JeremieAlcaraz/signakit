export type TemplateId =
  | 'classic'
  | 'minimal'
  | 'card'
  | 'aurora'
  | 'pastel'
  | 'midnight'
  | 'poster'
  | 'ticket'
  | 'script'
  | 'sunset';

export type EmailFont =
  | 'Arial, Helvetica, sans-serif'
  | 'Verdana, Geneva, sans-serif'
  | 'Georgia, Times New Roman, serif'
  | 'Trebuchet MS, Helvetica, sans-serif'
  | 'Courier New, Courier, monospace';

export type RuleMatchType = 'domain' | 'exact' | 'contains';

export interface SignatureConfig {
  id: string;
  label: string;
  isDefault: boolean;
  template: TemplateId;
  accentColor: string;
  fontFamily: EmailFont;
  /** Icônes devant les coordonnées et pour les réseaux (par défaut : oui). */
  showIcons?: boolean;

  fullName: string;
  jobTitle: string;
  company: string;
  avatarUrl: string;

  email: string;
  phone: string;
  website: string;
  address: string;
  ctaLabel: string;
  ctaUrl: string;

  linkedin: string;
  instagram: string;
  x: string;
  github: string;

  bannerEnabled: boolean;
  bannerImageUrl: string;
  bannerLinkUrl: string;
  bannerCaption: string;

  disclaimer: string;
  updatedAt: string;
}

export interface RecipientRule {
  id: string;
  name: string;
  matchType: RuleMatchType;
  pattern: string;
  signatureId: string;
  enabled: boolean;
}

/** Ce que l'extension reçoit : uniquement du HTML prêt à injecter et les règles. */
export interface ExtensionSyncPayload {
  version: 2;
  syncedAt: string;
  signatures: Array<{ id: string; label: string; isDefault: boolean; html: string }>;
  rules: RecipientRule[];
}

export interface ExtensionStatus {
  connected: boolean;
  version: string | null;
  lastSyncedAt: string | null;
}
