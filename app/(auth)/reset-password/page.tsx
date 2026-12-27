import type { Metadata } from "next";
import Link from "next/link";
import { Field, Form, Submit } from "@/components/form";
import { resetPassword } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Choose a new password" };

/** Where the link in supabase/templates/recovery.html lands. The token is only used once the form is sent. */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  return (
    <>
      <h1 className="mb-6">Choose a new password</h1>
      {typeof token === "string" ? (
        <Form action={resetPassword.bind(null, token)}>
          <Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters" />
          <Submit>Save password</Submit>
        </Form>
      ) : (
        <p>This link is incomplete. Open it from the email again, or request a new one.</p>
      )}
      <p className="mt-8"><Link href="/forgot-password" className="link">Request a new link</Link></p>
    </>
  );
}
