import {
  ALLOWED_IMAGE_TYPES,
  calculateContainedSize,
  dataUrlPayload,
  isConfigured,
  isTrustedAppsScriptOrigin,
  makePhotoFilename
} from "./photo-utils.js";

const config = window.PHOTODRIVE_CONFIG || {};
const elements = {
  appName: document.querySelector("#app-name"),
  eventTitle: document.querySelector("#event-title"),
  connectionStatus: document.querySelector("#connection-status"),
  viewfinder: document.querySelector("#viewfinder"),
  camera: document.querySelector("#camera"),
  cameraPlaceholder: document.querySelector("#camera-placeholder"),
  cameraMessage: document.querySelector("#camera-message"),
  startCamera: document.querySelector("#start-camera"),
  takePhoto: document.querySelector("#take-photo"),
  switchCamera: document.querySelector("#switch-camera"),
  choosePhoto: document.querySelector("#choose-photo"),
  filePicker: document.querySelector("#file-picker"),
  canvas: document.querySelector("#photo-canvas"),
  uploadFrame: document.querySelector("#upload-frame"),
  photoList: document.querySelector("#photo-list"),
  photoCount: document.querySelector("#photo-count"),
  emptyState: document.querySelector("#empty-state"),
  toast: document.querySelector("#toast")
};

const state = {
  stream: null,
  facingMode: "environment",
  queue: [],
  cameraStarting: false,
  uploading: false,
  activeUpload: null,
  toastTimer: null
};

function setConnectionStatus() {
  if (!navigator.onLine) {
    elements.connectionStatus.textContent = "Sin conexión";
    elements.connectionStatus.dataset.state = "offline";
    return;
  }

  if (!isConfigured(config)) {
    elements.connectionStatus.textContent = "Sin configurar";
    elements.connectionStatus.dataset.state = "offline";
    return;
  }

  elements.connectionStatus.textContent = "Listo para subir";
  elements.connectionStatus.dataset.state = "online";
}

function showToast(message) {
  clearTimeout(state.toastTimer);
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  state.toastTimer = setTimeout(() => {
    elements.toast.hidden = true;
  }, 4200);
}

function stopCamera() {
  state.stream?.getTracks().forEach((track) => track.stop());
  state.stream = null;
  elements.camera.srcObject = null;
  elements.takePhoto.disabled = true;
  elements.switchCamera.disabled = true;
}

async function startCamera({ userInitiated = false } = {}) {
  if (!navigator.mediaDevices?.getUserMedia) {
    elements.cameraMessage.textContent = "Este navegador no permite cámara directa. Podés elegir una foto del teléfono.";
    elements.startCamera.textContent = "Elegir foto";
    elements.startCamera.onclick = () => elements.filePicker.click();
    return;
  }

  if (state.cameraStarting) return;
  state.cameraStarting = true;
  stopCamera();
  elements.startCamera.disabled = true;
  elements.cameraMessage.textContent = "Abriendo cámara…";

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: state.facingMode },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    });

    state.stream = stream;
    elements.camera.srcObject = stream;
    await elements.camera.play();
    elements.cameraPlaceholder.hidden = true;
    elements.takePhoto.disabled = false;
    elements.switchCamera.disabled = stream.getVideoTracks().length === 0;
    elements.viewfinder.dataset.mirrored = String(state.facingMode === "user");
  } catch (error) {
    const denied = error?.name === "NotAllowedError" || error?.name === "SecurityError";
    elements.cameraPlaceholder.hidden = false;
    elements.cameraMessage.textContent = denied
      ? "El navegador necesita tu permiso. Tocá el botón para habilitar la cámara."
      : "No pudimos abrir la cámara. También podés elegir una foto del teléfono.";
    elements.startCamera.textContent = userInitiated ? "Intentar de nuevo" : "Abrir cámara";
  } finally {
    elements.startCamera.disabled = false;
    state.cameraStarting = false;
  }
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo procesar la foto."))),
      "image/jpeg",
      quality
    );
  });
}

async function captureCurrentFrame() {
  const width = elements.camera.videoWidth;
  const height = elements.camera.videoHeight;
  if (!width || !height) {
    showToast("La cámara todavía se está preparando.");
    return;
  }

  const size = calculateContainedSize(width, height, config.maxEdge || 1920);
  elements.canvas.width = size.width;
  elements.canvas.height = size.height;
  const context = elements.canvas.getContext("2d", { alpha: false });

  if (state.facingMode === "user") {
    context.translate(size.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(elements.camera, 0, 0, size.width, size.height);
  const blob = await canvasToBlob(elements.canvas, config.jpegQuality || 0.86);
  addPhoto(blob);
}

async function normalizeSelectedImage(file) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Elegí una imagen JPG, PNG o WebP.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const size = calculateContainedSize(bitmap.width, bitmap.height, config.maxEdge || 1920);
    elements.canvas.width = size.width;
    elements.canvas.height = size.height;
    const context = elements.canvas.getContext("2d", { alpha: false });
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    return await canvasToBlob(elements.canvas, config.jpegQuality || 0.86);
  } finally {
    bitmap.close();
  }
}

function addPhoto(blob) {
  const item = {
    id: crypto.randomUUID(),
    blob,
    filename: makePhotoFilename(config.eventId || "evento"),
    previewUrl: URL.createObjectURL(blob),
    status: "queued",
    message: "Esperando para subir"
  };
  state.queue.unshift(item);
  renderQueue();
  processQueue();
}

function renderQueue() {
  elements.photoList.replaceChildren();
  elements.emptyState.hidden = state.queue.length > 0;
  elements.photoCount.textContent = `${state.queue.length} ${state.queue.length === 1 ? "foto" : "fotos"}`;

  for (const item of state.queue) {
    const row = document.createElement("li");
    row.className = "photo-item";

    const image = document.createElement("img");
    image.src = item.previewUrl;
    image.alt = "Foto capturada en esta sesión";

    const info = document.createElement("div");
    info.className = "photo-info";
    const name = document.createElement("p");
    name.className = "photo-name";
    name.textContent = item.filename;
    const status = document.createElement("p");
    status.className = "photo-state";
    status.dataset.state = item.status;
    status.textContent = item.message;
    info.append(name, status);
    row.append(image, info);

    if (item.status === "error") {
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "retry-button";
      retry.textContent = "Reintentar";
      retry.addEventListener("click", () => {
        item.status = "queued";
        item.message = "Esperando para subir";
        renderQueue();
        processQueue();
      });
      row.append(retry);
    }

    elements.photoList.append(row);
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("No se pudo leer la foto."));
    reader.readAsDataURL(blob);
  });
}

function submitToAppsScript(item, base64) {
  return new Promise((resolve, reject) => {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = config.appsScriptUrl;
    form.target = elements.uploadFrame.name;
    form.hidden = true;

    const fields = {
      requestId: item.id,
      eventId: config.eventId,
      eventKey: config.eventKey,
      filename: item.filename,
      mimeType: "image/jpeg",
      data: base64
    };

    for (const [name, value] of Object.entries(fields)) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("La subida tardó demasiado. Revisá tu conexión antes de reintentar."));
    }, config.uploadTimeoutMs || 60000);

    function onMessage(event) {
      if (!isTrustedAppsScriptOrigin(event.origin)) return;
      if (event.data?.source !== "photodrive-upload" || event.data?.requestId !== item.id) return;
      cleanup();
      event.data.ok ? resolve(event.data) : reject(new Error(event.data.message || "No se pudo guardar la foto."));
    }

    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      form.remove();
    }

    window.addEventListener("message", onMessage);
    document.body.append(form);
    form.submit();
  });
}

async function processQueue() {
  if (state.uploading || !navigator.onLine) return;
  const item = state.queue.find((candidate) => candidate.status === "queued");
  if (!item) return;

  if (!isConfigured(config)) {
    item.status = "error";
    item.message = "El álbum todavía no está configurado";
    renderQueue();
    showToast("Falta configurar el destino de Google Drive.");
    return;
  }

  state.uploading = true;
  state.activeUpload = item.id;
  item.status = "uploading";
  item.message = "Subiendo al álbum…";
  renderQueue();

  try {
    const dataUrl = await blobToDataUrl(item.blob);
    await submitToAppsScript(item, dataUrlPayload(dataUrl));
    item.status = "done";
    item.message = "Guardada en el álbum";
    showToast("Foto guardada. ¡Podés sacar otra!");
  } catch (error) {
    item.status = "error";
    item.message = error instanceof Error ? error.message : "No se pudo subir";
  } finally {
    state.uploading = false;
    state.activeUpload = null;
    renderQueue();
    processQueue();
  }
}

async function onFilePicked(event) {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;

  try {
    addPhoto(await normalizeSelectedImage(file));
  } catch (error) {
    showToast(error instanceof Error ? error.message : "No se pudo procesar la foto.");
  }
}

function hasPendingUploads() {
  return state.queue.some(({ status }) => status === "queued" || status === "uploading");
}

elements.appName.textContent = config?.appName || "PhotoDrive";
elements.eventTitle.textContent = config?.eventName || "Compartí tus fotos";
document.title = `${config?.eventName || "Compartí tus fotos"} · ${config?.appName || "PhotoDrive"}`;
setConnectionStatus();

elements.startCamera.addEventListener("click", () => startCamera({ userInitiated: true }));
elements.takePhoto.addEventListener("click", () => captureCurrentFrame().catch(() => showToast("No se pudo sacar la foto.")));
elements.choosePhoto.addEventListener("click", () => elements.filePicker.click());
elements.filePicker.addEventListener("change", onFilePicked);
elements.switchCamera.addEventListener("click", async () => {
  state.facingMode = state.facingMode === "environment" ? "user" : "environment";
  await startCamera({ userInitiated: true });
});

window.addEventListener("online", () => {
  setConnectionStatus();
  processQueue();
});
window.addEventListener("offline", setConnectionStatus);
window.addEventListener("beforeunload", (event) => {
  if (!hasPendingUploads()) return;
  event.preventDefault();
  event.returnValue = "";
});
window.addEventListener("pagehide", stopCamera);
window.addEventListener("pageshow", () => {
  if (!state.stream && !state.cameraStarting) startCamera();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

startCamera();
