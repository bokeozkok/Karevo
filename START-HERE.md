# Karevo Lens
This private design preview is a separate copy of Karevo. Its release is intentionally not installed over the public app.

## Run the web app
Unzip, open a terminal in this folder, and run `node karevo-yerel.cjs` (Node.js is required). Open http://127.0.0.1:8765/ in the same computer's browser. For phone camera access on another device, serve the `dist` folder over HTTPS rather than opening the HTML file directly. The site has no backend or build dependencies.

## Included
The full app, test suite, offline worker, new vector icon at `dist/mark-signal.svg`, app-icon PNGs, and the matching Three.js particle mark. QR and barcode processing is local. Native torch and zoom controls appear only when the camera exposes them.

Run `node --test tests/*.test.cjs` to verify generation and decoding helpers, result actions, history, translations, and offline packaging. Open the browser UI to test a supported camera and OS sharing on that device.

The creator includes website/text, Wi-Fi, contact, email, SMS, phone and coordinates. Email and SMS actions open drafts rather than sending. iPhone/iPad SMS handoff opens the recipient without the body; use **Copy message** on the result screen to paste it into Messages. Email and SMS results are not recorded in history.
