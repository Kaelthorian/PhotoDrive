# PhotoDrive

PhotoDrive es una web móvil para abrir desde un QR, sacar varias fotos y enviarlas a una carpeta de Google Drive administrada por el dueño del evento.

La solución separa dos responsabilidades:

- `web/`: frontend estático compatible con GitHub Pages.
- `apps-script/`: receptor de subidas que se despliega como Google Apps Script y escribe en Google Drive.

Esta separación evita guardar credenciales de Google en el sitio público. El código compartido en el navegador nunca contiene una contraseña, una clave privada ni un token OAuth de Google.

## Puesta en marcha

1. Desplegá `apps-script/Code.gs` como aplicación web de Google Apps Script siguiendo [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
2. Configurá `web/config.js` con la URL del despliegue, el identificador del evento y una clave compartida para reducir subidas accidentales.
3. Publicá la carpeta `web/` con el workflow de GitHub Pages incluido.
4. Generá un QR con la URL pública de GitHub Pages y probalo en un teléfono real.

> La clave del evento forma parte del frontend público y no es un secreto fuerte. Para un enlace público o de gran difusión se recomienda agregar protección antiabuso y límites de carga; ver [docs/CODE_AUDIT.md](docs/CODE_AUDIT.md).
