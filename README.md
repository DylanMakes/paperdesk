# Paperdesk

A lightweight, fast-to-open PDF viewer with a simple interface. Open, search, rotate and print PDFs locally.

[Download the macOS app](https://github.com/coachdylanandrews-source/paperdesk/releases/tag/v1.1.1)

A lightweight, local-first PDF viewer for browsers and macOS. Open a file, navigate pages, search text, zoom, rotate, print and download the original document. No account, external API or upload is required.

## macOS desktop app

Download the macOS app archive from the release, extract it and move Paperdesk.app to Applications. Open Paperdesk, then choose **Paperdesk → Make Default PDF Viewer…** to associate PDFs with it. You can also use Finder’s Get Info → Open with → Change All.

The native app uses PDFKit for viewing and printing. Use File → Print or Command+P. The app supports Apple silicon and Intel Macs running macOS 12 or later.

Public releases should be signed with a Developer ID certificate and notarized by Apple. The included build is ad hoc signed for testing and may trigger Gatekeeper warnings.

To build from source on macOS, install the Xcode Command Line Tools and Python 3, then run

```sh
./desktop/build-macos.sh
```

The universal app is written to `build-macos/Paperdesk.app`.

## Browser edition

Download `Paperdesk.html` and open it in a modern browser. This self-contained edition works offline without installation. It includes the PDF engine and sample. For broader font and image support, use the full repository edition below.

## Run locally

Install Node.js 20 or later, then extract or clone this repository. From the project folder run:

```sh
npm start
```

Open http://127.0.0.1:4173 in a modern browser. No `npm install` is needed. On macOS you can also run `./Launch.command` in Terminal. On Windows run `Launch.cmd`. Set the `PORT` environment variable to use another port.

Alternatively, deploy the folder to a static HTTPS host. Serve `.mjs` as JavaScript and keep the entire `vendor` directory alongside `index.html`. Opening the HTML file directly from disk is unsupported because browsers restrict module workers.

## Using the viewer

- Choose **Open PDF** or drag a PDF onto the window. Try the included sample first.
- Use the page list, arrows or page field to navigate.
- Find searches text in the document and lists matching pages. Scanned images require OCR elsewhere before text can be searched.
- Zoom, fit to width, rotate and select text on rendered pages.
- Print prepares all pages and opens the browser print dialog. Command/Ctrl+P also prints.
- Download saves the original PDF. Rotation and zoom are viewing settings and are not written into the file.
- Keyboard shortcuts include Ctrl/Cmd+O, Ctrl/Cmd+F, left/right arrows, Page Up/Down and +/−.

## Privacy and limitations

PDF bytes are read in the browser and are not sent to the server by the app. The local server only serves application assets and binds to the loopback address. Documents are held in memory while open. The app does not edit PDFs or perform OCR. Very large or complex PDFs may use substantial memory.

## Development

```sh
npm test
```

The test suite checks bundled assets and the local HTTP server. The server integration test is skipped when the environment forbids listening on a local port.

Run `node scripts/build-offline.mjs` to regenerate the standalone HTML after changing the interface.

The interface is in `index.html`, `style.css` and `app.js`. The built-in Node server is in `server.mjs`. PDF rendering uses the bundled Mozilla PDF.js distribution, version 5.4.530. See `vendor/LICENSE` and the license files within vendor asset directories.

## License

Application code is MIT licensed. Third-party components retain their respective licenses.
