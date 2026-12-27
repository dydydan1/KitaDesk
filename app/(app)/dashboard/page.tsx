import type { Metadata } from "next";
import Link from "next/link";
import { EventRow } from "@/components/event-row";
import { NoDeals } from "@/components/no-deals";
import { Amounts, PageHeader } from "@/components/ui";
import { getDeals, getProfile } from "@/lib/data";
import { attentionItems, calendarEvents, formatDate, incomeTotals, relativeDay } from "@/lib/domain";

export const metadata: Metadata = { title: "Dashboard" };

const when = (date: string, today: string) =>
  `${formatDate(date, { month: "short", day: "numeric" })}, ${relativeDay(date, today)}`;

export default async function DashboardPage() {
  const [{ profile, today }, deals] = await Promise.all([getProfile(), getDeals()]);
  const totals = incomeTotals(deals, today);
  const attention = attentionItems(deals, today);
  const upcoming = calendarEvents(deals, today)
    .filter((e) => e.kind === "deliverable" && !e.done && e.date >= today)
    .slice(0, 5);

  return (
    <>
      <PageHeader title={`Hi, ${profile.display_name}`} />

      <section aria-labelledby="money" className="mb-6 rounded-panel bg-ube p-5 text-white sm:p-7">
        <h2 id="money" className="mb-5 text-base">{formatDate(today, { month: "long", year: "numeric" })}</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-3">
          <div className="col-span-2 lg:col-span-1">
            <dt>Received</dt>
            <dd><Amounts totals={totals.received} className="font-display text-4xl leading-tight font-semibold text-mango sm:text-5xl" /></dd>
          </div>
          <div>
            <dt>Expected</dt>
            <dd><Amounts totals={totals.expected} className="font-display text-2xl leading-tight font-semibold sm:text-3xl" /></dd>
            <dd className="mt-1 text-sm">Fees due this month</dd>
          </div>
          <div>
            <dt>Outstanding</dt>
            <dd><Amounts totals={totals.outstanding} className="font-display text-2xl leading-tight font-semibold sm:text-3xl" /></dd>
            <dd className="mt-1 text-sm">
              {totals.overdue.PHP || totals.overdue.USD ? (
                <Link href="/income?payment=overdue" className="inline-flex min-h-6 flex-wrap gap-x-1 underline underline-offset-4">
                  Overdue: <Amounts totals={totals.overdue} />
                </Link>
              ) : "Nothing overdue"}
            </dd>
          </div>
        </dl>
      </section>

      {!deals.length ? (
        <NoDeals />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <section className="panel p-5">
            <h2 className="mb-2">Needs attention</h2>
            {attention.length ? (
              <ul className="-mx-2 divide-y divide-line">
                {attention.map((event) => (
                  <EventRow
                    key={`${event.deal.id}${event.kind}${event.label}${event.date}`}
                    event={event}
                    note={when(event.date, today)}
                    urgent={event.kind !== "rights"}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-muted">Nothing is overdue, and no rights expire in the next 30 days.</p>
            )}
          </section>
          <section className="panel p-5">
            <h2 className="mb-2">Upcoming deliverables</h2>
            {upcoming.length ? (
              <ul className="-mx-2 divide-y divide-line">
                {upcoming.map((event, i) => <EventRow key={i} event={event} note={when(event.date, today)} />)}
              </ul>
            ) : (
              <p className="text-muted">No content due. Open a deal to add deliverables with due dates.</p>
            )}
          </section>
        </div>
      )}

      {!profile.rate_card_is_published && (
        <p className="mt-6 text-muted">
          Brands asking for your rates? <Link href="/rate-card" className="link">Create your rate card</Link>
        </p>
      )}
    </>
  );
}
