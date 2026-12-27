import type { Metadata } from "next";
import Link from "next/link";
import { NoDeals } from "@/components/no-deals";
import { Amounts, Empty, PageHeader, PaymentBadge } from "@/components/ui";
import { getDeals, getProfile } from "@/lib/data";
import {
  expectedNet, formatDate, formatMoney, incomeTotals, PAYMENT_STATES, paymentState, type PaymentState,
} from "@/lib/domain";

export const metadata: Metadata = { title: "Income" };

const ORDER: PaymentState[] = ["overdue", "awaiting_payment", "not_invoiced", "paid"];

export default async function IncomePage({ searchParams }: PageProps<"/income">) {
  const [{ today }, deals, { payment }] = await Promise.all([getProfile(), getDeals(), searchParams]);
  const totals = incomeTotals(deals, today);
  const rows = deals
    .map((deal) => ({ deal, state: paymentState(deal, today) }))
    // Archived deals stay only as a record of money received.
    .filter(({ deal, state }) => (deal.status !== "archived" || state === "paid") && (!payment || state === payment))
    .sort(
      (a, b) =>
        ORDER.indexOf(a.state) - ORDER.indexOf(b.state) ||
        // Unpaid: soonest due first, undated last. Paid: latest first.
        (a.state === "paid"
          ? b.deal.paid_at!.localeCompare(a.deal.paid_at!)
          : (a.deal.payment_due_date ?? "9999").localeCompare(b.deal.payment_due_date ?? "9999")),
    );

  return (
    <>
      <PageHeader title="Income" />
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 lg:grid-cols-4">
        {([
          ["Expected this month", totals.expected, ""],
          ["Received this month", totals.received, "text-leaf"],
          ["Outstanding", totals.outstanding, ""],
          ["Overdue", totals.overdue, totals.overdue.PHP || totals.overdue.USD ? "text-sili" : ""],
        ] as const).map(([label, value, color]) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd><Amounts totals={value} className={`font-display text-2xl font-semibold ${color}`} /></dd>
          </div>
        ))}
      </dl>

      {!deals.length ? (
        <NoDeals />
      ) : (
        <>
          <nav aria-label="Payment state" className="mb-4 flex flex-wrap gap-2">
            {[["", "All"], ...ORDER.map((s) => [s, PAYMENT_STATES[s]])].map(([value, label]) => {
              const active = (payment ?? "") === value;
              return (
                <Link
                  key={value}
                  href={value ? `/income?payment=${value}` : "/income"}
                  aria-current={active ? "page" : undefined}
                  className={`btn ${active ? "btn-solid" : "btn-quiet"}`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          {rows.length ? (
            <ul className="panel divide-y divide-line">
              {rows.map(({ deal, state }) => {
                const amount = state === "paid" ? deal.net_received : expectedNet(deal);
                return (
                  <li key={deal.id}>
                    <Link href={`/deals/${deal.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 p-4 hover:bg-paper sm:grid-cols-[1fr_10rem_10rem]">
                      <span className="min-w-0">
                        <span className="block font-semibold">{deal.brand_name}</span>
                        <span className="block text-muted">{deal.campaign_title}</span>
                      </span>
                      <span className="text-right sm:order-last">
                        <span className="font-display block text-lg font-semibold">{amount === null ? "No fee yet" : formatMoney(amount, deal.currency)}</span>
                        {deal.withholding_tax > 0 && deal.gross_fee !== null && (
                          <span className="block text-sm text-muted">from {formatMoney(deal.gross_fee, deal.currency)} gross</span>
                        )}
                      </span>
                      <span className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:block">
                        <PaymentBadge state={state} />
                        <span className="text-sm text-muted sm:mt-1 sm:block">
                          {state === "paid"
                            ? `Paid ${formatDate(deal.paid_at!)}`
                            : deal.payment_due_date ? `Due ${formatDate(deal.payment_due_date)}` : "No due date"}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="No deals in this payment state" />
          )}
        </>
      )}
      <p className="mt-6 text-sm text-muted">
        Unpaid amounts are after withholding tax. This is a personal tracker, not accounting or official invoicing.
      </p>
    </>
  );
}
