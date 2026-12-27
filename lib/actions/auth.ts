"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { allowed, clientIp, TOO_MANY } from "../rate-limit";
import { emailSchema, loginSchema, newPasswordSchema, profileSchema, signupSchema } from "../schemas";
import { createClient, requireUser } from "../supabase";
import { failed, fields, invalid, type ActionResult } from "./result";

export async function logIn(formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const ip = await clientIp();
  const email = parsed.data.email.toLowerCase();
  // Tight for one person in one place, looser for each alone so a stranger can't easily lock someone out.
  if (!(await allowed("login", [`${email} ${ip}`, 8, 15], [ip, 50, 15], [email, 40, 60]))) return TOO_MANY;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error?.code === "email_not_confirmed")
    return { message: "Confirm your email first. Open the link we sent you, or sign up again to get a new one." };
  if (error?.code === "invalid_credentials") return { message: "That email and password don't match an account." };
  if (error) return { message: "Couldn't log you in. Wait a moment, then try again." };
  redirect("/dashboard");
}

export async function signUp(formData: FormData): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await allowed("signup", [await clientIp(), 10, 60]))) return TOO_MANY;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(parsed.data);
  if (error?.code === "user_already_exists") return { message: "That email already has an account. Log in instead." };
  if (error?.code === "weak_password") return { errors: { password: ["Choose a stronger password"] } };
  if (error) return { message: "Couldn't create your account. Wait a moment, then try again." };
  // No session means the project requires email confirmation.
  if (!data.session) return { ok: true, message: "Check your email and open the link to finish signing up." };
  redirect("/onboarding");
}

export async function requestPasswordReset(formData: FormData): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  // Per email too, so nobody can flood someone's inbox.
  if (!(await allowed("reset-request", [await clientIp(), 10, 60], [parsed.data.email.toLowerCase(), 3, 60]))) return TOO_MANY;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  // The reply never changes, because an error here can reveal whether the email has an account.
  if (error) console.error(error);
  return { ok: true, message: "If that email has an account, a link is on its way. Check your spam folder too." };
}

export async function resetPassword(token_hash: string, formData: FormData): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await allowed("reset", [await clientIp(), 10, 60]))) return TOO_MANY;
  const supabase = await createClient();
  const { error: linkError } = await supabase.auth.verifyOtp({ type: "recovery", token_hash });
  if (linkError) return { message: "This link has expired or was already used. Request a new one below." };
  const { error } = await supabase.auth.updateUser(parsed.data);
  // Choosing the current password again is fine: they can log in with it.
  if (error && error.code !== "same_password") {
    await supabase.auth.signOut({ scope: "local" });
    return { message: "That password wasn't accepted. Request a new link below and choose a stronger one." };
  }
  // Whoever else was logged in shouldn't stay in after a reset.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/dashboard");
}

export async function deleteAccount(formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/login");
  if (!(await allowed("delete-account", [userId, 5, 15]))) return TOO_MANY;
  const { error: passwordError } = await supabase.auth.signInWithPassword({
    email: data.user.email,
    password: String(formData.get("password") ?? ""),
  });
  if (passwordError) return { errors: { password: ["That isn't your current password"] } };
  // Files don't cascade with the database rows, so the photo goes first.
  const { error: photoError } = await supabase.storage.from("avatars").remove([`${userId}/photo`]);
  const { error } = photoError ? { error: photoError } : await supabase.rpc("delete_own_account");
  if (error) {
    console.error(error);
    return { message: "Your account wasn't deleted. Try again." };
  }
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?deleted=1");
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

export async function setEmailReminders(on: boolean): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("profiles").update({ email_reminders: on === true }).eq("user_id", userId);
  if (error) return failed(error);
  revalidatePath("/settings");
  return { ok: true, message: on ? "Reminders are on." : "Reminders are off." };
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
