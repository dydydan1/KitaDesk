import type { Metadata } from "next";
import Link from "next/link";
import { PaymentRequest } from "@/components/payment-request";
import { Empty, PageHeader, PremiumOnly } from "@/components/ui";
import { getAccess, getDeal, getProfile } from "@/lib/data";
import { CONTENT_TYPES, expectedNet, formatDate, formatMoney, paymentState } from "@/lib/domain";

export const metadata: Metadata = { title: "Payment request" };

export default async function PaymentRequestPage({ params }: PageProps<"/deals/[id]/request">) {
  const { id } = await params;
  const [{ profile, today }, deal, access] = await Promise.all([getProfile(), getDeal(id), getAccess()]);
  if (!access.premium)
    return <PremiumOnly title="Payment request">Send brands a clean billing statement as a PDF.</PremiumOnly>;

  const due = expectedNet(deal);
  const money = (amount: number) => formatMoney(amount, deal.currency);
  const items = deal.deliverables.filter((item) => item.status !== "cancelled");

  return (
    <div className="max-w-3xl print:max-w-none">
      <div className="print:hidden">
        <Link href={`/deals/${deal.id}`} className="link inline-flex min-h-6 items-center">Back to the deal</Link>
        <div className="mt-3"><PageHeader title="Payment request" /></div>
      </div>
      {!due || paymentState(deal, today) === "paid" ? (
        <Empty title="There's nothing to request on this deal">It needs a fee that hasn&apos;t been paid yet.</Empty>
      ) : (
        <PaymentRequest>
          <header>
            <h2 className="text-2xl">Payment request</h2>
            <p className="text-muted">{formatDate(today)}{deal.invoice_number && `, reference ${deal.invoice_number}`}</p>
          </header>
          <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
            <section>
              <h3 className="text-lg">From</h3>
              <p>{profile.display_name}</p>
              {profile.contact_email && <p>{profile.contact_email}</p>}
            </section>
            <section>
              <h3 className="text-lg">To</h3>
              <p>{deal.brand_name}</p>
              {deal.brand_contact_name && <p>{deal.brand_contact_name}</p>}
              {deal.brand_contact_email && <p>{deal.brand_contact_email}</p>}
            </section>
          </div>
          <section>
            <h3 className="text-lg">{deal.campaign_title}</h3>
            <ul className="list-disc pl-5">
              {items.map((item) => (
                <li key={item.id}>{CONTENT_TYPES[item.content_type]}{item.description && `: ${item.description}`}</li>
              ))}
            </ul>
          </section>
          <dl className="ml-auto grid max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-1">
            <dt>Fee</dt><dd className="text-right">{money(deal.gross_fee!)}</dd>
            {deal.withholding_tax > 0 && (<><dt>Less withholding tax</dt><dd className="text-right">{money(deal.withholding_tax)}</dd></>)}
            <dt className="font-semibold">Amount due</dt>
            <dd className="font-display text-right text-xl font-semibold">{money(due)}</dd>
            {deal.payment_due_date && (<><dt>Due date</dt><dd className="text-right">{formatDate(deal.payment_due_date)}</dd></>)}
          </dl>
        </PaymentRequest>
      )}
    </div>
  );
}
