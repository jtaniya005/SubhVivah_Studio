import { useEffect, useId, useRef, useState } from "react";
import { compressImageFile, isLocalFilePath, normalizeImageSrc } from "../utils/imageUtils";

/**
 * Reusable Admin CMS image field supporting both direct file upload (compressed to data URL)
 * and web URL / public path entry with live preview and broken-path warnings.
 */
export default function ImageUploadField({
  label = "Image",
  value = "",
  onChange,
  placeholder = "/images/vendors/rang-mahal.jpg or https://...",
  inputStyle,
  labelStyle,
  onErrorToast
}) {
  const inputId = useId();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [uploadMeta, setUploadMeta] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const trimmed = String(value || "").trim();
  const isLocalPath = isLocalFilePath(trimmed);
  const previewSrc = normalizeImageSrc(trimmed);
  const isDataUrl = previewSrc.startsWith("data:image/");

  useEffect(() => {
    setPreviewError(false);
  }, [trimmed]);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { dataUrl, width, height, sizeKB } = await compressImageFile(file);
      onChange(dataUrl);
      setPreviewError(false);
      setUploadMeta(`${file.name} (${width}×${height}, ${sizeKB} KB)`);
    } catch (err) {
      const msg = err?.message || "Failed to process image.";
      if (onErrorToast) onErrorToast(msg, "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {label && (
        <label htmlFor={inputId} style={labelStyle}>
          {label}
        </label>
      )}

      <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
        <input
          id={inputId}
          type="text"
          value={isDataUrl ? "" : value}
          onChange={(e) => {
            setUploadMeta("");
            onChange(e.target.value);
          }}
          style={{ ...inputStyle, flex: "1 1 200px" }}
          placeholder={isDataUrl ? "Uploaded image stored (paste URL to replace)" : placeholder}
        />

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          style={{
            padding: "9px 14px",
            borderRadius: "8px",
            border: "1px solid #4C1544",
            background: "#F9EFF6",
            color: "#4C1544",
            fontWeight: 700,
            fontSize: "0.82rem",
            cursor: uploading ? "wait" : "pointer",
            whiteSpace: "nowrap"
          }}
        >
          {uploading ? "Processing..." : "Upload Image"}
        </button>

        {trimmed && (
          <button
            type="button"
            onClick={() => {
              setUploadMeta("");
              onChange("");
            }}
            style={{
              padding: "9px 11px",
              borderRadius: "8px",
              border: "1px solid #FECACA",
              background: "#FEF2F2",
              color: "#B91C1C",
              fontWeight: 600,
              fontSize: "0.8rem",
              cursor: "pointer"
            }}
          >
            Clear
          </button>
        )}
      </div>

      {isLocalPath && (
        <div
          style={{
            padding: "8px 10px",
            borderRadius: "8px",
            background: "#FEF3C7",
            border: "1px solid #F59E0B",
            color: "#92400E",
            fontSize: "0.8rem",
            lineHeight: 1.4
          }}
        >
          Local computer paths (like <code>C:\...</code>) cannot be loaded by browsers. Please click{" "}
          <b>Upload Image</b> to select the photo directly, or enter a web URL (<code>https://...</code>).
        </div>
      )}

      {!isLocalPath && previewSrc && previewError && (
        <div
          style={{
            padding: "8px 10px",
            borderRadius: "8px",
            background: "#FEF2F2",
            border: "1px solid #FECACA",
            color: "#B91C1C",
            fontSize: "0.8rem",
            lineHeight: 1.4
          }}
        >
          Could not load image from <code>{isDataUrl ? "uploaded file" : previewSrc}</code>. Try clicking{" "}
          <b>Upload Image</b> to upload the file directly.
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer?.files?.[0];
          if (file) handleFile(file);
        }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          padding: "8px 10px",
          borderRadius: "10px",
          border: dragOver ? "2px dashed #4C1544" : "1px dashed #D8CBBF",
          background: dragOver ? "#F9EFF6" : "#FCF9F7"
        }}
      >
        {previewSrc && !previewError ? (
          <img
            src={previewSrc}
            alt="Preview"
            onError={() => setPreviewError(true)}
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "8px",
              objectFit: "cover",
              border: "1px solid #E5D9CF",
              flexShrink: 0
            }}
          />
        ) : (
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "8px",
              background: "#EFE6DF",
              color: "#6D5B69",
              display: "grid",
              placeItems: "center",
              fontSize: "0.72rem",
              fontWeight: 700,
              textAlign: "center",
              flexShrink: 0
            }}
          >
            No Img
          </div>
        )}

        <div style={{ fontSize: "0.78rem", color: "#533A4E", lineHeight: 1.4 }}>
          {isDataUrl ? (
            <>
              <div style={{ fontWeight: 700, color: "#166050" }}>✓ Uploaded image ready</div>
              <div>{uploadMeta || "Stored securely with this record. Click Save/Update to publish."}</div>
            </>
          ) : previewSrc && !previewError ? (
            <>
              <div style={{ fontWeight: 700, color: "#2E0A2A" }}>Image Preview Active</div>
              <div style={{ wordBreak: "break-all" }}>
                Drag &amp; drop a new image here or click <b>Upload Image</b> to replace.
              </div>
            </>
          ) : (
            <div>
              Drag &amp; drop an image file here, click <b>Upload Image</b>, or paste a valid <code>https://</code>{" "}
              / <code>/images/...</code> URL.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
