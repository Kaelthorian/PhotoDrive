export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp"
]);

export function isConfigured(config) {
  if (!config) return false;

  try {
    const url = new URL(config.appsScriptUrl);
    return (
      url.protocol === "https:" &&
      url.hostname === "script.google.com" &&
      url.pathname.includes("/macros/s/") &&
      url.pathname.endsWith("/exec") &&
      /^[a-z0-9][a-z0-9-]{1,63}$/i.test(config.eventId) &&
      typeof config.eventKey === "string" &&
      config.eventKey.length >= 12 &&
      config.eventKey !== "CHANGE_ME"
    );
  } catch {
    return false;
  }
}

export function isTrustedAppsScriptOrigin(origin) {
  try {
    const { protocol, hostname } = new URL(origin);
    return (
      protocol === "https:" &&
      (hostname === "script.google.com" ||
        hostname === "script.googleusercontent.com" ||
        hostname.endsWith(".googleusercontent.com"))
    );
  } catch {
    return false;
  }
}

export function makePhotoFilename(eventId, date = new Date()) {
  const stamp = date.toISOString().replace(/[:.]/g, "-");
  const random = crypto.getRandomValues(new Uint32Array(1))[0]
    .toString(36)
    .padStart(6, "0")
    .slice(0, 6);
  return `${eventId}-${stamp}-${random}.jpg`;
}

export function dataUrlPayload(dataUrl) {
  const marker = ";base64,";
  const markerIndex = dataUrl.indexOf(marker);
  if (!dataUrl.startsWith("data:image/") || markerIndex === -1) {
    throw new Error("La foto no tiene un formato válido.");
  }
  return dataUrl.slice(markerIndex + marker.length);
}

export function calculateContainedSize(width, height, maxEdge) {
  if (width <= 0 || height <= 0 || maxEdge <= 0) {
    throw new RangeError("Las dimensiones deben ser positivas.");
  }

  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}
