import type { Metadata } from "next";
import Link from "next/link";
import { Field, Form, Submit } from "@/components/form";
import { logIn } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { link, deleted } = await searchParams;
  return (
    <>
      <h1 className="mb-6">Log in</h1>
      {link && (
        <p role="status" className="mb-6 rounded-control bg-mango-soft p-3 text-amber">
          Your email may already be confirmed. Log in to continue.
        </p>
      )}
      {deleted && <p role="status" className="mb-6 rounded-control bg-leaf-soft p-3 text-leaf">Your account was deleted.</p>}
      <Form action={logIn}>
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <Submit>Log in</Submit>
      </Form>
      <p className="mt-6"><Link href="/forgot-password" className="link">Forgot your password?</Link></p>
      <p className="mt-4 text-muted">New here? <Link href="/signup" className="link">Create an account</Link></p>
    </>
  );
}
