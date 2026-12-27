import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/domain";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-5 py-10 leading-relaxed [&_h2]:pt-4 [&_li]:ml-5 [&_li]:list-disc">
      <Link href="/" className="font-display text-xl font-semibold text-ube">{APP_NAME}</Link>
      <h1>{title}</h1>
      <p className="text-muted">Last updated {updated}</p>
      {children}
    </main>
  );
}

const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

export const ContactUs = () => (
  <p>
    {email ? <>Email <a href={`mailto:${email}`} className="link">{email}</a>.</> : "Contact details will be added before launch."}
  </p>
);
