"use client";
// "Copy address" button: puts the email address on the clipboard and says
// "Copied!" for two seconds.
import { useState } from "react";

export default function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setFailed(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (old browser or no permission): ask them to copy by hand.
      setFailed(true);
    }
  }

  return (
    <button type="button" onClick={copy} className="btn-ghost flex-1 !border-ink/40 !text-ink hover:!border-ink">
      <span aria-live="polite">{copied ? "Copied!" : failed ? "Select it above to copy" : "Copy address"}</span>
    </button>
  );
}
