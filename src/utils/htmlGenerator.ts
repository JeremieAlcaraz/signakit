import { SignatureConfig } from '../types/signature';

/*
 * Signatures compatibles webmails : tableaux, styles en ligne, images PNG hébergées.
 *
 * Règles de design communes
 * - Composition en colonnes : identité / coordonnées / pied (bouton + réseaux).
 * - Coordonnées en grille 2 colonnes (blocs inline-block) qui se replient sur mobile.
 * - Réseaux regroupés dans une seule pastille, jamais une icône isolée.
 * - Échelle typo : nom 17–20 (affiche 30), texte 13, méta 12, surtitre 10.5 capitales espacées.
 * - Largeur fluide : 100 % jusqu'à 480 px. Boutons « bulletproof » pour Outlook.
 * - Icônes PNG teintées (Gmail et Outlook ignorent le SVG). Initiales quand il n'y a pas de photo.
 */

const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const href = (raw: string) => {
  const v = raw.trim();
  if (!v) return '';
  return /^(https?:\/\/|mailto:|tel:)/i.test(v) ? v : `https://${v}`;
};

const display = (raw: string) => raw.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');

/** 0612345678 → 06 12 34 56 78 ; +33612345678 → +33 6 12 34 56 78 ; sinon inchangé. */
export function formatPhone(raw: string) {
  const v = raw.trim();
  const digits = v.replace(/[^\d+]/g, '');
  if (/^0\d{9}$/.test(digits)) return digits.replace(/(\d{2})(?=\d)/g, '$1 ');
  if (/^\+33\d{9}$/.test(digits)) return `+33 ${digits[3]} ${digits.slice(4).replace(/(\d{2})(?=\d)/g, '$1 ')}`;
  return v;
}

function asset(url: string, origin?: string) {
  const v = url.trim();
  if (!v || v.startsWith('data:') || /^https?:\/\//i.test(v)) return v;
  return v.startsWith('/') && origin ? `${origin.replace(/\/+$/, '')}${v}` : v;
}

/* ---------- couleurs ---------- */

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('').toUpperCase();

/** Mélange avec du blanc (t = 0 → couleur, t = 1 → blanc). */
export const tint = (hex: string, t: number) => {
  const [r, g, b] = rgb(hex);
  return toHex(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t);
};
/** Mélange avec du noir. */
export const shade = (hex: string, t: number) => {
  const [r, g, b] = rgb(hex);
  return toHex(r * (1 - t), g * (1 - t), b * (1 - t));
};
/** Fait tourner la teinte, pour la deuxième couleur d'un dégradé. */
export function hueShift(hex: string, deg: number) {
  const [r, g, b] = rgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  h = (h * 60 + deg + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return toHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
}

/** Deuxième couleur d'un dégradé, du côté le plus sombre pour garder un texte blanc lisible. */
function partner(hex: string, deg: number) {
  const lum = (h: string) => {
    const [r, g, b] = rgb(h);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = hueShift(hex, deg);
  const b = hueShift(hex, -deg);
  return lum(a) <= lum(b) ? a : b;
}

const INK = '#0A0A0B';
const BODY = '#3F3F46';
const MUTED = '#71717A';
const FAINT = '#A1A1AA';
const LINE = '#E4E4E7';

/* ---------- icônes ---------- */

type IconName = 'phone' | 'mail' | 'web' | 'pin' | 'linkedin' | 'instagram' | 'x' | 'github';

const ICON_FILE: Record<IconName, string> = {
  phone: 'phone',
  mail: 'new-post',
  web: 'globe',
  pin: 'marker',
  linkedin: 'linkedin',
  instagram: 'instagram-new',
  x: 'twitterx',
  github: 'github',
};

/** Icône PNG teintée, servie par icons8 (fond transparent, 50 px pour les écrans Retina). */
export const iconSrc = (name: IconName, color: string) =>
  `https://img.icons8.com/ios-filled/50/${color.replace('#', '').toUpperCase()}/${ICON_FILE[name]}.png`;

const icon = (name: IconName, color: string, size: number, extra = '') =>
  `<img src="${iconSrc(name, color)}" alt="" width="${size}" height="${size}" style="display:inline-block;width:${size}px;height:${size}px;border:0;vertical-align:middle;${extra}" />`;

/* ---------- contenu ---------- */

interface Tone {
  text: string; // valeurs des coordonnées
  icon: string; // couleur des icônes
  link: string; // couleur du site web
}

interface Contact {
  icon: IconName;
  label: string;
  value: string;
  url: string;
}

function contacts(sig: SignatureConfig): Contact[] {
  const list: Contact[] = [];
  if (sig.phone.trim()) list.push({ icon: 'phone', label: 'Tél', value: formatPhone(sig.phone), url: `tel:${sig.phone.replace(/[^\d+]/g, '')}` });
  if (sig.email.trim()) list.push({ icon: 'mail', label: 'Mail', value: sig.email.trim(), url: `mailto:${sig.email.trim()}` });
  if (sig.website.trim()) list.push({ icon: 'web', label: 'Web', value: display(sig.website), url: href(sig.website) });
  if (sig.address.trim()) list.push({ icon: 'pin', label: 'Adr', value: sig.address.trim(), url: '' });
  return list;
}

const withIcons = (sig: SignatureConfig) => sig.showIcons !== false;

function value(c: Contact, t: Tone) {
  const color = c.icon === 'web' ? t.link : t.text;
  const weight = c.icon === 'web' ? 600 : 400;
  // Le téléphone ne se coupe jamais ; email et adresse peuvent passer à la ligne sur mobile.
  const wrap = c.icon === 'phone' ? 'white-space:nowrap;' : 'overflow-wrap:anywhere;word-break:break-word;';
  const style = `color:${color};text-decoration:none;font-weight:${weight};${wrap}`;
  const text = c.icon === 'mail' ? esc(c.value).replace('@', '@<wbr>') : esc(c.value);
  return c.url ? `<a href="${esc(c.url)}" style="${style}">${text}</a>` : `<span style="${style}">${text}</span>`;
}

function lead(sig: SignatureConfig, c: Contact, t: Tone, tile?: string, size = 14) {
  if (!withIcons(sig)) {
    return `<span style="display:inline-block;width:30px;font-size:9.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${t.icon};vertical-align:middle;">${c.label}</span>`;
  }
  if (tile) {
    return `<span style="display:inline-block;width:26px;height:26px;line-height:26px;margin-right:10px;text-align:center;border-radius:8px;background-color:${tile};vertical-align:middle;">${icon(c.icon, t.icon, 13, 'vertical-align:-2px;')}</span>`;
  }
  return icon(c.icon, t.icon, size, 'margin-right:9px;');
}

/** Coordonnées l'une sous l'autre. */
function stack(sig: SignatureConfig, t: Tone, top = 12, tile?: string) {
  const list = contacts(sig);
  if (!list.length) return '';
  // Icône et valeur dans deux cellules : le texte long passe à la ligne à côté de l'icône.
  const w = !withIcons(sig) ? 34 : tile ? 36 : 23;
  return `<table cellpadding="0" cellspacing="0" border="0" style="margin-top:${top}px;border-collapse:collapse;">${list
    .map(
      (c) =>
        `<tr><td valign="top" width="${w}" style="width:${w}px;padding:${tile ? 3 : 3}px 0;line-height:${tile ? 26 : 18}px;">${lead(sig, c, t, tile).replace(
          'margin-right:9px;',
          ''
        )}</td><td valign="top" style="padding:${tile ? 3 : 3}px 0;font-size:13px;line-height:${tile ? 26 : 18}px;">${value(c, t)}</td></tr>`
    )
    .join('')}</table>`;
}

/**
 * Coordonnées en grille 2 colonnes. Les valeurs courtes vont par paires, les longues prennent
 * toute la ligne. Blocs inline-block : sur mobile, ils passent naturellement l'un sous l'autre.
 */
function grid(sig: SignatureConfig, t: Tone, top = 14, tile?: string) {
  const list = contacts(sig);
  if (!list.length) return '';
  const short = (c: Contact) => c.value.length <= 21;
  const ordered = [...list.filter(short), ...list.filter((c) => !short(c))];
  return `<div style="margin-top:${top}px;font-size:0;line-height:0;">${ordered
    .map(
      (c) =>
        `<div style="display:inline-block;width:${short(c) ? '50%' : '100%'};min-width:190px;vertical-align:top;padding:4px 0;font-size:13px;line-height:26px;">${lead(
          sig,
          c,
          t,
          tile
        )}${value(c, t)}</div>`
    )
    .join('')}</div>`;
}

/** Coordonnées en ligne (blocs entiers qui passent à la ligne sur mobile). */
function inline(sig: SignatureConfig, t: Tone, top = 10, center = false) {
  const list = contacts(sig);
  if (!list.length) return '';
  return `<div style="margin-top:${top}px;font-size:12.5px;line-height:24px;${center ? 'text-align:center;' : ''}">${list
    .map(
      (c) =>
        `<span style="display:inline-block;margin:0 ${center ? '8px' : '16px 0 0'};white-space:nowrap;">${
          withIcons(sig) ? icon(c.icon, t.icon, 13, 'margin-right:6px;vertical-align:-2px;') : ''
        }${value(c, t)}</span>`
    )
    .join('')}</div>`;
}

/** Coordonnées en pastilles teintées. */
function chips(sig: SignatureConfig, t: Tone, bg: string, top = 14) {
  const list = contacts(sig);
  if (!list.length) return '';
  return `<div style="margin-top:${top}px;font-size:0;line-height:0;">${list
    .map(
      (c) =>
        `<span style="display:inline-block;margin:0 6px 6px 0;padding:5px 12px 5px ${withIcons(sig) ? 9 : 12}px;border-radius:999px;background-color:${bg};font-size:12px;line-height:18px;white-space:nowrap;">${
          withIcons(sig) ? icon(c.icon, t.icon, 12, 'margin-right:6px;vertical-align:-2px;') : ''
        }${value(c, t)}</span>`
    )
    .join('')}</div>`;
}

const SOCIALS = [
  { key: 'linkedin', name: 'LinkedIn' },
  { key: 'instagram', name: 'Instagram' },
  { key: 'x', name: 'X' },
  { key: 'github', name: 'GitHub' },
] as const;

/**
 * Réseaux regroupés dans une seule pastille. Un seul réseau : pastille icône + nom,
 * pour ne jamais laisser une icône seule.
 */
function pins(sig: SignatureConfig, color: string, bg: string, opts: { size?: number; border?: string } = {}) {
  const list = SOCIALS.filter((s) => sig[s.key].trim());
  if (!list.length) return '';
  const size = opts.size ?? 15;
  const frame = `display:inline-block;border-radius:999px;background-color:${bg};${opts.border ? `border:1px solid ${opts.border};` : ''}white-space:nowrap;vertical-align:middle;`;
  if (list.length === 1 || !withIcons(sig)) {
    return list
      .map(
        (s) =>
          `<a href="${esc(href(sig[s.key]))}" style="${frame}margin:0 6px 0 0;padding:6px 13px 6px ${withIcons(sig) ? 10 : 13}px;font-size:12px;font-weight:600;line-height:${size}px;color:${color};text-decoration:none;">${
            withIcons(sig) ? icon(s.key, color, size - 2, 'margin-right:7px;vertical-align:-3px;') : ''
          }${s.name}</a>`
      )
      .join('');
  }
  return `<span style="${frame}padding:7px 9px;line-height:0;">${list
    .map((s) => `<a href="${esc(href(sig[s.key]))}" title="${s.name}" style="display:inline-block;margin:0 5px;text-decoration:none;">${icon(s.key, color, size)}</a>`)
    .join('')}</span>`;
}

/** Bouton qui tient aussi dans Outlook (cellule colorée + lien). */
function button(sig: SignatureConfig, bg: string, fg = '#FFFFFF', opts: { outline?: boolean; gradient?: string; center?: boolean } = {}) {
  if (!sig.ctaUrl.trim()) return '';
  const label = esc(sig.ctaLabel.trim() || 'Prendre rendez-vous');
  const cell = opts.outline
    ? `style="border-radius:999px;border:1px solid ${bg};"`
    : `bgcolor="${bg}" style="border-radius:999px;background-color:${bg};${opts.gradient ? `background-image:${opts.gradient};` : ''}"`;
  return `<table cellpadding="0" cellspacing="0" border="0"${opts.center ? ' align="center"' : ''} style="display:inline-table;border-collapse:separate;vertical-align:middle;"><tr><td ${cell}><a href="${esc(
    href(sig.ctaUrl)
  )}" style="display:inline-block;padding:9px 18px;font-size:12.5px;font-weight:600;line-height:14px;color:${opts.outline ? bg : fg};text-decoration:none;border-radius:999px;white-space:nowrap;">${label}&nbsp;&nbsp;&rarr;</a></td></tr></table>`;
}

/** Pied de signature : bouton et réseaux côte à côte, l'un sous l'autre sur mobile. */
function footer(parts: string[], top = 18, center = false) {
  const items = parts.filter(Boolean);
  if (!items.length) return '';
  return `<div style="margin-top:${top}px;font-size:0;line-height:0;${center ? 'text-align:center;' : ''}">${items
    .map((p) => `<div style="display:inline-block;vertical-align:middle;margin:0 ${center ? '5px' : '12px 0 0'};padding:3px 0;font-size:13px;line-height:1.5;">${p}</div>`)
    .join('')}</div>`;
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '·';

/** Photo, ou initiales sur pastille colorée quand il n'y en a pas. */
function face(sig: SignatureConfig, photo: string, size: number, radius: string, bg: string, fg = '#FFFFFF', extra = '', center = false) {
  if (photo) {
    return `<img src="${esc(photo)}" alt="${esc(sig.fullName)}" width="${size}" height="${size}" style="display:block;width:${size}px;height:${size}px;object-fit:cover;border-radius:${radius};border:0;${center ? 'margin:0 auto;' : ''}${extra}" />`;
  }
  return `<table cellpadding="0" cellspacing="0" border="0"${center ? ' align="center"' : ''} style="border-collapse:separate;"><tr><td width="${size}" height="${size}" align="center" valign="middle" bgcolor="${bg}" style="width:${size}px;height:${size}px;border-radius:${radius};background-color:${bg};color:${fg};font-size:${Math.round(
    size * 0.36
  )}px;font-weight:700;letter-spacing:0.02em;${extra}">${esc(initials(sig.fullName))}</td></tr></table>`;
}

function banner(sig: SignatureConfig, origin: string | undefined, accent: string) {
  if (!sig.bannerEnabled) return '';
  const img = asset(sig.bannerImageUrl, origin);
  const caption = sig.bannerCaption.trim();
  if (!img && !caption) return '';
  const link = href(sig.bannerLinkUrl);
  const wrap = (inner: string) => (link ? `<a href="${esc(link)}" style="text-decoration:none;">${inner}</a>` : inner);
  return `<tr><td colspan="2" style="padding-top:18px;">${
    img
      ? wrap(`<img src="${esc(img)}" alt="${esc(caption || sig.company)}" width="480" style="display:block;width:100%;max-width:480px;height:auto;border:0;border-radius:14px;" />`)
      : ''
  }${caption ? `<div style="margin-top:8px;font-size:12.5px;font-weight:600;">${wrap(`<span style="color:${accent};">${esc(caption)}</span>`)}</div>` : ''}</td></tr>`;
}

function disclaimer(sig: SignatureConfig) {
  const d = sig.disclaimer.trim();
  if (!d) return '';
  return `<tr><td colspan="2" style="padding-top:16px;"><div style="max-width:480px;padding-top:10px;border-top:1px solid #F4F4F5;font-size:10.5px;line-height:1.55;color:${FAINT};">${esc(d)}</div></td></tr>`;
}

const kicker = (text: string, color: string, extra = '') =>
  text ? `<div style="font-size:10.5px;font-weight:700;letter-spacing:0.14em;line-height:16px;text-transform:uppercase;color:${color};${extra}">${text}</div>` : '';

const join = (...parts: string[]) => parts.filter((p) => p.trim()).join(' · ');

const rule = (color: string, top = 16, bottom = 2) =>
  `<div style="height:1px;margin:${top}px 0 ${bottom}px;background-color:${color};font-size:0;line-height:0;">&nbsp;</div>`;

/* ---------- modèles ---------- */

export function generateSignatureHtml(sig: SignatureConfig, options: { absoluteOrigin?: string } = {}): string {
  const origin = options.absoluteOrigin;
  const accent = (sig.accentColor || '#2F7BE6').toUpperCase();
  const font = esc(sig.fontFamily);
  const name = esc(sig.fullName.trim() || 'Prénom Nom');
  const job = esc(sig.jobTitle.trim());
  const company = esc(sig.company.trim());
  const photo = asset(sig.avatarUrl, origin);

  const open = (fluid = true) =>
    `<table cellpadding="0" cellspacing="0" border="0"${fluid ? ' width="100%"' : ''} style="font-family:${font};font-size:13px;line-height:1.5;color:${INK};border-collapse:collapse;${
      fluid ? 'width:100%;max-width:480px;' : ''
    }">`;
  const tail = `${banner(sig, origin, accent)}${disclaimer(sig)}</table>`;
  const box = (attrs: string, inner: string) => `<table cellpadding="0" cellspacing="0" border="0" width="100%" ${attrs}>${inner}</table>`;

  switch (sig.template) {
    /* Minimal : trois lignes nettes, le bouton devient un lien, les réseaux en fin de ligne. */
    case 'minimal': {
      const tone: Tone = { text: BODY, icon: FAINT, link: accent };
      const cta = sig.ctaUrl.trim()
        ? `<a href="${esc(href(sig.ctaUrl))}" style="color:${accent};font-weight:600;text-decoration:none;font-size:12.5px;">${esc(sig.ctaLabel.trim() || 'Prendre rendez-vous')}&nbsp;&rarr;</a>`
        : '';
      return `${open(false)}<tr><td>
  <div style="font-size:15px;font-weight:700;letter-spacing:-0.01em;color:${INK};">${name}${
    job || company ? `<span style="font-weight:400;color:${MUTED};">&nbsp;&nbsp;${join(job, company ? `<span style="color:${INK};font-weight:600;">${company}</span>` : '')}</span>` : ''
  }</div>
  ${inline(sig, tone, 6)}
  ${footer([cta, pins(sig, MUTED, '#F4F4F5', { size: 13 })], 8)}
</td></tr>${tail}`;
    }

    /* Carte de visite : en-tête, filet, coordonnées en grille, pied bouton + réseaux. */
    case 'card': {
      const tone: Tone = { text: BODY, icon: accent, link: accent };
      return `${open()}<tr><td colspan="2">
  ${box(
    `style="border:1px solid ${LINE};border-radius:18px;border-collapse:separate;background-color:#FFFFFF;"`,
    `<tr><td style="padding:22px 24px;">
      <table cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle" style="padding-right:16px;">${face(sig, photo, 58, '50%', accent)}</td>
        <td valign="middle">
          <div style="font-size:18px;font-weight:700;letter-spacing:-0.015em;line-height:1.25;color:${INK};">${name}</div>
          <div style="font-size:13px;color:${MUTED};">${join(job, company ? `<span style="color:${accent};font-weight:600;">${company}</span>` : '')}</div>
        </td>
      </tr></table>
      ${rule('#F1F1F3', 18, 4)}
      ${grid(sig, tone, 10, tint(accent, 0.9))}
      ${footer([button(sig, INK), pins(sig, accent, tint(accent, 0.9))], 16)}
    </td></tr>`
  )}
</td></tr>${tail}`;
    }

    /* Aurore : bandeau dégradé, coordonnées en grille, pied bouton dégradé + réseaux. */
    case 'aurora': {
      const second = partner(accent, 40);
      const gradient = `linear-gradient(125deg, ${accent} 0%, ${second} 100%)`;
      const tone: Tone = { text: BODY, icon: accent, link: accent };
      return `${open()}<tr><td colspan="2">
  ${box(
    `style="border:1px solid #EDEDF0;border-radius:20px;border-collapse:separate;background-color:#FFFFFF;"`,
    `<tr><td bgcolor="${accent}" style="padding:22px 24px;border-radius:19px 19px 0 0;background-color:${accent};background-image:${gradient};">
      <table cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle" style="padding-right:16px;">${face(sig, photo, 66, '50%', 'rgba(255,255,255,0.25)', '#FFFFFF', 'border:3px solid #FFFFFF;')}</td>
        <td valign="middle">
          ${kicker(company, 'rgba(255,255,255,0.8)')}
          <div style="font-size:21px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;color:#FFFFFF;">${name}</div>
          ${job ? `<div style="font-size:13px;color:#FFFFFF;opacity:0.9;">${job}</div>` : ''}
        </td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:16px 24px 22px;">
      ${grid(sig, tone, 0, tint(accent, 0.9))}
      ${footer([button(sig, accent, '#FFFFFF', { gradient }), pins(sig, accent, tint(accent, 0.9))], 14)}
    </td></tr>`
  )}
</td></tr>${tail}`;
    }

    /* Pastel : carte scindée, panneau teinté (photo + réseaux) et panneau blanc. */
    case 'pastel': {
      const bg = tint(accent, 0.9);
      const deep = shade(accent, 0.45);
      const tone: Tone = { text: shade(accent, 0.35), icon: accent, link: deep };
      return `${open()}<tr><td colspan="2">
  ${box(
    `style="border:1px solid ${tint(accent, 0.8)};border-radius:22px;border-collapse:separate;background-color:#FFFFFF;"`,
    `<tr>
      <td valign="middle" align="center" width="132" bgcolor="${bg}" style="width:132px;min-width:132px;padding:24px 12px;background-color:${bg};border-radius:21px 0 0 21px;">
        ${face(sig, photo, 84, '24px', accent, '#FFFFFF', 'border:3px solid #FFFFFF;', true)}
        ${pins(sig, accent, '#FFFFFF', { size: 13 }) ? `<div style="margin-top:14px;">${pins(sig, accent, '#FFFFFF', { size: 13 })}</div>` : ''}
      </td>
      <td valign="middle" style="padding:22px 24px;">
        ${kicker(company, accent)}
        <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;color:${deep};">${name}</div>
        ${job ? `<div style="font-size:13px;color:${shade(accent, 0.2)};">${job}</div>` : ''}
        ${stack(sig, tone, 12)}
        ${footer([button(sig, deep)], 14)}
      </td>
    </tr>`
  )}
</td></tr>${tail}`;
    }

    /* Minuit : carte sombre, identité à gauche, photo à droite, grille de tuiles, pied. */
    case 'midnight': {
      const glow = tint(accent, 0.3);
      const second = partner(accent, 50);
      const tone: Tone = { text: '#E4E4E7', icon: glow, link: glow };
      return `${open()}<tr><td colspan="2">
  ${box(
    `bgcolor="#0B0B0F" style="background-color:#0B0B0F;border:1px solid #1F1F26;border-radius:20px;border-collapse:separate;"`,
    `<tr><td style="padding:22px 24px 24px;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
        <td valign="top">
          <div style="width:32px;height:3px;margin:4px 0 14px;border-radius:2px;background-color:${accent};background-image:linear-gradient(90deg, ${accent}, ${second});font-size:0;line-height:0;">&nbsp;</div>
          <div style="font-size:19px;font-weight:700;letter-spacing:-0.015em;line-height:1.2;color:#FFFFFF;">${name}</div>
          <div style="font-size:13px;color:${FAINT};">${join(job, company ? `<span style="color:${glow};font-weight:600;">${company}</span>` : '')}</div>
        </td>
        <td valign="top" align="right" width="72" style="width:72px;min-width:72px;padding-left:12px;">${face(sig, photo, 60, '50%', '#1A1A21', glow, `border:2px solid ${glow};`)}</td>
      </tr></table>
      ${grid(sig, tone, 16, '#1A1A21')}
      ${footer([button(sig, glow, '#0B0B0F'), pins(sig, glow, '#1A1A21')], 16)}
    </td></tr>`
  )}
</td></tr>${tail}`;
    }

    /* Affiche : grand nom sur toute la largeur, puis deux colonnes (infos | photo + réseaux). */
    case 'poster': {
      const tone: Tone = { text: INK, icon: INK, link: accent };
      return `${open()}<tr><td colspan="2">
  <div style="font-size:32px;font-weight:800;letter-spacing:-0.04em;line-height:1;color:${INK};">${name}</div>
  <div style="width:44px;height:5px;margin:14px 0 12px;border-radius:3px;background-color:${accent};font-size:0;line-height:0;">&nbsp;</div>
</td></tr>
<tr>
  <td valign="top">
    ${kicker(job, MUTED)}
    ${company ? `<div style="font-size:13px;font-weight:700;color:${accent};">${company}</div>` : ''}
    ${stack(sig, tone, 12)}
    ${footer([button(sig, INK)], 14)}
  </td>
  <td valign="top" align="center" width="116" style="width:116px;min-width:116px;padding-left:16px;">
    ${face(sig, photo, 100, '12px', INK, '#FFFFFF', '', true)}
    ${pins(sig, INK, '#F4F4F5', { size: 13 }) ? `<div style="margin-top:12px;">${pins(sig, INK, '#F4F4F5', { size: 13 })}</div>` : ''}
  </td>
</tr>${tail}`;
    }

    /* Ticket : talon teinté (photo + entreprise) et billet (identité, infos, pied). */
    case 'ticket': {
      const stub = tint(accent, 0.9);
      const dash = tint(accent, 0.35);
      const tone: Tone = { text: BODY, icon: accent, link: accent };
      return `${open()}<tr><td colspan="2">
  ${box(
    `style="border:2px dashed ${dash};border-radius:20px;border-collapse:separate;"`,
    `<tr>
      <td valign="middle" align="center" width="112" bgcolor="${stub}" style="width:112px;min-width:112px;padding:20px 10px;background-color:${stub};border-right:2px dashed ${dash};border-radius:18px 0 0 18px;">
        ${face(sig, photo, 66, '50%', accent, '#FFFFFF', 'border:3px solid #FFFFFF;', true)}
        ${kicker(company || 'Contact', shade(accent, 0.3), 'margin-top:10px;font-size:9.5px;letter-spacing:0.18em;')}
      </td>
      <td valign="top" style="padding:20px 22px;">
        <div style="font-size:18px;font-weight:700;letter-spacing:-0.015em;color:${INK};">${name}</div>
        ${job ? `<div style="font-size:13px;color:${MUTED};">${job}</div>` : ''}
        ${stack(sig, tone, 10)}
        ${footer([button(sig, accent), pins(sig, accent, stub)], 14)}
      </td>
    </tr>`
  )}
</td></tr>${tail}`;
    }

    /* Plume : composition centrée façon carton d'invitation, nom manuscrit, ornement. */
    case 'script': {
      const tone: Tone = { text: BODY, icon: tint(accent, 0.2), link: accent };
      const line = `<td style="width:64px;"><div style="height:1px;background-color:${tint(accent, 0.6)};font-size:0;line-height:0;">&nbsp;</div></td>`;
      return `${open()}<tr><td colspan="2" align="center" style="text-align:center;padding:6px 0;">
  ${photo ? `<div style="margin-bottom:10px;">${face(sig, photo, 64, '50%', accent, '#FFFFFF', `border:2px solid ${tint(accent, 0.6)};`, true)}</div>` : ''}
  <div style="font-family:'Snell Roundhand','Segoe Script','Brush Script MT','Apple Chancery',cursive;font-size:38px;line-height:1.15;color:${accent};">${name}</div>
  <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:8px auto;"><tr>${line}<td style="padding:0 10px;font-size:11px;line-height:1;color:${accent};">&#10022;</td>${line}</tr></table>
  <div style="font-family:Georgia,'Times New Roman',serif;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#52525B;">${join(job, company)}</div>
  ${inline(sig, tone, 10, true)}
  ${footer([button(sig, accent, '#FFFFFF', { outline: true }), pins(sig, accent, tint(accent, 0.92))], 14, true)}
</td></tr>${tail}`;
    }

    /* Couchant : photo dans un anneau dégradé, coordonnées en pastilles, pied. */
    case 'sunset': {
      const second = partner(accent, 55);
      const gradient = `linear-gradient(135deg, ${accent}, ${second})`;
      const tone: Tone = { text: shade(accent, 0.4), icon: accent, link: shade(accent, 0.2) };
      return `${open()}<tr>
  <td valign="middle" width="112" style="width:112px;min-width:112px;padding-right:16px;">
    <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td bgcolor="${accent}" style="padding:3px;border-radius:50%;background-color:${accent};background-image:${gradient};">${face(
      sig,
      photo,
      84,
      '50%',
      tint(accent, 0.85),
      accent,
      'border:3px solid #FFFFFF;'
    )}</td></tr></table>
  </td>
  <td valign="middle">
    ${kicker(company, accent)}
    <div style="font-size:21px;font-weight:800;letter-spacing:-0.025em;line-height:1.15;color:${INK};">${name}</div>
    <div style="width:56px;height:3px;margin:8px 0 6px;border-radius:2px;background-color:${accent};background-image:${gradient};font-size:0;line-height:0;">&nbsp;</div>
    ${job ? `<div style="font-size:13px;color:${MUTED};">${job}</div>` : ''}
  </td>
</tr>
<tr><td colspan="2">
  ${chips(sig, tone, tint(accent, 0.91), 16)}
  ${footer([button(sig, accent, '#FFFFFF', { gradient }), pins(sig, '#FFFFFF', accent)], 8)}
</td></tr>${tail}`;
    }

    /* Classique : colonne gauche (photo + réseaux), filet d'accent, colonne droite (identité, infos, bouton). */
    case 'classic':
    default: {
      const tone: Tone = { text: BODY, icon: accent, link: accent };
      const social = pins(sig, accent, tint(accent, 0.9), { size: 13 });
      return `${open()}<tr>
  <td valign="top" align="center" width="118" style="width:118px;min-width:118px;padding-right:20px;">
    ${face(sig, photo, 88, '20px', accent, '#FFFFFF', '', true)}
    ${social ? `<div style="margin-top:12px;">${social}</div>` : ''}
  </td>
  <td valign="top" style="border-left:2px solid ${accent};padding-left:20px;">
    ${kicker(company, accent)}
    <div style="font-size:19px;font-weight:700;letter-spacing:-0.015em;line-height:1.25;color:${INK};">${name}</div>
    ${job ? `<div style="font-size:13px;color:${MUTED};">${job}</div>` : ''}
    ${stack(sig, tone, 12)}
    ${footer([button(sig, accent)], 14)}
  </td>
</tr>${tail}`;
    }
  }
}

export function generateSignaturePlainText(sig: SignatureConfig): string {
  return [
    sig.fullName,
    [sig.jobTitle, sig.company].filter((v) => v.trim()).join(' — '),
    sig.phone && formatPhone(sig.phone),
    sig.email,
    sig.website && display(sig.website),
    sig.address,
    sig.ctaUrl && `${sig.ctaLabel || 'Rendez-vous'} : ${href(sig.ctaUrl)}`,
  ]
    .map((v) => (v || '').trim())
    .filter(Boolean)
    .join('\n');
}
