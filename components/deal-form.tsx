import Link from "next/link";
import {
  DEAL_STATUSES, PAYMENT_CHANNELS, PLATFORMS, type Currency, type Deal,
} from "@/lib/domain";
import type { FormAction } from "@/lib/actions/result";
import { Checkboxes, Field, Form, Select, Submit, TextArea } from "./form";

const STARTING_STATUSES = Object.fromEntries(Object.entries(DEAL_STATUSES).filter(([status]) => status !== "archived"));

/** Creating shows four short fields first. Editing opens every group. */
export function DealForm({ action, currency, deal }: { action: FormAction; currency: Currency; deal?: Deal }) {
  const group = "panel [&>summary]:font-display [&>summary]:p-5 [&>summary]:text-lg [&>summary]:font-semibold";
  return (
    <Form action={action} className="max-w-3xl space-y-4">
      <div className="panel grid gap-5 p-5 sm:grid-cols-2">
        <Field label="Brand name" name="brand_name" autoFocus={!deal} defaultValue={deal?.brand_name} />
        <Field label="Campaign title" name="campaign_title" placeholder="Holiday Reel, 2 Stories" defaultValue={deal?.campaign_title} />
        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          <Field label="Total agreed fee" name="gross_fee" inputMode="decimal" hint="Leave blank if you're still talking" defaultValue={deal?.gross_fee} />
          <Select label="Currency" name="currency" options={{ PHP: "PHP", USD: "USD" }} defaultValue={deal?.currency ?? currency} />
        </div>
        {!deal && <Select label="Status" name="status" options={STARTING_STATUSES} defaultValue="inquiry" />}
      </div>

      <details className={group} open={!!deal}>
        <summary>Campaign details</summary>
        <div className="grid gap-5 px-5 pb-5 sm:grid-cols-2">
          <Field label="Contact name" name="brand_contact_name" defaultValue={deal?.brand_contact_name} />
          <Field label="Contact email" name="brand_contact_email" type="email" defaultValue={deal?.brand_contact_email} />
          <div className="sm:col-span-2">
            <Checkboxes label="Platforms" name="platforms" options={PLATFORMS} defaultValue={deal?.platforms} />
          </div>
          <Field label="Campaign starts" name="campaign_start_date" type="date" defaultValue={deal?.campaign_start_date} />
          <Field label="Campaign ends" name="campaign_end_date" type="date" defaultValue={deal?.campaign_end_date} />
          <Field className="sm:col-span-2" label="Link to the brief" name="brief_url" inputMode="url" autoCapitalize="none" defaultValue={deal?.brief_url} />
          <TextArea className="sm:col-span-2" label="What the brand wants" name="campaign_description" defaultValue={deal?.campaign_description} />
          <TextArea className="sm:col-span-2" label="Private notes" name="notes" defaultValue={deal?.notes} />
        </div>
      </details>

      <details className={group} open={!!deal}>
        <summary>Invoice and payment</summary>
        <div className="grid gap-5 px-5 pb-5 sm:grid-cols-2">
          <Field label="Payment due date" name="payment_due_date" type="date" defaultValue={deal?.payment_due_date} />
          <Select label="Payment channel" name="payment_channel" options={PAYMENT_CHANNELS} placeholder="Not set" defaultValue={deal?.payment_channel} />
          <Field label="Invoice number" name="invoice_number" defaultValue={deal?.invoice_number} />
          <Field label="Invoice date" name="invoice_date" type="date" defaultValue={deal?.invoice_date} />
          <Field label="Withholding tax" name="withholding_tax" inputMode="decimal" hint="The amount the brand holds back, if any" defaultValue={deal?.withholding_tax ?? 0} />
          <div className="hidden sm:block" />
          <Field label="Net received" name="net_received" inputMode="decimal" hint="Fill in once you've been paid" defaultValue={deal?.net_received} />
          <Field label="Date paid" name="paid_at" type="date" defaultValue={deal?.paid_at} />
        </div>
      </details>

      <div className="flex flex-wrap items-start gap-3 pt-2">
        <Submit className="btn-main">{deal ? "Save deal" : "Add deal"}</Submit>
        <Link href={deal ? `/deals/${deal.id}` : "/deals"} className="btn btn-quiet">Cancel</Link>
      </div>
    </Form>
  );
}
