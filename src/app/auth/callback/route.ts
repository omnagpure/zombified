// Step 2 of Google sign-in. After the user approves on Google's page,
// Google -> Supabase -> sends the browser here with a one-time `code`.
// We swap that code for a real session (saved in cookies), then continue
// to the page the user wanted (`next`).
import { type NextRequest, NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Signed in! (The database trigger has created their profile.)
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("Could not finish sign-in:", error);
  }

  // No code, the user cancelled on Google, or the code was invalid/expired.
  return NextResponse.redirect(`${origin}/login?error=callback_failed`);
}
