import { RecipientRule, SignatureConfig } from '../types/signature';

export interface RuleResolutionResult {
  signature: SignatureConfig;
  matchedRule: RecipientRule | null;
  matchedRecipient: string | null;
  reason: string;
}

/**
 * Extrait toutes les adresses email valides d'une chaîne de destinataires
 * (ex: "Paul <paul@ateliernord.fr>, marie@client-vip.fr").
 */
export function extractEmails(rawInput: string): string[] {
  const matches = rawInput.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.toLowerCase().trim())));
}

export function matchesRecipientRule(email: string, rule: RecipientRule): boolean {
  if (!rule.enabled) return false;
  const cleanPattern = rule.pattern.trim().toLowerCase();
  if (!cleanPattern) return false;

  const cleanEmail = email.trim().toLowerCase();
  const domain = cleanEmail.split('@')[1] || '';

  if (rule.matchType === 'exact') {
    return cleanEmail === cleanPattern;
  }

  if (rule.matchType === 'domain') {
    const normalizedDomain = cleanPattern.replace(/^@/, '');
    return domain === normalizedDomain || domain.endsWith(`.${normalizedDomain}`);
  }

  // contains
  return cleanEmail.includes(cleanPattern);
}

/**
 * Évalue la liste de règles par ordre de priorité sur la liste de destinataires.
 * Retourne la signature correspondante ou la signature par défaut.
 */
export function resolveSignatureForRecipients(
  recipientsInput: string | string[],
  signatures: SignatureConfig[],
  rules: RecipientRule[]
): RuleResolutionResult {
  const fallback = signatures.find((s) => s.isDefault) || signatures[0];
  const emails = Array.isArray(recipientsInput)
    ? recipientsInput.flatMap((item) => extractEmails(item))
    : extractEmails(recipientsInput);

  if (emails.length === 0) {
    return {
      signature: fallback,
      matchedRule: null,
      matchedRecipient: null,
      reason: 'Aucun destinataire saisi — signature par défaut appliquée',
    };
  }

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const targetSig = signatures.find((s) => s.id === rule.signatureId);
    if (!targetSig) continue;

    for (const email of emails) {
      if (matchesRecipientRule(email, rule)) {
        return {
          signature: targetSig,
          matchedRule: rule,
          matchedRecipient: email,
          reason: `Règle « ${rule.name} » déclenchée sur ${email}`,
        };
      }
    }
  }

  return {
    signature: fallback,
    matchedRule: null,
    matchedRecipient: emails[0],
    reason: `Aucune règle spécifique pour ${emails[0]} — signature par défaut appliquée`,
  };
}
