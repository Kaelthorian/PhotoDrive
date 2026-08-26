const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = Object.freeze({
  "image/jpeg": true,
  "image/png": true,
  "image/webp": true
});

function doGet() {
  return HtmlService.createHtmlOutput("PhotoDrive upload service is running.");
}

function doPost(event) {
  const requestId = cleanId_(event && event.parameter && event.parameter.requestId, 80);

  try {
    const parameters = event && event.parameter;
    if (!parameters) throw new Error("Solicitud vacía.");

    const properties = PropertiesService.getScriptProperties();
    const folderId = properties.getProperty("PHOTO_FOLDER_ID");
    const expectedEventId = properties.getProperty("EVENT_ID");
    const expectedEventKey = properties.getProperty("EVENT_KEY");
    const allowedOrigin = properties.getProperty("ALLOWED_ORIGIN");

    if (!folderId || !expectedEventId || !expectedEventKey || !allowedOrigin) {
      throw new Error("El servicio no está configurado.");
    }
    if (!safeEqual_(parameters.eventId, expectedEventId)) throw new Error("Evento inválido.");
    if (!safeEqual_(parameters.eventKey, expectedEventKey)) throw new Error("Acceso inválido.");
    if (!requestId) throw new Error("Identificador de subida inválido.");

    const cache = CacheService.getScriptCache();
    const cachedFileId = cache.get("upload:" + requestId);
    if (cachedFileId) {
      return response_({ source: "photodrive-upload", requestId: requestId, ok: true, duplicate: true }, allowedOrigin);
    }

    const mimeType = String(parameters.mimeType || "");
    if (!ALLOWED_MIME_TYPES[mimeType]) throw new Error("Tipo de imagen no permitido.");

    const encodedData = String(parameters.data || "");
    if (encodedData.length > Math.ceil(MAX_UPLOAD_BYTES * 4 / 3) + 4) {
      throw new Error("La imagen supera el límite de 8 MB.");
    }
    const bytes = Utilities.base64Decode(encodedData);
    if (!bytes.length || bytes.length > MAX_UPLOAD_BYTES) {
      throw new Error("La imagen está vacía o supera el límite de 8 MB.");
    }

    const filename = cleanFilename_(parameters.filename);
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const lockedCachedFileId = cache.get("upload:" + requestId);
      if (lockedCachedFileId) {
        return response_({ source: "photodrive-upload", requestId: requestId, ok: true, duplicate: true }, allowedOrigin);
      }

      const folder = DriveApp.getFolderById(folderId);
      const blob = Utilities.newBlob(bytes, mimeType, filename);
      const file = folder.createFile(blob);
      file.setDescription("PhotoDrive requestId: " + requestId + "; event: " + expectedEventId);
      cache.put("upload:" + requestId, file.getId(), 21600);
    } finally {
      lock.releaseLock();
    }

    return response_({ source: "photodrive-upload", requestId: requestId, ok: true }, allowedOrigin);
  } catch (error) {
    const allowedOrigin = PropertiesService.getScriptProperties().getProperty("ALLOWED_ORIGIN") || "*";
    return response_({
      source: "photodrive-upload",
      requestId: requestId,
      ok: false,
      message: error && error.message ? error.message : "No se pudo guardar la foto."
    }, allowedOrigin);
  }
}

function setupPhotoDrive(folderId, eventId, eventKey, allowedOrigin) {
  if (!/^[a-zA-Z0-9_-]{10,}$/.test(String(folderId || ""))) throw new Error("PHOTO_FOLDER_ID inválido.");
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/i.test(String(eventId || ""))) throw new Error("EVENT_ID inválido.");
  if (String(eventKey || "").length < 12) throw new Error("EVENT_KEY debe tener al menos 12 caracteres.");

  const parsedOrigin = String(allowedOrigin || "").match(/^https:\/\/[^/]+$/);
  if (!parsedOrigin) throw new Error("ALLOWED_ORIGIN debe ser un origen HTTPS sin ruta.");

  const folder = DriveApp.getFolderById(folderId);
  folder.getName();
  PropertiesService.getScriptProperties().setProperties({
    PHOTO_FOLDER_ID: String(folderId),
    EVENT_ID: String(eventId),
    EVENT_KEY: String(eventKey),
    ALLOWED_ORIGIN: String(allowedOrigin)
  });
  return "PhotoDrive configurado para la carpeta: " + folder.getName();
}

function cleanId_(value, maxLength) {
  const cleaned = String(value || "").replace(/[^a-zA-Z0-9-]/g, "");
  return cleaned.slice(0, maxLength);
}

function cleanFilename_(value) {
  const cleaned = String(value || "photo.jpg")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120);
  return cleaned.toLowerCase().endsWith(".jpg") ? cleaned : cleaned + ".jpg";
}

function safeEqual_(left, right) {
  const leftText = String(left || "");
  const rightText = String(right || "");
  let mismatch = leftText.length ^ rightText.length;
  const length = Math.max(leftText.length, rightText.length);
  for (let index = 0; index < length; index += 1) {
    mismatch |= (leftText.charCodeAt(index) || 0) ^ (rightText.charCodeAt(index) || 0);
  }
  return mismatch === 0;
}

function response_(payload, allowedOrigin) {
  const payloadJson = JSON.stringify(payload).replace(/</g, "\\u003c");
  const originJson = JSON.stringify(allowedOrigin);
  return HtmlService
    .createHtmlOutput(
      "<!doctype html><meta charset=\"utf-8\"><script>window.parent.postMessage(" +
        payloadJson + "," + originJson + ");<\/script>"
    )
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
