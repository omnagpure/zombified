// Profile settings: limits and form validation.
// Safe to use on the server and in the browser (no secrets here).

// Same limits as the database (see the settings migration).
export const PEN_NAME_MIN = 2;
export const PEN_NAME_MAX = 40;
export const BIO_MAX = 280;

export type ProfileInput = { displayName: string; bio: string | null };

export type ProfileValidation =
  | { ok: true; data: ProfileInput }
  | { ok: false; error: string };

// Checks the settings form. Runs on the SERVER before saving.
export function validateProfileForm(formData: FormData): ProfileValidation {
  // Squash runs of spaces ("Night   Owl" -> "Night Owl").
  const displayName = String(formData.get("display_name") ?? "").replace(/\s+/g, " ").trim();
  // Bios may have line breaks, but at most one blank line in a row.
  const bioRaw = String(formData.get("bio") ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (displayName.length < PEN_NAME_MIN)
    return { ok: false, error: `Your pen name needs at least ${PEN_NAME_MIN} characters.` };
  if (displayName.length > PEN_NAME_MAX)
    return { ok: false, error: `Your pen name can be at most ${PEN_NAME_MAX} characters.` };
  if (bioRaw.length > BIO_MAX)
    return { ok: false, error: `Your bio can be at most ${BIO_MAX} characters.` };

  return { ok: true, data: { displayName, bio: bioRaw || null } };
}
