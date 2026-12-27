import type { Metadata } from "next";
import Link from "next/link";
import { Field, Form, Submit } from "@/components/form";
import { ProfileFields } from "@/components/profile-fields";
import { PageHeader } from "@/components/ui";
import { deleteAccount, logOut, setEmailReminders, updateProfile } from "@/lib/actions/auth";
import { getProfile } from "@/lib/data";
import { remindersEnabled } from "@/lib/reminders";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile } = await getProfile();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />
      <Form action={updateProfile} className="panel space-y-5 p-5 sm:p-6">
        <ProfileFields profile={profile} />
        <Submit>Save settings</Submit>
      </Form>
      {remindersEnabled() && (
        <section className="panel mt-6 space-y-3 p-5 sm:p-6">
          <h2>Email reminders</h2>
          <p className="max-w-prose">
            {profile.email_reminders ? "On." : "Off."} A morning email when content or a payment is due, a payment is
            late, or usage rights are ending.
          </p>
          <Form action={setEmailReminders.bind(null, !profile.email_reminders)} className="">
            <Submit className="btn-quiet">{profile.email_reminders ? "Turn off reminders" : "Turn on reminders"}</Submit>
          </Form>
        </section>
      )}
      <form action={logOut} className="mt-6 flex flex-wrap gap-3">
        <Link href="/billing" className="btn btn-quiet">Plan and billing</Link>
        <button className="btn btn-quiet">Log out</button>
      </form>
      <details className="mt-10 border-t border-line pt-4">
        <summary className="flex min-h-11 w-fit items-center font-semibold text-sili">Delete account</summary>
        <p className="mt-2 mb-4 max-w-prose">
          This permanently deletes your profile, deals, payment records and rate card. It can&apos;t be undone.
        </p>
        <Form action={deleteAccount} className="max-w-sm space-y-4">
          <Field label="Enter your password to confirm" name="password" type="password" autoComplete="current-password" />
          <Submit className="btn-danger">Delete my account</Submit>
        </Form>
      </details>
      <p className="mt-6 flex gap-4 text-sm">
        <Link href="/privacy" className="link">Privacy</Link>
        <Link href="/terms" className="link">Terms</Link>
      </p>
    </div>
  );
}
