/**
 * Image normalization and client-side compression utilities.
 * Ensures uploaded photos stay lightweight for MongoDB/JSON storage
 * and detects unsupported local OS filesystem paths (e.g. C:\..., file://...).
 */

const LOCAL_OS_PATH_RE = /^(?:[a-zA-Z]:[\\/]|\\\\[^\\]|file:\/\/|\/(?:Users|home|var|tmp|mnt|Volumes)\/)/i;

/**
 * Checks whether a string looks like a local OS file path that browsers block on http(s) origins.
 */
export function isLocalFilePath(raw) {
  if (typeof raw !== "string") return false;
  const cleaned = raw.trim().replace(/^["']|["']$/g, "");
  return LOCAL_OS_PATH_RE.test(cleaned);
}

/**
 * Normalizes an image URL or relative public path for safe browser rendering.
 * Returns "" if empty or if it is an unloadable local OS filesystem path.
 */
export function normalizeImageSrc(raw) {
  if (typeof raw !== "string") return "";
  let s = raw.trim().replace(/^["']|["']$/g, "");
  if (!s) return "";

  if (
    s.startsWith("data:image/") ||
    s.startsWith("blob:") ||
    /^https?:\/\//i.test(s)
  ) {
    return s;
  }

  if (isLocalFilePath(s)) {
    return "";
  }

  // Normalize Windows slashes in relative project paths (e.g. images\vendors\foo.jpg)
  s = s.replace(/\\/g, "/");
  // Strip accidental "frontend/public/" or "public/" prefix
  s = s.replace(/^\/?(?:frontend\/)?public\//i, "/");

  if (!s.startsWith("/")) {
    s = `/${s}`;
  }
  return s;
}

/**
 * Reads an image File, resizes it proportionally inside maxWidth x maxHeight,
 * and returns a compressed base64 data URL suitable for database storage.
 */
export function compressImageFile(file, options = {}) {
  const { maxWidth = 1200, maxHeight = 1200, quality = 0.82 } = options;

  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected."));
      return;
    }

    const isImage =
      (file.type && file.type.startsWith("image/")) ||
      /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name || "");
    if (!isImage) {
      reject(new Error("Please select a valid image file (JPG, PNG, or WebP)."));
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("Image is larger than 15 MB. Please choose a smaller image."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Selected file is not a supported image."));
      img.onload = () => {
        try {
          let { width, height } = img;
          if (!width || !height) {
            reject(new Error("Could not determine image dimensions."));
            return;
          }

          const ratio = Math.min(1, maxWidth / width, maxHeight / height);
          const targetW = Math.max(1, Math.round(width * ratio));
          const targetH = Math.max(1, Math.round(height * ratio));

          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve({
              dataUrl: String(reader.result || ""),
              width,
              height,
              sizeKB: Math.round(file.size / 1024)
            });
            return;
          }

          // Fill white background before JPEG encoding in case source PNG/WebP has transparency
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const isPng = file.type === "image/png" && file.size <= 350 * 1024;
          let dataUrl = isPng
            ? canvas.toDataURL("image/png")
            : canvas.toDataURL("image/jpeg", quality);

          // If still large (> 650 KB base64), re-encode as JPEG at lower quality
          if (dataUrl.length > 650 * 1024) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.7);
          }

          const approxBytes = Math.round((dataUrl.length * 3) / 4);
          resolve({
            dataUrl,
            width: targetW,
            height: targetH,
            sizeKB: Math.max(1, Math.round(approxBytes / 1024))
          });
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}
