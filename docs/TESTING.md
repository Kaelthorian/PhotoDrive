# Testing

## Automated checks

```powershell
npm run check
npm test
```

`npm run check` parses the browser JavaScript. `npm test` validates pure logic for dimensions, payloads, deployment configuration, acknowledgement origins, and filenames.

## Local smoke test

```powershell
python -m http.server 4173 --directory web
```

Confirm that `/`, `/styles.css`, `/app.js`, `/photo-utils.js`, `/config.js`, `/manifest.webmanifest`, and `/sw.js` return HTTP 200.

## Required phone validation

Use a disposable Drive folder and non-sensitive test images.

1. Scan a QR that points to the final GitHub Pages HTTPS URL.
2. On Android Chrome and iOS Safari, confirm that the permission prompt or one-tap `Abrir cámara` fallback appears.
3. On a cold page load, confirm that only one camera permission prompt is requested.
4. Deny camera permission and verify gallery selection remains usable.
5. Allow camera access, capture with rear and front cameras, and verify front-camera output is not unexpectedly mirrored.
6. Capture at least three photos quickly. Confirm they upload sequentially and each appears once in Drive.
7. Disable connectivity before capture, restore it, and verify the queued photo resumes.
8. Force a bad event key and confirm Drive receives no file and the UI offers retry.
9. Leave the page during an active upload and confirm the navigation warning appears.
10. Verify filenames, JPEG readability, orientation, resolution, and destination folder.
11. Verify the GitHub Pages deployment contains only public frontend files.

## Known validation limits

- Unit tests cannot prove real camera permission behavior, mobile orientation, Apps Script cross-origin messaging, Google authorization, Drive quotas, or GitHub Pages deployment.
- End-to-end validation requires a deployed Apps Script URL, a disposable Drive folder, and real Android/iOS devices.
- Apps Script quotas vary by Google account and must be observed under expected event load.
