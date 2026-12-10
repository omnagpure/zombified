"use client";
// Cover image picker. The image is uploaded straight from the browser to
// Supabase Storage (into the folder named after your user id, which the
// storage rules require). The resulting public URL goes into a hidden form
// field, and the server checks it again when the story is saved.
import { useState } from "react";
import { COVER_MAX_BYTES, COVER_TYPES } from "@/lib/stories";
import { createClient } from "@/lib/supabase/client";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export default function CoverUpload({
  userId,
  initialUrl,
  onUploadingChange,
}: {
  userId: string;
  initialUrl: string | null;
  // Lets the form disable its buttons while an upload is in progress.
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const [url, setUrl] = useState<string | null>(initialUrl);
  const [uploading, setUploadingState] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setUploading(value: boolean) {
    setUploadingState(value);
    onUploadingChange?.(value);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still triggers this
    if (!file) return;

    // Quick checks in the browser (Supabase enforces these too).
    if (!COVER_TYPES.includes(file.type)) {
      setError("Please choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > COVER_MAX_BYTES) {
      setError("That image is bigger than 2 MB. Try a smaller one.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      // A random file name, so uploads never overwrite each other.
      const path = `${userId}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
      const { error: uploadError } = await supabase.storage
        .from("covers")
        .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("covers").getPublicUrl(path);
      setUrl(data.publicUrl);
    } catch (err) {
      console.error(err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <span className="mb-1 block text-sm font-medium">
        Cover image <span className="text-muted">(optional)</span>
      </span>

      {/* This is what actually gets sent with the form */}
      <input type="hidden" name="cover_url" value={url ?? ""} />

      {url ? (
        <div className="relative overflow-hidden rounded-md border border-edge">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Cover preview" className="aspect-[2/1] w-full object-cover" />
          <button
            type="button"
            onClick={() => setUrl(null)}
            className="absolute right-2 top-2 rounded-md bg-background/80 px-3 py-1 text-sm hover:bg-background"
          >
            Remove
          </button>
        </div>
      ) : (
        <label className="flex aspect-[3/1] cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-edge text-sm text-muted transition-colors hover:border-toxic hover:text-foreground">
          {uploading ? "Uploading…" : "Click to choose an image (JPG, PNG or WebP, max 2 MB)"}
          <input
            type="file"
            accept={COVER_TYPES.join(",")}
            onChange={handleFile}
            disabled={uploading}
            className="sr-only"
          />
        </label>
      )}

      {error && <p className="mt-2 text-sm text-blood-bright">{error}</p>}
    </div>
  );
}
