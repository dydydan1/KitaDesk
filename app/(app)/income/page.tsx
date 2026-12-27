import type { Metadata } from "next";
import Link from "next/link";
import { Form, Submit } from "@/components/form";
import { NoDeals } from "@/components/no-deals";
import { Amounts, Badge, Empty, PageHeader, PaymentBadge } from "@/components/ui";
import { setForm2307 } from "@/lib/actions/deals";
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

  const withheld = deals
    .filter((d) => d.withholding_tax > 0 && paymentState(d, today) === "paid")
    .sort((a, b) => Number(a.form_2307_received) - Number(b.form_2307_received) || b.paid_at!.localeCompare(a.paid_at!));
  const missing = withheld.filter((d) => !d.form_2307_received).length;

  return (
    <>
      <PageHeader title="Income">
        <Link href="/reports" className="btn btn-quiet">Reports</Link>
      </PageHeader>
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
      {withheld.length > 0 && (
        <section className="mt-10" aria-labelledby="form-2307">
          <h2 id="form-2307">Form 2307 from brands</h2>
          <p className="mt-1 mb-4 max-w-prose text-muted">
            When a brand withholds tax from your fee, ask them for BIR Form 2307.{" "}
            {missing ? `${missing} still missing.` : "You have them all."}
          </p>
          <ul className="panel divide-y divide-line">
            {withheld.map((deal) => (
              <li key={deal.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
                <span className="min-w-0 grow basis-52">
                  <Link href={`/deals/${deal.id}`} className="link">{deal.brand_name}</Link>
                  <span className="block text-muted">
                    {formatMoney(deal.withholding_tax, deal.currency)} withheld, paid {formatDate(deal.paid_at!)}
                  </span>
                </span>
                <Badge tone={deal.form_2307_received ? "good" : "warn"}>{deal.form_2307_received ? "Received" : "Missing"}</Badge>
                <Form action={setForm2307.bind(null, deal.id, !deal.form_2307_received)} className="">
                  <Submit className="btn-quiet">
                    {deal.form_2307_received ? "Undo" : "Mark received"}<span className="sr-only">, {deal.brand_name}</span>
                  </Submit>
                </Form>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-6 text-sm text-muted">
        Unpaid amounts are after withholding tax. This is a personal tracker, not accounting or official invoicing.
      </p>
    </>
  );
}
