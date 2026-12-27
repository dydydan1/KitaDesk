import type { Metadata } from "next";
import Link from "next/link";
import { Field, Form, Submit } from "@/components/form";
import { requestPasswordReset } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="mb-2">Reset your password</h1>
      <p className="mb-6 text-muted">We&apos;ll email you a link to choose a new one.</p>
      <Form action={requestPasswordReset}>
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Submit>Email me a link</Submit>
      </Form>
      <p className="mt-8"><Link href="/login" className="link">Back to log in</Link></p>
    </>
  );
}
