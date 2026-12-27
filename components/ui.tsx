import Link from "next/link";
import type { ReactNode } from "react";
import {
  DELIVERABLE_STATUSES, formatMoney, PAYMENT_STATES,
  type DeliverableStatus, type ExpiryState, type PaymentState, type Totals,
} from "@/lib/domain";

const TONES = {
  neutral: "bg-paper text-muted ring-line",
  ube: "bg-ube-soft text-ube ring-ube/20",
  warn: "bg-mango-soft text-amber ring-amber/20",
  good: "bg-leaf-soft text-leaf ring-leaf/20",
  bad: "bg-sili-soft text-sili ring-sili/20",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </span>
  );
}

const PAYMENT_TONES: Record<PaymentState, Tone> = {
  not_invoiced: "neutral", awaiting_payment: "warn", overdue: "bad", paid: "good",
};
export const PaymentBadge = ({ state }: { state: PaymentState }) => (
  <Badge tone={PAYMENT_TONES[state]}>{state === "overdue" ? "Payment overdue" : PAYMENT_STATES[state]}</Badge>
);

const EXPIRY = {
  active: ["good", "Active"], expiring_soon: ["warn", "Expiring soon"], expired: ["bad", "Expired"],
} as const;
export const ExpiryBadge = ({ state }: { state: ExpiryState }) => (
  <Badge tone={EXPIRY[state][0]}>{EXPIRY[state][1]}</Badge>
);

const DELIVERABLE_TONES: Record<DeliverableStatus, Tone> = {
  not_started: "neutral", in_progress: "ube", submitted_for_review: "ube", revision_requested: "warn",
  approved: "good", posted: "good", cancelled: "neutral",
};
export const DeliverableBadge = ({ status }: { status: DeliverableStatus }) => (
  <Badge tone={DELIVERABLE_TONES[status]}>{DELIVERABLE_STATUSES[status]}</Badge>
);

/** Pesos first; dollars appear only when there are some. */
export function Amounts({ totals, className = "" }: { totals: Totals; className?: string }) {
  return (
    <span className={className}>
      {(totals.PHP !== 0 || totals.USD === 0) && <span className="block">{formatMoney(totals.PHP, "PHP")}</span>}
      {totals.USD !== 0 && <span className="block">{formatMoney(totals.USD, "USD")}</span>}
    </span>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-panel border border-dashed border-control px-5 py-8">
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <div className="mt-2 max-w-prose space-y-4 text-muted">{children}</div>}
    </div>
  );
}

export const AddDealLink = ({ className = "" }: { className?: string }) => (
  <Link href="/deals/new" className={`btn btn-main ${className}`}>Add deal</Link>
);

/** Opens in a new tab. Stored links are limited to http(s) by validation and by the database. */
export const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-6 items-center break-all">
    {children}
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

export function PremiumOnly({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="panel max-w-2xl space-y-4 p-5 sm:p-6">
        <p>{children}</p>
        <Link href="/billing" className="btn btn-main">Get Premium</Link>
      </div>
    </>
  );
}
