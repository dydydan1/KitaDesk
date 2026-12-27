import type { Metadata } from "next";
import Link from "next/link";
import { EVENT_KINDS, EventRow } from "@/components/event-row";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { getDeals, getProfile } from "@/lib/data";
import { addDays, addMonths, calendarEvents, formatDate, relativeDay } from "@/lib/domain";

export const metadata: Metadata = { title: "Calendar" };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// Phone cells only have room for a dot per item; the list under the grid spells them out.
const DOTS = { ube: "bg-ube", neutral: "bg-muted", good: "bg-leaf", warn: "bg-amber", bad: "bg-sili" };

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const [{ today }, deals, params] = await Promise.all([getProfile(), getDeals(), searchParams]);
  const month =
    typeof params.month === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(params.month) ? params.month : today.slice(0, 7);
  const agenda = params.view === "agenda";
  const first = `${month}-01`;
  const events = calendarEvents(deals, today).filter((e) => e.date.startsWith(month));
  const days = [...new Set(events.map((e) => e.date))];
  const start = addDays(first, -new Date(`${first}T00:00:00Z`).getUTCDay());
  const weeks = Math.ceil((Date.parse(`${addMonths(month, 1)}-01`) - Date.parse(start)) / (7 * 86_400_000));
  const href = (to: string, view = agenda) => `/calendar?month=${to}${view ? "&view=agenda" : ""}`;
  const monthName = formatDate(first, { month: "long", year: "numeric" });

  return (
    <>
      <PageHeader title={monthName}>
        <div className="flex flex-wrap gap-2">
          <Link href={href(addMonths(month, -1))} className="btn btn-quiet">Previous<span className="sr-only"> month</span></Link>
          <Link href={href(today.slice(0, 7))} className="btn btn-quiet">Today</Link>
          <Link href={href(addMonths(month, 1))} className="btn btn-quiet">Next<span className="sr-only"> month</span></Link>
          {/* Phones always show the grid and the list together. */}
          <Link href={href(month, !agenda)} className="btn btn-quiet hidden md:inline-flex">
            {agenda ? "Show month grid" : "Show agenda"}
          </Link>
        </div>
      </PageHeader>

      {!agenda && (
        <table className="mb-5 w-full table-fixed border-collapse bg-white md:mb-0">
          <caption className="sr-only">{monthName}</caption>
          <thead>
            <tr>{WEEKDAYS.map((d) => <th key={d} scope="col" className="border border-line py-2 text-xs font-medium text-muted md:p-2 md:text-left md:text-base">{d}</th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: weeks }, (_, week) => (
              <tr key={week}>
                {WEEKDAYS.map((name, i) => {
                  const date = addDays(start, week * 7 + i);
                  const inMonth = date.startsWith(month);
                  const items = events.filter((e) => e.date === date);
                  return (
                    <td key={name} className={`h-14 border border-line p-0 align-top md:h-28 md:p-1.5 ${inMonth ? "" : "bg-paper"}`}>
                      {inMonth && (
                        <>
                          {items.length > 0 ? (
                            <a href={`#day-${date}`} className="flex h-14 flex-col items-center gap-1 pt-1 md:hidden">
                              <DayNumber date={date} today={today} />
                              <span aria-hidden className="flex gap-0.5">
                                {items.slice(0, 4).map((e, n) => (
                                  <span key={n} className={`size-1.5 rounded-full ${DOTS[EVENT_KINDS[e.kind].tone]}`} />
                                ))}
                              </span>
                              <span className="sr-only">, {items.length} scheduled</span>
                            </a>
                          ) : (
                            <span className="flex justify-center pt-1 md:hidden"><DayNumber date={date} today={today} /></span>
                          )}
                          <span className="mb-1 hidden md:inline-block"><DayNumber date={date} today={today} /></span>
                          <ul className="hidden space-y-1.5 md:block">
                            {items.map((e, n) => (
                              <li key={n}>
                                <Link href={`/deals/${e.deal.id}`} className="block rounded-md p-1 text-sm leading-snug hover:bg-paper">
                                  <Badge tone={EVENT_KINDS[e.kind].tone}>{EVENT_KINDS[e.kind].label}</Badge>
                                  <span className="mt-0.5 block truncate font-medium">{e.deal.brand_name}</span>
                                  <span className="block truncate text-muted">{e.label}{e.done && " (done)"}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className={agenda ? "" : "md:hidden"}>
        {days.length ? (
          <div className="space-y-4">
            {days.map((date) => (
              <section key={date} id={`day-${date}`} className="panel scroll-mt-20 p-4">
                <h2 className="text-base">
                  {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
                  <span className="ml-2 font-sans font-normal text-muted">{relativeDay(date, today)}</span>
                </h2>
                <ul className="-mx-2 divide-y divide-line">
                  {events.filter((e) => e.date === date).map((event, i) => {
                    const overdue = !event.done && date < today && (event.kind === "deliverable" || event.kind === "payment");
                    return <EventRow key={i} event={event} urgent={overdue} note={overdue ? "Overdue" : undefined} />;
                  })}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <Empty title={`Nothing scheduled in ${monthName}`}>
            <p>Due dates, post dates, payments and rights end dates from your deals show up here.</p>
          </Empty>
        )}
      </div>
    </>
  );
}

const DayNumber = ({ date, today }: { date: string; today: string }) => (
  <span
    aria-current={date === today ? "date" : undefined}
    className={`inline-grid size-7 place-items-center rounded-full text-sm ${date === today ? "bg-ube font-semibold text-white" : ""}`}
  >
    {Number(date.slice(8))}
  </span>
);
