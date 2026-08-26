# Development

## Requirements

- A modern browser.
- Node.js 20 or newer for checks and unit tests.
- Python 3 or any static file server for local preview.
- A Google account with access to the chosen Drive folder.
- A GitHub repository with GitHub Pages enabled through GitHub Actions.

No package installation is required.

## Local run

Camera APIs require a secure context. Browsers treat `localhost` as secure for development.

```powershell
python -m http.server 4173 --directory web
```

Open `http://localhost:4173`. The interface can capture photos, but uploads remain disabled until `web/config.js` contains a deployed Apps Script URL.

## Configure Google Apps Script

1. Create a standalone project at Google Apps Script.
2. Copy `apps-script/Code.gs` into `Code.gs` and use the included `appsscript.json` manifest.
3. In Google Drive, open the destination folder. Copy the identifier between `/folders/` and the next URL separator.
4. In the Apps Script editor, temporarily add and run a wrapper like the following, replacing only placeholder values:

```javascript
function configureOnce() {
  setupPhotoDrive(
    "YOUR_DRIVE_FOLDER_ID",
    "mi-evento",
    "A_LONG_RANDOM_EVENT_KEY",
    "https://YOUR_GITHUB_USER.github.io"
  );
}
```

5. Approve only the Drive permission requested by your own script, verify the returned folder name, then remove the temporary wrapper.
6. Deploy as **Web app**, execute as **Me**, and allow access to **Anyone**. This public access is required so QR guests do not need a Google account.
7. Copy the deployment URL ending in `/exec`.

The `ALLOWED_ORIGIN` value is only the origin, without the repository path. For a project page such as `https://user.github.io/photodrive/`, use `https://user.github.io`.

## Configure the frontend

Edit `web/config.js`:

```javascript
window.PHOTODRIVE_CONFIG = Object.freeze({
  appName: "Fotos de Ana y Leo",
  eventName: "Compartí tus fotos",
  appsScriptUrl: "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec",
  eventId: "ana-y-leo-2026",
  eventKey: "THE_SAME_LONG_RANDOM_EVENT_KEY",
  maxEdge: 1920,
  jpegQuality: 0.86,
  uploadTimeoutMs: 60000
});
```

`eventKey` is visible to page visitors and source viewers. It reduces unrelated traffic but must not be treated as a credential.

## Publish with GitHub Pages

1. Create or connect this directory to the intended GitHub repository.
2. Commit the reviewed files and push to `main` only after explicit authorization.
3. In the repository, select **Settings -> Pages -> Source: GitHub Actions**.
4. The included workflow publishes only `web/`.
5. Open the resulting HTTPS URL on a phone and complete the manual checks in `docs/TESTING.md`.
6. Generate a QR containing that exact public URL. The QR provider does not need access to the repository or Drive.

## Common changes

- Change event copy and destination settings in `web/config.js`.
- Change image size/quality carefully; Apps Script rejects decoded files larger than 8 MB.
- When replacing an Apps Script deployment, update `appsScriptUrl` and verify that the service worker fetches the new `config.js` online.
