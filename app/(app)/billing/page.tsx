import type { Metadata } from "next";
import { Form, Submit } from "@/components/form";
import { Badge, PageHeader } from "@/components/ui";
import { checkPayment, choosePlan } from "@/lib/actions/billing";
import { getProfile } from "@/lib/data";
import { addDays, formatDate, formatMoney, todayIn } from "@/lib/domain";
import { checkoutEnabled } from "@/lib/paymongo";
import { PAYMENT_METHODS, PLANS, TRIAL_DAYS, type PaymentMethod } from "@/lib/plans";
import { requireUser } from "@/lib/supabase";

export const metadata: Metadata = { title: "Plan and billing" };

export default async function BillingPage() {
  const { profile, today } = await getProfile();
  const trialEnds = addDays(todayIn(profile.timezone, new Date(profile.created_at)), TRIAL_DAYS);
  // getUser, not the session token: the token can still hold the previous choice.
  const { supabase } = await requireUser();
  const { data } = await supabase.auth.getUser();
  const chosen = PLANS.find((plan) => plan.id === data.user?.user_metadata.chosen_plan);
  const checkout = checkoutEnabled();
  const payments = await supabase
    .from("payments")
    .select("id, plan, checkout_url, paid_at, paid_until, created_at")
    .order("created_at", { ascending: false })
    .limit(20);
  if (payments.error) throw payments.error;
  const now = new Date();
  const paid = payments.data
    .filter((p) => p.paid_until && new Date(p.paid_until) > now)
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at))[0];
  const newest = payments.data[0];
  // A QR Ph code lasts 30 minutes.
  const pending = checkout && newest && !newest.paid_at && now.getTime() - Date.parse(newest.created_at) < 30 * 60_000
    ? newest
    : undefined;
  const planName = (id: string) => PLANS.find((p) => p.id === id)?.name;
  return (
    <div className="max-w-3xl">
      <PageHeader title="Plan and billing" />
      <section className="panel mb-5 space-y-2 p-5 sm:p-6">
        <h2>{trialEnds >= today ? `Free trial until ${formatDate(trialEnds)}` : `Your free trial ended ${formatDate(trialEnds)}`}</h2>
        <p id="payment-status" className="max-w-prose">
          {checkout
            ? "Test mode: no real money moves. Each payment covers 30 days and nothing renews by itself."
            : "Online payment isn't open yet. Until it is, your account keeps every feature at no charge."}
        </p>
        <p role="status" className="max-w-prose font-medium">
          {paid
            ? `${planName(paid.plan)} is paid until ${formatDate(todayIn(profile.timezone, new Date(paid.paid_until)))} (test payment).`
            : chosen && `You chose ${chosen.name}. Nothing has been charged, and you can switch any time before paying.`}
        </p>
      </section>
      {pending && (
        <section aria-labelledby="pending" className="panel mb-5 space-y-3 p-5 sm:p-6">
          <h2 id="pending">Waiting for your {planName(pending.plan)} payment</h2>
          <p className="max-w-prose">
            Open PayMongo&apos;s test page and approve the payment there, then come back and check it.
          </p>
          <a href={pending.checkout_url} target="_blank" rel="noreferrer" className="btn btn-main">
            Open test payment page
          </a>
          <Form action={checkPayment.bind(null, pending.id)} className="">
            <Submit className="btn-quiet">Check payment</Submit>
          </Form>
        </section>
      )}
      <ul className="panel divide-y divide-line">
        {PLANS.map((plan) => (
          <li key={plan.id} className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
            <div className="grow basis-72">
              <h2>{plan.name}</h2>
              <p className="mt-1"><span className="font-display text-2xl font-semibold">{formatMoney(plan.price, "PHP")}</span> a month</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">{plan.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
            {!checkout && plan.id === chosen?.id ? (
              <Badge>Your choice</Badge>
            ) : (
              checkout ? (
                // Same name on both, so opening one plan's options closes the other's.
                <details name="pay" className="w-36 text-center">
                  <summary className="btn btn-solid w-full">Choose plan<span className="sr-only">, {plan.name}</span></summary>
                  <div className="mt-3 flex flex-col gap-2">
                    <p className="font-medium">Pay with</p>
                    {Object.entries(PAYMENT_METHODS).map(([method, label]) => (
                      <Form key={method} action={choosePlan.bind(null, plan.id, method as PaymentMethod)} className="">
                        <Submit className="btn-quiet w-36">{label}<span className="sr-only">, {plan.name}</span></Submit>
                      </Form>
                    ))}
                  </div>
                </details>
              ) : (
                <Form action={choosePlan.bind(null, plan.id, "gcash")} className="">
                  <Submit>Choose plan<span className="sr-only">, {plan.name}</span></Submit>
                </Form>
              )
            )}
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-prose text-muted">
        Payments are handled by PayMongo. {checkout ? "Ways to pay" : "Planned ways to pay"}: {Object.values(PAYMENT_METHODS).join(" and ")}.
        {paid && " Paying for a different plan starts it now and drops the days left on the current one."}
      </p>
    </div>
  );
}
