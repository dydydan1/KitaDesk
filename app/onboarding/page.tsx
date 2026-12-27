import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Form, Submit } from "@/components/form";
import { ProfileFields } from "@/components/profile-fields";
import { createProfile } from "@/lib/actions/auth";
import { requireUser } from "@/lib/supabase";

export const metadata: Metadata = { title: "Set up your workspace" };

export default async function OnboardingPage() {
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.from("profiles").select("user_id").eq("user_id", userId).maybeSingle();
  if (data) redirect("/dashboard");
  return (
    <main className="mx-auto max-w-xl px-5 py-10 sm:py-16">
      <h1>Set up your workspace</h1>
      <p className="mt-2 mb-8 text-muted">You can change these later in Settings. Next, add your first deal.</p>
      <Form action={createProfile}>
        <ProfileFields />
        <Submit className="btn-main">Continue</Submit>
      </Form>
    </main>
  );
}
