"use client";

import Image from "next/image";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function CoverUpload({
  userId,
  initialUrl,
}: {
  userId: string;
  initialUrl: string;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setMessage("Choose an image smaller than 12 MB.");
      return;
    }
    setBusy(true);
    setMessage("Preparing your cover…");
    try {
      const bitmap = await createImageBitmap(file);
      const side = Math.min(bitmap.width, bitmap.height * 2 / 3);
      const sx = (bitmap.width - side) / 2;
      const sy = (bitmap.height - side * 3 / 2) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 600;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing is unavailable.");
      context.drawImage(bitmap, sx, sy, side, side * 1.5, 0, 0, 400, 600);
      bitmap.close();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("The cover could not be resized.")), "image/webp", 0.84),
      );
      if (blob.size > 2 * 1024 * 1024) throw new Error("The resized cover must be 2 MB or smaller.");
      const client = createClient();
      const path = `${userId}/${crypto.randomUUID()}.webp`;
      const { error } = await client.storage.from("covers").upload(path, blob, {
        contentType: "image/webp",
        upsert: false,
      });
      if (error) throw new Error(error.message);
      const { data } = client.storage.from("covers").getPublicUrl(path);
      setUrl(data.publicUrl);
      setMessage("Cover uploaded. Save story details to keep it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The cover could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="relative aspect-[2/3] w-28 overflow-hidden rounded-[14px] border border-white/20 bg-white/5">
        {url ? <Image src={url} alt="Story cover preview" fill unoptimized sizes="112px" className="object-cover" /> : (
          <div className="grid h-full place-items-center px-2 text-center text-xs text-[var(--text-muted)]">Cover preview</div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/20 bg-white/5 px-4 text-sm font-medium hover:bg-white/10 focus-within:outline-2 focus-within:outline-[var(--gold)]">
          {busy ? "Uploading…" : "Upload cover"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Upload story cover"
            disabled={busy}
            onChange={(event) => upload(event.target.files?.[0])}
          />
        </label>
        <input type="hidden" name="coverUrl" value={url} />
        <p className="text-xs leading-5 text-[var(--text-muted)]">Center-cropped to 2:3 and resized to 400 × 600 WebP. Maximum 2 MB after resizing.</p>
        {message && <p className="text-xs text-[var(--text-soft)]" role="status">{message}</p>}
      </div>
    </div>
  );
}
