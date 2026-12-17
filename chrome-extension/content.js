// Gmail / Outlook Web : ajoute ou remplace la signature selon les destinataires du brouillon.
(() => {
  const MARK = 'data-signakit';
  const EMAIL = /[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi;
  const EDITORS = [
    'div.Am.Al.editable[contenteditable="true"]',
    'div[contenteditable="true"][aria-label*="Corps du message"]',
    'div[contenteditable="true"][aria-label*="Message body"]',
    'div[role="textbox"][aria-label*="Message body"]',
    'div[role="textbox"][aria-label*="Corps du message"]',
  ].join(',');

  let state = null;
  let auto = true;
  let timer = 0;

  const matches = (email, r) => {
    const p = String(r.pattern || '').trim().toLowerCase();
    if (!p) return false;
    const domain = email.split('@')[1] || '';
    if (r.matchType === 'exact') return email === p;
    if (r.matchType === 'domain') {
      const d = p.replace(/^@/, '');
      return domain === d || domain.endsWith('.' + d);
    }
    return email.includes(p);
  };

  const pick = (emails) => {
    const sigs = state?.signatures || [];
    for (const r of state?.rules || []) {
      const sig = sigs.find((s) => s.id === r.signatureId);
      if (sig && emails.some((e) => matches(e, r))) return sig;
    }
    return sigs.find((s) => s.isDefault) || sigs[0];
  };

  const recipients = (editor) => {
    const box =
      editor.closest('div[role="dialog"], .M9, .ip.adB, form, [data-app-section="MailCompose"]') ||
      editor.parentElement?.parentElement?.parentElement;
    if (!box) return [];
    const found = new Set();
    box.querySelectorAll('[email], [data-hovercard-id*="@"], .ms-PickerItem-content, input[name="to"], input[aria-label*="To"], input[aria-label*="À"]').forEach((n) => {
      const text = [n.getAttribute('email'), n.getAttribute('data-hovercard-id'), n.value, n.textContent].join(' ');
      (text.match(EMAIL) || []).forEach((m) => found.add(m.toLowerCase()));
    });
    return [...found];
  };

  const inject = (editor, sig, manual = false) => {
    if (!sig?.html) return;
    let block = editor.querySelector(`[${MARK}]`);
    if (block) {
      const same = block.getAttribute(MARK) === sig.id && block.dataset.v === state?.syncedAt;
      if (!manual && (same || (block.dataset.manual && block.dataset.v === state?.syncedAt))) return;
    } else {
      block = document.createElement('div');
      block.style.marginTop = '16px';
      const quote = editor.querySelector('.gmail_quote, #appendonsend');
      if (quote && quote.parentNode === editor) editor.insertBefore(block, quote);
      else editor.appendChild(block);
    }
    if (block.dataset.manual && !manual) sig = state.signatures.find((s) => s.id === block.getAttribute(MARK)) || sig;
    block.setAttribute(MARK, sig.id);
    block.dataset.v = state?.syncedAt || '';
    if (manual) block.dataset.manual = '1';
    block.innerHTML = sig.html;
  };

  const scan = () => {
    if (!state || !auto) return;
    document.querySelectorAll(EDITORS).forEach((ed) => {
      if (ed.offsetParent) inject(ed, pick(recipients(ed)));
    });
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(scan, 300);
  };

  chrome.storage.local.get(['signakit', 'signakitAuto']).then(({ signakit, signakitAuto }) => {
    state = signakit || null;
    auto = signakitAuto !== false;
    scan();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('focusout', schedule, true);
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.signakit) state = changes.signakit.newValue || null;
    if (changes.signakitAuto) auto = changes.signakitAuto.newValue !== false;
    scan();
  });

  chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
    if (msg?.type !== 'INJECT') return;
    const sig = state?.signatures?.find((s) => s.id === msg.id);
    const editors = [...document.querySelectorAll(EDITORS)].filter((e) => e.offsetParent);
    editors.forEach((ed) => inject(ed, sig, true));
    respond({ count: sig ? editors.length : 0 });
  });
})();
