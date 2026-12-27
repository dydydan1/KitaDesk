import type { Metadata } from "next";
import Link from "next/link";
import { QuoteBuilder } from "@/components/quote-builder";
import { Empty, PageHeader, PremiumOnly } from "@/components/ui";
import { getAccess, getProfile, getServices } from "@/lib/data";

export const metadata: Metadata = { title: "Quote builder" };

export default async function QuotePage() {
  const [{ profile, today }, services, access] = await Promise.all([getProfile(), getServices(), getAccess()]);
  if (!access.premium)
    return <PremiumOnly title="Quote builder">Build a quote from your services, add usage or rush fees, and save it as a PDF.</PremiumOnly>;

  return (
    <div className="max-w-3xl print:max-w-none">
      <div className="print:hidden">
        <PageHeader title="Quote builder" />
        <p className="mb-4 text-muted">Quotes aren&apos;t saved, so print or download yours before leaving this page.</p>
      </div>
      {services.length ? (
        <QuoteBuilder services={services} sender={profile.display_name} contact={profile.contact_email} today={today} />
      ) : (
        <Empty title="Add a service first">
          <Link href="/rate-card" className="btn btn-main">Go to rate card</Link>
        </Empty>
      )}
    </div>
  );
}
