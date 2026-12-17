const list = document.getElementById('list');
const auto = document.getElementById('auto');
const msg = document.getElementById('msg');

const say = (text) => {
  msg.textContent = text;
  clearTimeout(say.t);
  say.t = setTimeout(() => (msg.textContent = ''), 2500);
};

async function render() {
  const { signakit: state, signakitAuto } = await chrome.storage.local.get(['signakit', 'signakitAuto']);
  auto.checked = signakitAuto !== false;
  list.replaceChildren();
  if (!state?.signatures?.length) {
    list.innerHTML = '<li class="empty">Ouvrez le studio pour synchroniser vos signatures.</li>';
    return;
  }
  for (const sig of state.signatures) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = sig.label + (sig.isDefault ? ' ★' : '');
    const btn = document.createElement('button');
    btn.textContent = 'Insérer';
    btn.onclick = async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      chrome.tabs.sendMessage(tab.id, { type: 'INJECT', id: sig.id }, (res) => {
        say(chrome.runtime.lastError || !res?.count ? 'Ouvrez un brouillon Gmail ou Outlook.' : 'Signature insérée.');
      });
    };
    li.append(name, btn);
    list.append(li);
  }
}

auto.onchange = async () => {
  await chrome.storage.local.set({ signakitAuto: auto.checked });
  say(auto.checked ? 'Injection automatique activée.' : 'Injection automatique en pause.');
};

render();
