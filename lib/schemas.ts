import { z } from "zod";
import {
  ARCHIVE_REASONS, CONTENT_TYPES, CURRENCIES, DEAL_STATUSES, DELIVERABLE_STATUSES, PAYMENT_CHANNELS,
  PLATFORMS, RIGHTS_TYPES, USAGE_PLATFORMS,
} from "./domain.ts";

// Form fields arrive as strings; an empty one means "not set" and is stored as null.
const keys = <T extends object>(o: T) => z.enum(Object.keys(o) as [keyof T & string, ...(keyof T & string)[]]);
const empty = z.literal("").transform(() => null);
const required = (label: string, max = 120) =>
  z.string().trim().min(1, `Enter ${label}`).max(max, `Keep this under ${max} characters`);
const text = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`).transform((v) => v || null);
// The message sits on the inner check too: a union reports that one when only the format is wrong.
const orEmpty = <T extends z.ZodType>(build: (message: string) => T, message: string) =>
  z.union([empty, build(message)], message);
const date = orEmpty((m) => z.iso.date(m), "Enter a valid date");
const optional = <T extends object>(o: T) => orEmpty(() => keys(o), "Choose an option from the list");
const email = orEmpty((m) => z.email(m), "Enter an email like name@brand.com");
const url = z
  .string()
  .trim()
  .max(2000)
  // People paste "drive.google.com/..." from their phones.
  .transform((v) => (v && !/^[a-z][a-z0-9+.-]*:/i.test(v) ? `https://${v}` : v))
  .pipe(orEmpty((error) => z.url({ protocol: /^https?$/, error }), "Enter a web link, like https://drive.google.com/..."));
const amount = z
  .string()
  .trim()
  .transform((v) => v.replaceAll(",", ""))
  .pipe(
    orEmpty(
      (m) => z.string().regex(/^\d{1,9}(\.\d{1,2})?$/, m).transform(Number),
      "Enter an amount like 15000 or 15000.50",
    ),
  );
const count = orEmpty((m) => z.string().regex(/^\d{1,9}$/, m).transform(Number), "Enter a whole number");

const timezone = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "Choose a timezone");

export const loginSchema = z.object({
  email: z.email("Enter an email like name@example.com"),
  password: z.string().min(1, "Enter your password"),
});
export const newPasswordSchema = z.object({
  password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
});
export const signupSchema = loginSchema.extend(newPasswordSchema.shape);
export const emailSchema = loginSchema.pick({ email: true });

export const profileSchema = z.object({
  display_name: required("your display name", 80),
  handle: text(60),
  primary_platforms: z.array(keys(PLATFORMS)),
  default_currency: z.enum(CURRENCIES),
  timezone,
});

const dealFields = z.object({
  brand_name: required("the brand name"),
  campaign_title: required("a campaign title"),
  gross_fee: amount,
  currency: z.enum(CURRENCIES),
  brand_contact_name: text(120),
  brand_contact_email: email,
  campaign_description: text(4000),
  platforms: z.array(keys(PLATFORMS)),
  campaign_start_date: date,
  campaign_end_date: date,
  brief_url: url,
  notes: text(4000),
  invoice_number: text(60),
  invoice_date: date,
  payment_due_date: date,
  payment_channel: optional(PAYMENT_CHANNELS),
  withholding_tax: amount.transform((v) => v ?? 0),
  net_received: amount,
  paid_at: date,
  // On create this comes from the form; on edit the server passes the stored status.
  status: keys(DEAL_STATUSES),
});

const TAX_TOO_HIGH = "Withholding tax can't be more than the fee";

export const dealSchema = dealFields.superRefine((d, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (d.gross_fee === null && !["inquiry", "negotiating", "archived"].includes(d.status))
    issue("gross_fee", "Enter the agreed fee, or 0 for a gifted deal");
  if (d.gross_fee !== null && d.withholding_tax > d.gross_fee) issue("withholding_tax", TAX_TOO_HIGH);
  if (d.campaign_start_date && d.campaign_end_date && d.campaign_end_date < d.campaign_start_date)
    issue("campaign_end_date", "End date must be on or after the start date");
  if (d.status === "paid" || d.net_received !== null || d.paid_at) {
    if (d.net_received === null) issue("net_received", "Enter how much you received");
    if (!d.paid_at) issue("paid_at", "Enter the date you were paid");
  }
});

export const paymentSchema = z.object({
  withholding_tax: amount.transform((v) => v ?? 0),
  net_received: amount.refine((v) => v !== null, "Enter how much you received"),
  paid_at: date.refine((v) => v !== null, "Enter the date you were paid"),
  payment_channel: optional(PAYMENT_CHANNELS),
});
export const feeSchema = z.object({
  gross_fee: amount.refine((v) => v !== null, "Enter the agreed fee, or 0 for a gifted deal"),
});
export const archiveSchema = z.object({ archive_reason: keys(ARCHIVE_REASONS) });
export const statusSchema = keys(DEAL_STATUSES);

export const deliverableSchema = z.object({
  content_type: keys(CONTENT_TYPES),
  description: text(2000),
  platform: optional(PLATFORMS),
  due_date: date,
  post_date: date,
  draft_url: url,
  live_url: url,
  status: keys(DELIVERABLE_STATUSES),
  revision_count: count.transform((v) => v ?? 0),
  notes: text(2000),
});
export const deliverableStatusSchema = keys(DELIVERABLE_STATUSES);

export const rightsSchema = z
  .object({
    rights_type: keys(RIGHTS_TYPES),
    paid_usage_platforms: z.array(keys(USAGE_PLATFORMS)),
    rights_start_date: date,
    rights_end_date: date,
    exclusivity_category: text(80),
    exclusivity_end_date: date,
    renewal_fee: amount,
    notes: text(2000),
  })
  .superRefine((r, ctx) => {
    if (r.rights_type !== "none" && r.rights_start_date && r.rights_end_date && r.rights_end_date < r.rights_start_date)
      ctx.addIssue({
        code: "custom",
        path: ["rights_end_date"],
        message: "End date must be on or after the start date",
      });
  })
  // The form hides fields that don't apply to the chosen type, so drop what they still hold.
  .transform((r) => ({
    ...r,
    paid_usage_platforms: r.rights_type === "paid_usage" ? r.paid_usage_platforms : [],
    rights_start_date: r.rights_type === "none" ? null : r.rights_start_date,
    rights_end_date: r.rights_type === "none" ? null : r.rights_end_date,
  }));

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](-?[a-z0-9]){2,39}$/, "Use 3 to 40 letters and numbers, with single dashes between words");

export const rateCardSchema = z.object({
  rate_card_slug: slugSchema,
  headline: text(120),
  bio: text(1000),
  rate_card_notes: text(500),
  contact_email: email,
  contact_url: url,
});
export const socialAccountSchema = z.object({ platform: keys(PLATFORMS), handle: text(80), followers: count });

export const serviceSchema = z.object({
  name: required("a service name", 80),
  content_type: keys(CONTENT_TYPES),
  description: text(500),
  starting_price: amount,
  currency: z.enum(CURRENCIES),
  sort_order: count.transform((v) => v ?? 0),
  is_visible: z.literal("on").optional().transform(Boolean),
});
