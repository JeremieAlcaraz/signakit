# Extension Chrome Signakit

1. `chrome://extensions` → mode développeur → « Charger l'extension non empaquetée » → ce dossier.
2. Lancez le studio (`just dev`) : chaque modification arrive dans l'extension.
3. Dans Gmail ou Outlook Web, la signature s'ajoute selon le destinataire. Le popup permet d'en insérer une autre à la main.

- `bridge.js` : sur `localhost`, reçoit l'état du studio et l'écrit dans `chrome.storage.local`.
- `content.js` : dans le webmail, lit les destinataires et insère la signature.
- `popup.*` : injection auto on/off, insertion manuelle.
