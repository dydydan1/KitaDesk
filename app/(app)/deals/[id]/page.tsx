import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { DeliverableForm, DeliverableItem } from "@/components/deliverable-item";
import { ConfirmButton, Form, Submit } from "@/components/form";
import { RenewalHelper } from "@/components/renewal-helper";
import { PaymentFields } from "@/components/payment-fields";
import { RightsForm } from "@/components/rights-form";
import { StatusMenu } from "@/components/status-menu";
import { ExpiryBadge, ExternalLink, PaymentBadge } from "@/components/ui";
import { deleteDeal, recordPayment } from "@/lib/actions/deals";
import { getAccess, getActivity, getDeal, getProfile } from "@/lib/data";
import {
  DEAL_STATUSES, expectedNet, expiryState, followUpMessages, formatDate, formatMoney, incompleteCount, PAYMENT_CHANNELS, paymentState,
  PLATFORMS, relativeDay, RIGHTS_TYPES, suggestedStatus, USAGE_PLATFORMS, type ActivityEvent,
} from "@/lib/domain";

export const metadata: Metadata = { title: "Deal" };

const Section = ({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) => (
  <section className="panel p-5 sm:p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2>{title}</h2>{aside}</div>
    {children}
  </section>
);

const Facts = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
    {items.map(([label, value]) => (
      <div key={label} className="contents">
        <dt className="text-muted">{label}</dt>
        <dd className="min-w-0 font-medium wrap-anywhere">{value ?? <span className="font-normal text-muted">Not set</span>}</dd>
      </div>
    ))}
  </dl>
);

const Disclosure = ({ label, children }: { label: string; children: ReactNode }) => (
  <details className="mt-5 border-t border-line pt-3">
    <summary className="flex min-h-11 w-fit items-center font-semibold text-ube">{label}</summary>
    <div className="mt-3">{children}</div>
  </details>
);

function describe({ event_type, metadata: m }: ActivityEvent) {
  if (event_type === "status_changed") return `Moved from ${DEAL_STATUSES[m.from!]} to ${DEAL_STATUSES[m.to!]}`;
  if (event_type === "payment_received") return `Payment received: ${formatMoney(m.net_received!, m.currency!)}`;
  return `Deal added as ${DEAL_STATUSES[m.status!]}`;
}

export default async function DealPage({ params }: PageProps<"/deals/[id]">) {
  const { id } = await params;
  const [{ profile, today }, deal, activity, access] = await Promise.all([getProfile(), getDeal(id), getActivity(id), getAccess()]);

  const money = (amount: number | null) => (amount === null ? null : formatMoney(amount, deal.currency));
  const day = (date: string | null) => date && formatDate(date);
  const payment = paymentState(deal, today);
  const net = expectedNet(deal);
  const rights = deal.rights_terms;
  const followUps = followUpMessages(deal, profile.display_name, today);
  const open = incompleteCount(deal);
  const renewable = rights && rights.rights_type !== "none" && rights.rights_end_date &&
    expiryState(rights.rights_end_date, today) !== "active";
  const ending = (date: string | null) =>
    date && (
      <span className="flex flex-wrap items-center gap-2">
        {formatDate(date)} ({relativeDay(date, today)}) <ExpiryBadge state={expiryState(date, today)} />
      </span>
    );

  return (
    <>
      <Link href="/deals" className="link inline-flex min-h-6 items-center">All deals</Link>
      <header className="mt-3 mb-6 grid gap-5 lg:grid-cols-[1fr_18rem]">
        <div>
          <h1>{deal.brand_name}</h1>
          <p className="mt-1 text-lg text-muted">{deal.campaign_title}</p>
          <p className="font-display mt-3 text-4xl font-semibold">
            {money(deal.gross_fee) ?? <span className="text-xl text-muted">No fee yet</span>}
          </p>
        </div>
        <div className="space-y-3">
          <StatusMenu deal={deal} today={today} suggestion={suggestedStatus(deal, today)} />
          <Link href={`/deals/${deal.id}/edit`} className="btn btn-quiet w-full">Edit deal</Link>
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Section title="Deliverables" aside={deal.deliverables.length > 0 && (
            <p className="text-muted">{open ? `${open} of ${deal.deliverables.length} to finish` : "All done"}</p>
          )}>
            {deal.deliverables.length ? (
              <ul className="divide-y divide-line">
                {deal.deliverables.map((item) => <DeliverableItem key={item.id} dealId={deal.id} item={item} today={today} />)}
              </ul>
            ) : (
              <p className="text-muted">List each video, Reel or post you owe the brand, with its due date.</p>
            )}
            <Disclosure label="Add a deliverable"><DeliverableForm dealId={deal.id} /></Disclosure>
          </Section>

          <Section title="Usage rights and exclusivity">
            {rights ? (
              <Facts items={[
                ["Usage", RIGHTS_TYPES[rights.rights_type]],
                ...(rights.rights_type === "paid_usage"
                  ? [["Ads on", rights.paid_usage_platforms.map((p) => USAGE_PLATFORMS[p]).join(", ") || null] as [string, ReactNode]]
                  : []),
                ...(rights.rights_type !== "none"
                  ? [["Starts", day(rights.rights_start_date)], ["Ends", ending(rights.rights_end_date)]] as [string, ReactNode][]
                  : []),
                ["Exclusivity", rights.exclusivity_category],
                ["Exclusivity ends", ending(rights.exclusivity_end_date)],
                ["Renewal fee", money(rights.renewal_fee)],
                ...(rights.notes ? [["Notes", rights.notes] as [string, ReactNode]] : []),
              ]} />
            ) : (
              <p className="max-w-prose text-muted">
                Did the brand ask to run your content as ads, or to avoid their competitors? Save the end dates and
                you&apos;ll see an alert 30 days before they expire.
              </p>
            )}
            {renewable && (
              <Disclosure label="Offer a renewal">
                {access.premium ? (
                  <RenewalHelper deal={deal} sender={profile.display_name} today={today} />
                ) : (
                  <p>Premium suggests a renewal fee and writes the message. <Link href="/billing" className="link">See plans</Link></p>
                )}
              </Disclosure>
            )}
            <Disclosure label={rights ? "Edit usage rights" : "Add usage rights"}><RightsForm deal={deal} /></Disclosure>
          </Section>
        </div>

        <div className="space-y-5">
          <Section title="Payment" aside={<PaymentBadge state={payment} />}>
            <Facts items={[
              ["Gross fee", money(deal.gross_fee)],
              ["Withholding tax", money(deal.withholding_tax)],
              ["Expected net", money(net)],
              ["Net received", money(deal.net_received)],
              ["Due", deal.payment_due_date && `${formatDate(deal.payment_due_date)}${payment === "paid" ? "" : ` (${relativeDay(deal.payment_due_date, today)})`}`],
              ["Paid on", day(deal.paid_at)],
              ["Channel", deal.payment_channel && PAYMENT_CHANNELS[deal.payment_channel]],
              ["Invoice", [deal.invoice_number, day(deal.invoice_date)].filter(Boolean).join(", ") || null],
            ]} />
            {deal.net_received !== null && net !== null && deal.net_received !== net && (
              <p className="mt-4 rounded-control bg-paper p-3 text-sm">
                You received {money(Math.abs(deal.net_received - net))} {deal.net_received < net ? "less" : "more"} than
                expected. That can happen with transfer fees, partial payments or adjustments.
              </p>
            )}
            {followUps && (
              <Disclosure label="Write a follow-up">
                <div className="space-y-4">
                  {Object.entries(followUps).map(([language, text]) => (
                    <div key={language} className="space-y-2">
                      <p className="rounded-control bg-paper p-3 whitespace-pre-line wrap-anywhere">{text}</p>
                      <CopyButton text={text} label={language} />
                    </div>
                  ))}
                  <p className="text-sm text-muted">Nothing is sent for you. Paste it into your chat or email with the brand.</p>
                </div>
              </Disclosure>
            )}
            {payment !== "paid" && deal.status !== "archived" && !!net && (
              <p className="mt-5"><Link href={`/deals/${deal.id}/request`} className="link inline-flex min-h-11 items-center">Make a payment request PDF</Link></p>
            )}
            {payment !== "paid" && deal.status !== "archived" && (
              <Disclosure label="Record payment">
                <Form action={recordPayment.bind(null, deal.id)}>
                  <PaymentFields deal={deal} net={net} paidAt={today} />
                  <Submit>Record payment</Submit>
                </Form>
              </Disclosure>
            )}
          </Section>

          <Section title="Campaign">
            <Facts items={[
              ["Contact", deal.brand_contact_name],
              ["Email", deal.brand_contact_email && <a className="link" href={`mailto:${deal.brand_contact_email}`}>{deal.brand_contact_email}</a>],
              ["Platforms", deal.platforms.map((p) => PLATFORMS[p]).join(", ") || null],
              ["Starts", day(deal.campaign_start_date)],
              ["Ends", day(deal.campaign_end_date)],
              ["Brief", deal.brief_url && <ExternalLink href={deal.brief_url}>Open brief</ExternalLink>],
              ...(deal.archive_reason ? [["Archived as", <span key="reason" className="capitalize">{deal.archive_reason}</span>] as [string, ReactNode]] : []),
            ]} />
            {deal.campaign_description && <p className="mt-4 whitespace-pre-line">{deal.campaign_description}</p>}
            {deal.notes && <p className="mt-4 rounded-control bg-paper p-3 whitespace-pre-line">{deal.notes}</p>}
          </Section>

          <Section title="Activity">
            <ol className="space-y-3">
              {activity.map((event) => (
                <li key={event.id}>
                  {describe(event)}
                  <time dateTime={event.created_at} className="block text-sm text-muted">
                    {new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: profile.timezone }).format(new Date(event.created_at))}
                  </time>
                </li>
              ))}
            </ol>
          </Section>

          <ConfirmButton
            action={deleteDeal.bind(null, deal.id)}
            confirm="Delete this deal with its deliverables, payment and rights details? This can't be undone. Archive it instead to keep the record."
          >
            Delete deal
          </ConfirmButton>
        </div>
      </div>
    </>
  );
}
