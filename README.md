# Signakit

An email signature studio with 10 designed templates, plus a lightweight Chrome extension that adds the right signature in Gmail and Outlook Web depending on who you write to.

- **Studio**: live preview (desktop, mobile, light and dark mail), photo or initials, contact icons, social links grouped as pins, call-to-action button, banner and legal notice.
- **Email-safe HTML**: tables and inline styles, fluid up to 480 px, stacks cleanly on phones. Copy as rich text or as HTML.
- **Recipient rules**: pick a signature by domain or address (`@client.com` → "VIP").
- **Chrome extension**: no background tracking, only the `storage` and `scripting` permissions. Studio edits reach open drafts instantly; an "Auto" switch pauses injection.

## Run it

```sh
just setup   # npm install
just dev     # http://localhost:3000
```

## Install the extension

Open the **Extension** tab in the studio and click "Lancer l'installation" (or run `just ext` on macOS): Chrome opens on its extensions page and Finder shows the `chrome-extension/` folder. Turn on Developer mode, drag the folder onto the page, and the studio turns green by itself.

## Stack

React 19, Vite, Tailwind CSS v4, TypeScript, lucide-react. Signatures are stored in the browser (`localStorage`), with JSON export and import.

The interface is in French.

## License

MIT
