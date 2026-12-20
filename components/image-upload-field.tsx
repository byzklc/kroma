"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, RefreshCw, Trash2, UploadCloud } from "lucide-react";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function ImageUploadField({
  name,
  label,
  folder,
  defaultValue = "",
  required = false,
  errors,
}: {
  name: string;
  label: string;
  folder: string;
  defaultValue?: string;
  required?: boolean;
  errors?: string[];
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(defaultValue);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploadError(null);

    if (!ALLOWED_TYPES.has(file.type)) {
      setUploadError("Sadece JPEG, PNG, WebP veya GIF yükleyebilirsin.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError("Dosya boyutu en fazla 5 MB olabilir.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setUploadError(data.error ?? "Görsel yüklenemedi.");
        return;
      }
      setUrl(data.url);
    } catch {
      setUploadError("Yükleme sırasında bağlantı hatası oluştu.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground/90">{label}</span>
        <button
          type="button"
          onClick={() => setShowUrlInput((v) => !v)}
          className="inline-flex items-center gap-1 text-xs text-muted transition hover:text-primary"
        >
          <Link2 className="size-3.5" />
          {showUrlInput ? "URL alanını gizle" : "veya URL yapıştır"}
        </button>
      </div>

      {/* Form submit sırasında sunucuya giden değer */}
      <input type="hidden" name={name} value={url} />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {url ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-background/60 p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Önizleme"
            className="size-16 shrink-0 rounded-lg border border-border object-cover"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="truncate text-xs text-muted">{url}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary disabled:opacity-50"
              >
                {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                Değiştir
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setUrl("");
                  setUploadError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted transition hover:border-rose-400 hover:text-rose-400 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                Kaldır
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-5 text-center transition ${
            dragging
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-background/40 text-muted hover:border-primary/60 hover:text-foreground"
          } disabled:opacity-60`}
        >
          {uploading ? (
            <>
              <Loader2 className="size-6 animate-spin text-primary" />
              <span className="text-xs font-medium text-primary">Yükleniyor…</span>
            </>
          ) : (
            <>
              {dragging ? <ImagePlus className="size-6 text-primary" /> : <UploadCloud className="size-6 text-primary/80" />}
              <span className="text-xs font-medium">Görsel sürükleyip bırak veya dosya seç</span>
              <span className="text-[11px] text-muted/80">JPEG, PNG, WebP, GIF · En fazla 5 MB</span>
            </>
          )}
        </button>
      )}

      {showUrlInput && (
        <input
          type="url"
          value={url}
          required={required}
          onChange={(e) => {
            setUrl(e.target.value);
            setUploadError(null);
          }}
          placeholder="https://..."
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground placeholder:text-muted/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      )}

      {uploadError && <p className="text-xs text-rose-400">{uploadError}</p>}
      {errors?.map((e) => (
        <p key={e} className="text-xs text-orange">
          {e}
        </p>
      ))}
    </div>
  );
}
