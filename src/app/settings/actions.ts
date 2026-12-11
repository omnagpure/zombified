"use server";
// Server Actions for the settings page: save pen name + bio, delete account.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { validateProfileForm } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export type ProfileFormState =
  | { status: "idle" }
  | { status: "saved" }
  | { status: "error"; message: string };

// --- Pen name + bio -------------------------------------------------------
export async function updateProfile(
  _prev: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Your session expired. Please sign in again." };

  const result = validateProfileForm(formData);
  if (!result.ok) return { status: "error", message: result.error };

  const supabase = await createClient();
  // RLS also makes sure this only ever changes YOUR row.
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: result.data.displayName, bio: result.data.bio })
    .eq("id", user.id);

  if (error) {
    console.error("updateProfile failed:", error.message);
    return { status: "error", message: "Couldn't save your profile. Please try again." };
  }

  // Your name appears everywhere (header, story cards, author page), so
  // refresh every page.
  revalidatePath("/", "layout");
  return { status: "saved" };
}

// --- Delete account -------------------------------------------------------
export type DeleteState = { error: string | null };

export async function deleteAccount(
  _prev: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session expired. Please sign in again." };

  // The person must type DELETE, so this can't happen by accident.
  if (String(formData.get("confirm") ?? "").trim() !== "DELETE") {
    return { error: "Type DELETE (in capitals) to confirm." };
  }

  const supabase = await createClient();

  // 1. Delete your cover images. They are files in covers/<your id>/, not
  //    database rows, so the database can't remove them by itself.
  //    (Best effort: a leftover file is harmless, so we carry on if it fails.)
  const folder = user.id;
  for (;;) {
    const { data: files, error } = await supabase.storage
      .from("covers")
      .list(folder, { limit: 100 });
    if (error) {
      console.error("deleteAccount: listing covers failed:", error.message);
      break;
    }
    if (!files || files.length === 0) break;
    const { error: removeError } = await supabase.storage
      .from("covers")
      .remove(files.map((f) => `${folder}/${f.name}`));
    if (removeError) {
      console.error("deleteAccount: removing covers failed:", removeError.message);
      break;
    }
    if (files.length < 100) break; // that was the last batch
  }

  // 2. Delete the account. The database removes your profile, stories and
  //    likes with it (see delete_my_account in the migrations).
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("deleteAccount failed:", error.message);
    return { error: "Couldn't delete your account. Please try again." };
  }

  // 3. Clear the (now useless) login cookies and go home.
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/?farewell=1");
}
