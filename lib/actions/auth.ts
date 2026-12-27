"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { loginSchema, profileSchema, signupSchema } from "../schemas";
import { createClient, requireUser } from "../supabase";
import { failed, fields, invalid, type ActionResult } from "./result";

export async function logIn(formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error?.code === "email_not_confirmed")
    return { message: "Confirm your email first. Open the link we sent you, then log in." };
  if (error?.code === "invalid_credentials") return { message: "That email and password don't match an account." };
  if (error) return { message: "Couldn't log you in. Wait a moment, then try again." };
  redirect("/dashboard");
}

export async function signUp(formData: FormData): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${(await headers()).get("origin")}/auth/callback` },
  });
  if (error?.code === "user_already_exists") return { message: "That email already has an account. Log in instead." };
  if (error?.code === "weak_password") return { errors: { password: ["Choose a stronger password"] } };
  if (error) return { message: "Couldn't create your account. Wait a moment, then try again." };
  // No session means the project requires email confirmation.
  if (!data.session) return { ok: true, message: "Check your email and open the link to finish signing up." };
  redirect("/onboarding");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function createProfile(formData: FormData): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsed = profileSchema.safeParse(fields(formData, ["primary_platforms"]));
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase.from("profiles").insert(parsed.data);
  // 23505: the profile already exists, for example after a double tap.
  if (error && error.code !== "23505") return failed(error);
  redirect("/dashboard");
}

export async function updateProfile(formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const parsed = profileSchema.safeParse(fields(formData, ["primary_platforms"]));
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase.from("profiles").update(parsed.data).eq("user_id", userId);
  if (error) return failed(error);
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}
