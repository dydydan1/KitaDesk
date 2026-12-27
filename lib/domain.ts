// Pure business rules and types. No I/O, so tests import this file directly.

export const APP_NAME = "KitaDesk";

export const CURRENCIES = ["PHP", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PLATFORMS = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  other: "Other",
} as const;
export type Platform = keyof typeof PLATFORMS;

export const DEAL_STATUSES = {
  inquiry: "Inquiry",
  negotiating: "Negotiating",
  confirmed: "Confirmed",
  creating: "Creating",
  posted: "Posted",
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  archived: "Archived",
} as const;
export type DealStatus = keyof typeof DEAL_STATUSES;

// Mirrored by check_deal_transition() in the database.
export const TRANSITIONS: Record<DealStatus, DealStatus[]> = {
  inquiry: ["negotiating", "archived"],
  negotiating: ["confirmed", "archived"],
  confirmed: ["creating", "archived"],
  creating: ["posted", "archived"],
  posted: ["awaiting_payment", "paid"],
  awaiting_payment: ["paid", "archived"],
  paid: ["archived"],
  archived: [],
};

export const ARCHIVE_REASONS = {
  lost: "Lost: the brand went with someone else or went quiet",
  cancelled: "Cancelled: the campaign was called off",
  declined: "Declined: I turned it down",
  historical: "Historical: finished, keeping it for my records",
} as const;
export type ArchiveReason = keyof typeof ARCHIVE_REASONS;

export const PAYMENT_CHANNELS = {
  gcash: "GCash",
  maya: "Maya",
  bank_transfer: "Bank transfer",
  paypal: "PayPal",
  cash: "Cash",
  other: "Other",
} as const;
export type PaymentChannel = keyof typeof PAYMENT_CHANNELS;

export const PAYMENT_STATES = {
  not_invoiced: "Not invoiced",
  awaiting_payment: "Awaiting payment",
  overdue: "Overdue",
  paid: "Paid",
} as const;
export type PaymentState = keyof typeof PAYMENT_STATES;

export const CONTENT_TYPES = {
  tiktok_video: "TikTok video",
  instagram_reel: "Instagram Reel",
  instagram_story: "Instagram Story",
  instagram_feed_post: "Instagram feed post",
  youtube_video: "YouTube video",
  facebook_post: "Facebook post",
  ugc_video: "UGC video",
  livestream: "Livestream",
  other: "Other",
} as const;
export type ContentType = keyof typeof CONTENT_TYPES;

export const DELIVERABLE_STATUSES = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted_for_review: "Submitted for review",
  revision_requested: "Revision requested",
  approved: "Approved",
  posted: "Posted",
  cancelled: "Cancelled",
} as const;
export type DeliverableStatus = keyof typeof DELIVERABLE_STATUSES;

export const RIGHTS_TYPES = {
  none: "None",
  organic_post_only: "Organic post only",
  paid_usage: "Paid usage",
} as const;
export type RightsType = keyof typeof RIGHTS_TYPES;

export const USAGE_PLATFORMS = {
  meta: "Meta",
  tiktok: "TikTok",
  youtube: "YouTube",
  other: "Other",
} as const;
export type UsagePlatform = keyof typeof USAGE_PLATFORMS;

/** A calendar date, "YYYY-MM-DD". Sorts and compares correctly as a string. */
export type ISODate = string;

export type SocialAccount = { platform: Platform; handle: string; followers: number | null };

export type Profile = {
  user_id: string;
  display_name: string;
  handle: string | null;
  default_currency: Currency;
  timezone: string;
  primary_platforms: Platform[];
  headline: string | null;
  bio: string | null;
  photo_url: string | null;
  social_accounts: SocialAccount[];
  rate_card_notes: string | null;
  contact_email: string | null;
  contact_url: string | null;
  email_reminders: boolean;
  rate_card_color: CardColor;
  work_links: string[];
  created_at: string;
};

export type Deliverable = {
  id: string;
  deal_id: string;
  content_type: ContentType;
  description: string | null;
  platform: Platform | null;
  due_date: ISODate | null;
  post_date: ISODate | null;
  draft_url: string | null;
  live_url: string | null;
  status: DeliverableStatus;
  revision_count: number;
  notes: string | null;
};

export type Rights = {
  rights_type: RightsType;
  paid_usage_platforms: UsagePlatform[];
  rights_start_date: ISODate | null;
  rights_end_date: ISODate | null;
  exclusivity_category: string | null;
  exclusivity_end_date: ISODate | null;
  renewal_fee: number | null;
  notes: string | null;
};

export type Deal = {
  id: string;
  brand_name: string;
  campaign_title: string;
  status: DealStatus;
  archive_reason: ArchiveReason | null;
  brand_contact_name: string | null;
  brand_contact_email: string | null;
  campaign_description: string | null;
  platforms: Platform[];
  campaign_start_date: ISODate | null;
  campaign_end_date: ISODate | null;
  brief_url: string | null;
  notes: string | null;
  gross_fee: number | null;
  currency: Currency;
  invoice_number: string | null;
  invoice_date: ISODate | null;
  payment_due_date: ISODate | null;
  payment_channel: PaymentChannel | null;
  withholding_tax: number;
  net_received: number | null;
  paid_at: ISODate | null;
  form_2307_received: boolean;
  deliverables: Deliverable[];
  rights_terms: Rights | null;
};

export type Service = {
  id: string;
  name: string;
  content_type: ContentType;
  description: string | null;
  starting_price: number | null;
  currency: Currency;
  sort_order: number;
  is_visible: boolean;
};

export type RateCard = Pick<
  Profile,
  | "display_name" | "headline" | "bio" | "photo_url" | "social_accounts"
  | "rate_card_notes" | "contact_email" | "contact_url" | "rate_card_color" | "work_links"
> & { services: Omit<Service, "id" | "sort_order" | "is_visible">[] };

export type ActivityEvent = {
  id: string;
  event_type: "deal_created" | "status_changed" | "payment_received";
  metadata: {
    from?: DealStatus;
    to?: DealStatus;
    status?: DealStatus;
    net_received?: number;
    currency?: Currency;
  };
  created_at: string;
};

// Dates ----------------------------------------------------------------------

export const todayIn = (timeZone: string, now = new Date()): ISODate =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

// Date-only values are handled in UTC throughout, so no timezone can shift the day.
export function addDays(date: ISODate, days: number): ISODate {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Moves a "YYYY-MM" month. */
export function addMonths(month: string, count: number): string {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + count);
  return d.toISOString().slice(0, 7);
}

export const formatDate = (
  date: ISODate,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
) => new Intl.DateTimeFormat("en-PH", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export function relativeDay(date: ISODate, today: ISODate): string {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return days > 0 ? `in ${days} days` : `${-days} ${days === -1 ? "day" : "days"} ago`;
}

// Money ----------------------------------------------------------------------

export const formatMoney = (amount: number, currency: Currency) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);

export type Totals = Record<Currency, number>;

/** Adds per currency, in centavos so sums stay exact. PHP and USD are never converted or mixed. */
function total(deals: Deal[], amount: (d: Deal) => number): Totals {
  const cents: Totals = { PHP: 0, USD: 0 };
  for (const d of deals) cents[d.currency] += Math.round(amount(d) * 100);
  return { PHP: cents.PHP / 100, USD: cents.USD / 100 };
}

export const expectedNet = (d: Pick<Deal, "gross_fee" | "withholding_tax">) =>
  d.gross_fee === null ? null : Math.round((d.gross_fee - d.withholding_tax) * 100) / 100;

export function paymentState(
  d: Pick<Deal, "paid_at" | "net_received" | "payment_due_date" | "invoice_number" | "invoice_date" | "status">,
  today: ISODate,
): PaymentState {
  if (d.paid_at && d.net_received !== null) return "paid";
  if (d.payment_due_date && d.payment_due_date < today) return "overdue";
  if (d.payment_due_date || d.invoice_number || d.invoice_date || d.status === "awaiting_payment")
    return "awaiting_payment";
  return "not_invoiced";
}

export function incomeTotals(deals: Deal[], today: ISODate) {
  const month = today.slice(0, 7);
  const active = deals.filter((d) => d.status !== "archived");
  const owed = active.filter((d) => ["awaiting_payment", "overdue"].includes(paymentState(d, today)));
  return {
    expected: total(active.filter((d) => d.payment_due_date?.startsWith(month)), (d) => d.gross_fee ?? 0),
    // Archived deals count here: archiving a finished deal must not erase income already received.
    received: total(
      deals.filter((d) => paymentState(d, today) === "paid" && d.paid_at!.startsWith(month)),
      (d) => d.net_received!,
    ),
    outstanding: total(owed, (d) => expectedNet(d) ?? 0),
    overdue: total(owed.filter((d) => paymentState(d, today) === "overdue"), (d) => expectedNet(d) ?? 0),
  };
}

// Deadlines and rights --------------------------------------------------------

export const isIncomplete = (d: Pick<Deliverable, "status">) => d.status !== "posted" && d.status !== "cancelled";

export const incompleteCount = (deal: Deal) => deal.deliverables.filter(isIncomplete).length;

export function nearestDeadline(deal: Deal, today: ISODate): { date: ISODate; label: string } | null {
  if (deal.status === "archived") return null;
  const dates: { date: ISODate; label: string }[] = deal.deliverables
    .filter(isIncomplete)
    .flatMap((d) => (d.due_date ? [{ date: d.due_date, label: CONTENT_TYPES[d.content_type] }] : []));
  if (deal.payment_due_date && paymentState(deal, today) !== "paid")
    dates.push({ date: deal.payment_due_date, label: "Payment" });
  return dates.sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}

export type ExpiryState = "active" | "expiring_soon" | "expired";

export function expiryState(end: ISODate, today: ISODate): ExpiryState {
  if (end < today) return "expired";
  return end <= addDays(today, 30) ? "expiring_soon" : "active";
}

/** End dates to watch. Rights outlive the deal, so finished ("historical") deals stay tracked. */
export function rightsEndDates(deal: Deal): { date: ISODate; label: string }[] {
  const r = deal.rights_terms;
  if (!r || (deal.status === "archived" && deal.archive_reason !== "historical")) return [];
  const ends = [];
  if (r.rights_type !== "none" && r.rights_end_date)
    ends.push({ date: r.rights_end_date, label: r.rights_type === "paid_usage" ? "Paid usage rights" : "Usage rights" });
  if (r.exclusivity_end_date)
    ends.push({
      date: r.exclusivity_end_date,
      label: r.exclusivity_category ? `Exclusivity (${r.exclusivity_category})` : "Exclusivity",
    });
  return ends;
}

export type EventKind = "deliverable" | "post" | "payment" | "rights";
export type CalendarEvent = { kind: EventKind; date: ISODate; deal: Deal; label: string; done: boolean };

export function calendarEvents(deals: Deal[], today: ISODate): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const deal of deals) {
    if (deal.status !== "archived") {
      for (const d of deal.deliverables) {
        if (d.status === "cancelled") continue;
        const label = CONTENT_TYPES[d.content_type];
        const done = !isIncomplete(d);
        if (d.due_date) events.push({ kind: "deliverable", date: d.due_date, deal, label, done });
        if (d.post_date) events.push({ kind: "post", date: d.post_date, deal, label, done });
      }
      if (deal.payment_due_date)
        events.push({
          kind: "payment",
          date: deal.payment_due_date,
          deal,
          label: deal.gross_fee === null ? "Payment" : formatMoney(expectedNet(deal)!, deal.currency),
          done: paymentState(deal, today) === "paid",
        });
    }
    for (const end of rightsEndDates(deal)) events.push({ kind: "rights", deal, done: false, ...end });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/** Overdue work and money, plus rights ending within 30 days. Most urgent first. */
export const attentionItems = (deals: Deal[], today: ISODate) =>
  calendarEvents(deals, today).filter((e) =>
    e.kind === "rights"
      ? expiryState(e.date, today) === "expiring_soon"
      : e.kind !== "post" && !e.done && e.date < today,
  );

/** The next step worth suggesting. The creator always makes the change. */
export function suggestedStatus(deal: Deal, today: ISODate): { status: DealStatus; reason: string } | null {
  const payment = paymentState(deal, today);
  if (payment === "paid" && TRANSITIONS[deal.status].includes("paid"))
    return { status: "paid", reason: "Payment is recorded." };
  if (deal.status === "creating" && deal.deliverables.some((d) => d.status === "posted") && !incompleteCount(deal))
    return { status: "posted", reason: "Every deliverable is posted." };
  if (deal.status === "posted" && payment !== "not_invoiced")
    return { status: "awaiting_payment", reason: "This deal has payment details and is unpaid." };
  return null;
}

export type DealFilters = { q?: string; status?: string; brand?: string; platform?: string; payment?: string };

export function filterDeals(deals: Deal[], f: DealFilters, today: ISODate): Deal[] {
  const q = f.q?.trim().toLowerCase();
  return deals.filter(
    (d) =>
      (f.status ? d.status === f.status : d.status !== "archived") &&
      (!f.brand || d.brand_name === f.brand) &&
      (!f.platform || (d.platforms as string[]).includes(f.platform)) &&
      (!f.payment || paymentState(d, today) === f.payment) &&
      (!q || `${d.brand_name} ${d.campaign_title}`.toLowerCase().includes(q)),
  );
}

// Plans ----------------------------------------------------------------------

export const CREATOR_DEAL_LIMIT = 10;

/** What the creator may do today. Existing deals always stay readable and editable. */
export function planAccess(trialEnds: ISODate, paidPlan: string | undefined, today: ISODate) {
  if (paidPlan === "premium" || (!paidPlan && trialEnds >= today)) return { maxActive: Infinity, premium: true };
  return { maxActive: paidPlan === "creator" ? CREATOR_DEAL_LIMIT : 0, premium: false };
}

export const activeDealCount = (deals: Pick<Deal, "status">[]) =>
  deals.filter((d) => d.status !== "paid" && d.status !== "archived").length;

// Messages to brands and to the creator --------------------------------------

/** Ready-to-copy reminders for a payment that's still owed. Null when there's nothing to chase. */
export function followUpMessages(deal: Deal, sender: string, today: ISODate) {
  const state = paymentState(deal, today);
  const amount = expectedNet(deal);
  if (deal.status === "archived" || (state !== "overdue" && state !== "awaiting_payment") || !amount) return null;
  const who = deal.brand_contact_name || `${deal.brand_name} team`;
  const money = formatMoney(amount, deal.currency);
  const invoice = deal.invoice_number ? ` (invoice ${deal.invoice_number})` : "";
  const due = deal.payment_due_date && formatDate(deal.payment_due_date);
  const late = state === "overdue";
  return {
    English: `Hi ${who}! I hope you're well. I'm following up on the ${money} payment for "${deal.campaign_title}"${invoice}${
      due ? `, which ${late ? "was" : "is"} due on ${due}` : ""
    }. Could you let me know when I can expect it? Thank you!\n\n${sender}`,
    Taglish: `Hi ${who}! Kumusta po? Follow up ko lang po yung ${money} payment para sa "${deal.campaign_title}"${invoice}${
      due ? `, ${late ? "na due po noong" : "due po sa"} ${due}` : ""
    }. Kailan ko po kaya siya ma-expect? Thank you po!\n\n${sender}`,
  };
}

const PAYMENT_NUDGES = [1, 7, 14, 30]; // days overdue
const RIGHTS_NOTICES = [30, 7, 0]; // days before the end

/** What today's reminder email says. Items match on exact days, so each is mentioned a few times, not daily. */
export function reminderLines(deals: Deal[], today: ISODate): string[] {
  return calendarEvents(deals, today).flatMap((e) => {
    const days = Math.round((Date.parse(e.date) - Date.parse(today)) / 86_400_000);
    const when = relativeDay(e.date, today);
    const what = `${e.deal.brand_name}, ${e.label}`;
    if (e.done) return [];
    if (e.kind === "deliverable" && (days === 0 || days === 1)) return [`Content due ${when}: ${what}`];
    if (e.kind === "payment" && days === 0) return [`Payment due today: ${what}`];
    if (e.kind === "payment" && PAYMENT_NUDGES.includes(-days)) return [`Payment overdue, due ${when}: ${what}`];
    if (e.kind === "rights" && RIGHTS_NOTICES.includes(days)) return [`Rights end ${when}: ${what}`];
    return [];
  });
}

// Premium --------------------------------------------------------------------

/** Header colors for the rate card, all dark enough for white text. */
export const CARD_COLORS = {
  ube: ["Ube", "bg-ube"],
  navy: ["Navy", "bg-[#173a63]"],
  forest: ["Forest", "bg-[#14503a]"],
  wine: ["Wine", "bg-[#6b1d3a]"],
  charcoal: ["Charcoal", "bg-[#2b2b33]"],
} as const;
export type CardColor = keyof typeof CARD_COLORS;

export type QuoteLine = { name: string; quantity: number; price: number; currency: Currency };

/** Add-ons are a percentage of each currency's subtotal. Sums are in centavos so they stay exact. */
export function quoteTotals(lines: QuoteLine[], addOns: { label: string; percent: number }[]) {
  return CURRENCIES.flatMap((currency) => {
    const own = lines.filter((l) => l.currency === currency && l.quantity > 0);
    if (!own.length) return [];
    const subtotal = own.reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0);
    const extras = addOns
      .filter((a) => a.percent > 0)
      .map((a) => ({ ...a, amount: Math.round((subtotal * a.percent) / 100) }));
    const total = extras.reduce((sum, e) => sum + e.amount, subtotal);
    return [{
      currency,
      subtotal: subtotal / 100,
      extras: extras.map((e) => ({ ...e, amount: e.amount / 100 })),
      total: total / 100,
    }];
  });
}

export function renewalMessage(deal: Deal, fee: number | null, sender: string, today: ISODate) {
  const end = deal.rights_terms!.rights_end_date!;
  const who = deal.brand_contact_name || `${deal.brand_name} team`;
  const price = fee ? ` for ${formatMoney(fee, deal.currency)}` : "";
  return `Hi ${who}! A quick note that your usage rights for "${deal.campaign_title}" ${
    end < today ? "ended" : "end"
  } on ${formatDate(end)}. If you'd like to keep using the content, I can renew them${price}. Let me know and I'll send the details. Thank you!\n\n${sender}`;
}

/** One row per brand and currency: what they've paid, how fast, and how often late. */
export function brandReport(deals: Deal[], today: ISODate) {
  const rows = new Map<string, { brand: string; currency: Currency; deals: number; cents: number; late: number; waits: number[] }>();
  for (const d of deals) {
    const state = paymentState(d, today);
    if (d.status === "archived" && state !== "paid") continue;
    const key = `${d.brand_name.trim().toLowerCase()}|${d.currency}`;
    const row = rows.get(key) ?? { brand: d.brand_name.trim(), currency: d.currency, deals: 0, cents: 0, late: 0, waits: [] };
    rows.set(key, row);
    row.deals++;
    if (state === "paid") {
      row.cents += Math.round(d.net_received! * 100);
      if (d.payment_due_date && d.paid_at! > d.payment_due_date) row.late++;
      if (d.invoice_date && d.paid_at! >= d.invoice_date)
        row.waits.push((Date.parse(d.paid_at!) - Date.parse(d.invoice_date)) / 86_400_000);
    } else if (state === "overdue") row.late++;
  }
  return [...rows.values()]
    .map(({ cents, waits, ...row }) => ({
      ...row,
      paid: cents / 100,
      daysToPay: waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : null,
    }))
    .sort((a, b) => a.currency.localeCompare(b.currency) || b.paid - a.paid);
}

export const paidInYear = (deals: Deal[], year: string, today: ISODate) =>
  deals
    .filter((d) => paymentState(d, today) === "paid" && d.paid_at!.startsWith(year))
    .sort((a, b) => a.paid_at!.localeCompare(b.paid_at!));

/** A spreadsheet runs cells starting with = + - @ as formulas, so those get a leading apostrophe. */
export const toCsv = (rows: (string | number | null)[][]) =>
  rows
    .map((row) =>
      row
        .map((value) => {
          const text = String(value ?? "");
          const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
          return `"${safe.replaceAll('"', '""')}"`;
        })
        .join(","),
    )
    .join("\r\n");
