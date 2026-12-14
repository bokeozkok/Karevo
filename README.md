# Karevo

**English** · [Türkçe](README.tr.md)

Karevo reads QR codes and barcodes from your camera or an image file. It processes images on your device. You can also generate codes and save them as PNG or SVG files.

**[Download Karevo as a ZIP](https://github.com/bokeozkok/Karevo/archive/refs/heads/main.zip)**

## Run Karevo on your computer

The included local server uses Node.js. [Download Node.js](https://nodejs.org/en/download)

1. Extract the ZIP and open a terminal or PowerShell in the `Karevo-main` folder.
2. Start the local server.

   ```sh
   node karevo-yerel.cjs
   ```

3. Leave the terminal open and [open Karevo in your browser](http://127.0.0.1:8765/) on the same computer.
4. In the **Scan** tab, select **Start camera** and allow camera access, or select **Gallery** to scan an image file.

Press `Ctrl+C` in the terminal to stop the server.

## Supported formats

| Action | Formats |
| --- | --- |
| Scan | QR Code, Data Matrix, Aztec, Code 39, Code 128, EAN-13, UPC-A |
| Generate | QR Code, Code 128, EAN-13, UPC-A |

Use the **Generate** tab to make QR codes for links, plain text, Wi-Fi networks, contact cards, email, SMS, phone numbers, or coordinates.

## Use a phone camera

To use Karevo on a phone, serve the contents of `dist/` over HTTPS and open that address in the phone’s browser.
