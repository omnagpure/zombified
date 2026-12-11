"use client";
// Cover image picker. The image is uploaded straight from the browser to
// Supabase Storage (into the folder named after your user id, which the
// storage rules require). The resulting public URL goes into a hidden form
// field, and the server checks it again when the story is saved.
import { useState } from "react";
import { COVER_MAX_BYTES, COVER_TYPES, detectImageType } from "@/lib/stories";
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

    // Look inside the file: is it REALLY an image? (A renamed file can claim
    // to be "image/jpeg" without being one.) The server checks again on save.
    const realType = detectImageType(new Uint8Array(await file.slice(0, 32).arrayBuffer()));
    if (!realType) {
      setError("That file isn't a real JPG, PNG or WebP image. Try another one.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      // A random file name, so uploads never overwrite each other. The
      // extension and type come from the real file contents.
      const path = `${userId}/${crypto.randomUUID()}.${EXTENSIONS[realType]}`;
      const { error: uploadError } = await supabase.storage
        .from("covers")
        .upload(path, file, { contentType: realType, cacheControl: "31536000" });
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
      <span className="mb-2 block font-type text-xs uppercase tracking-[0.25em] text-muted">
        Cover photo <span className="normal-case tracking-normal">(optional)</span>
      </span>

      {/* This is what actually gets sent with the form */}
      <input type="hidden" name="cover_url" value={url ?? ""} />

      {url ? (
        <div className="polaroid relative mx-auto max-w-md -rotate-1 animate-rise">
          <span aria-hidden="true" className="tape -top-3 left-1/2 -translate-x-1/2" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Cover preview" className="aspect-[2/1] w-full object-cover" />
          <button
            type="button"
            onClick={() => setUrl(null)}
            className="absolute bottom-1 right-2 font-hand text-xl text-ink-muted hover:text-blood"
          >
            remove ✕
          </button>
        </div>
      ) : (
        <label className="group flex aspect-[3/1] cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border-2 border-dashed border-edge text-center transition-colors hover:border-toxic">
          <span className="font-hand text-2xl text-muted transition-colors group-hover:text-toxic">
            {uploading ? "developing the photo…" : "+ pin a photo here"}
          </span>
          <span className="font-type text-[0.7rem] uppercase tracking-widest text-muted/70">
            JPG, PNG or WebP · max 2 MB
          </span>
          <input
            type="file"
            accept={COVER_TYPES.join(",")}
            onChange={handleFile}
            disabled={uploading}
            className="sr-only"
          />
        </label>
      )}

      {error && <p className="mt-2 font-type text-sm text-blood-bright">{error}</p>}
    </div>
  );
}
