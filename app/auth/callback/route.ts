import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase";

/** Where the link in supabase/templates/confirmation.html lands. */
export async function GET(request: NextRequest) {
  const token_hash = request.nextUrl.searchParams.get("token");
  if (token_hash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash });
    if (!error) redirect("/dashboard");
  }
  // Expired, or already used: some email apps open links to scan them, which confirms the address.
  redirect("/login?link=used");
}
