import type { Metadata } from "next";
import Link from "next/link";
import { Field, Form, Submit } from "@/components/form";
import { signUp } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <>
      <h1 className="mb-6">Create an account</h1>
      <Form action={signUp}>
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters" />
        <Submit>Create account</Submit>
      </Form>
      <p className="mt-8 text-muted">Already have an account? <Link href="/login" className="link">Log in</Link></p>
    </>
  );
}
