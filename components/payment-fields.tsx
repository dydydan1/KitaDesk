import { PAYMENT_CHANNELS, type Deal } from "@/lib/domain";
import { Field, Select } from "./form";

/** What recording a payment asks for, shared by the deal page and the "Move to Paid" dialog. */
export function PaymentFields({ deal, net, paidAt }: { deal: Deal; net: number | null; paidAt: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={`Net received (${deal.currency})`} name="net_received" inputMode="decimal" defaultValue={net} />
      <Field label="Date paid" name="paid_at" type="date" defaultValue={paidAt} />
      <Field label={`Withholding tax (${deal.currency})`} name="withholding_tax" inputMode="decimal" defaultValue={deal.withholding_tax} />
      <Select label="Paid through" name="payment_channel" options={PAYMENT_CHANNELS} placeholder="Not set" defaultValue={deal.payment_channel} />
    </div>
  );
}
