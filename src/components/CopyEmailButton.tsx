"use client";
// "Copy" button: puts a piece of text (an email address, a UPI ID...) on the
// clipboard and says "Copied!" for two seconds.
import { useState } from "react";

export default function CopyEmailButton({
  email,
  label = "Copy address",
}: {
  email: string; // the text to copy
  label?: string; // what the button says before it's clicked
}) {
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
      <span aria-live="polite">{copied ? "Copied!" : failed ? "Select it above to copy" : label}</span>
    </button>
  );
}
