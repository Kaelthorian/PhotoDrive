# Architecture

## Overview

PhotoDrive uses a static-first architecture because GitHub Pages can only serve files and cannot safely own Drive credentials or execute uploads on behalf of guests.

```text
QR -> GitHub Pages (camera UI)
   -> resize/compress in the phone
   -> hidden cross-origin form, one photo at a time
   -> Google Apps Script web app
   -> configured Google Drive folder
   <- postMessage success/error acknowledgement
```

## Browser application

The browser requests the rear camera on load. Camera startup is single-flight so the initial bootstrap and the browser's `pageshow` lifecycle cannot produce overlapping permission requests. Mobile browsers may still require a user gesture or an explicit permission decision, so the same surface always offers an `Abrir cámara` fallback. A gallery picker remains available for devices without `getUserMedia` support.

Each accepted image is converted to JPEG and constrained to `maxEdge` before upload. This reduces transfer time, Apps Script request size, and peak memory usage. The queue is deliberately sequential: phones often have limited memory, and a single hidden iframe can only provide an unambiguous acknowledgement for one request at a time.

Queue data is session-only. Photo bytes are not stored in browser persistence because the authoritative destination is Drive and persisting guest photos locally would increase privacy exposure.

## Cross-origin transport

GitHub Pages and Apps Script use different origins. Instead of depending on permissive CORS headers, the frontend submits a normal HTML form into a hidden iframe. Apps Script returns a minimal HTML document that calls `window.parent.postMessage`.

The browser accepts acknowledgements only from Google Apps Script/Googleusercontent HTTPS origins and only when the response `requestId` matches the active photo. Apps Script allows its minimal response to load in the upload iframe, but sends its message only to the configured GitHub Pages origin; it never renders guest data or Drive contents.

## Drive boundary

The Apps Script deployment runs as the Google account that owns the chosen folder. Its script properties hold:

- `PHOTO_FOLDER_ID`: exact destination folder.
- `EVENT_ID`: event namespace used by both ends.
- `EVENT_KEY`: public shared event key that rejects unrelated accidental traffic.
- `ALLOWED_ORIGIN`: exact GitHub Pages origin permitted to receive acknowledgements.

No Google OAuth token or private credential reaches the browser. Apps Script validates image type, decoded size, event values, filename, and request ID before creating a Drive file.

## Idempotency and failures

The client preserves a UUID per queue item. Apps Script serializes the final duplicate check and Drive write with `LockService`, then stores that UUID in `CacheService` for six hours. Concurrent retries cannot both create a file, and a later retry in that window returns success without recreating it. This protects ordinary retry flows but is not a permanent uniqueness guarantee.

The browser warns before navigation while an upload is queued or active. A timeout is reported as uncertain because the remote write may have completed even if the acknowledgement was lost.
