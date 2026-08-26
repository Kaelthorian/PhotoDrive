# PhotoDrive development guide

## Purpose

PhotoDrive lets mobile guests capture photos from a QR-opened page and upload them to an owner-controlled Google Drive folder.

## Architecture

- `web/` is a dependency-free static PWA deployed to GitHub Pages.
- `apps-script/` is a Google Apps Script web app that validates requests and writes files to Drive.
- The browser submits one compressed JPEG at a time through a hidden form/iframe. Apps Script replies with `postMessage`, avoiding the CORS limitations of a static cross-origin frontend.

Keep provider credentials out of `web/`. Browser-visible configuration is public by definition.

## Conventions

- Source code, identifiers, and filenames are in English; user-facing copy is in Spanish.
- Keep the upload queue sequential to avoid mobile memory spikes and ambiguous iframe responses.
- Preserve the `requestId` when retrying an upload; the backend uses it for short-lived idempotency.
- Do not introduce a framework or runtime dependency unless the feature cannot be implemented coherently without it.
- Keep accessibility, touch targets, camera fallback, and GitHub Pages subpath compatibility intact.

## Workflow

1. Run `git status --short --branch` before editing when the directory is a Git repository.
2. Trace capture -> compression -> queue -> iframe submission -> Apps Script -> Drive before changing upload behavior.
3. Run `npm run check`, `npm test`, and a local static-server smoke test.
4. Perform the manual phone checks in `docs/TESTING.md` before calling camera/upload behavior verified.
5. Update the central docs whenever architecture, deployment, storage, UI, or validation changes.

## Commands

```powershell
npm run check
npm test
python -m http.server 4173 --directory web
```

## Important rules

- GitHub Pages must deploy only `web/`, never the repository root.
- Never commit real Google credentials or private tokens.
- `eventKey` is an abuse deterrent, not authentication, because it is downloaded by every visitor.
- Never claim end-to-end upload validation without deploying Apps Script and testing against a disposable Drive folder.
