"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { checkoutEnabled, createPayment, paidAmount } from "../paymongo";
import { adminClient, recordPayment } from "../payments";
import { PAYMENT_METHODS, PLANS, type PaymentMethod } from "../plans";
import { allowed, TOO_MANY } from "../rate-limit";
import { requireUser } from "../supabase";
import { failed, NOT_FOUND, type ActionResult } from "./result";

/** Remembers which plan the creator wants and, when checkout is set up, starts a payment for it. */
export async function choosePlan(planId: string, method: PaymentMethod): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const plan = PLANS.find((p) => p.id === planId);
  if (!plan || !Object.hasOwn(PAYMENT_METHODS, method)) return { message: "That plan isn't available." };
  if (!(await allowed("choose-plan", [userId, 10, 60]))) return TOO_MANY;
  // Users can edit their own metadata, so this is a wish, never proof of payment or a reason to unlock anything.
  const { error } = await supabase.auth.updateUser({ data: { chosen_plan: plan.id } });
  if (error) return failed(error);

  if (checkoutEnabled()) {
    try {
      const amount = plan.price * 100; // the price comes from the server, never from the form
      // Next.js has already checked that a server action's Origin matches this site.
      const returnUrl = `${(await headers()).get("origin")}/billing`;
      const { intentId, url } = await createPayment(method, amount, `KitaDesk ${plan.name}, 30 days`, returnUrl);
      const saved = await adminClient()
        .from("payments")
        .insert({ user_id: userId, plan: plan.id, amount, payment_intent_id: intentId, checkout_url: url });
      if (saved.error) throw saved.error;
    } catch (error) {
      console.error(error);
      return { message: "Couldn't start the payment. Nothing was charged, so try again." };
    }
  }
  revalidatePath("/billing");
  return { ok: true };
}

/** Asks PayMongo directly, for when its webhook is late or can't reach this server. */
export async function checkPayment(paymentId: string): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  if (!checkoutEnabled()) return NOT_FOUND;
  if (!(await allowed("check-payment", [userId, 30, 15]))) return TOO_MANY;
  // Row-level security makes someone else's payment invisible here.
  const { data } = await supabase.from("payments").select("payment_intent_id").eq("id", paymentId).maybeSingle();
  if (!data) return NOT_FOUND;
  try {
    const amount = await paidAmount(data.payment_intent_id);
    if (amount === null) return { message: "PayMongo hasn't received this payment yet." };
    await recordPayment(data.payment_intent_id, amount);
  } catch (error) {
    console.error(error);
    return { message: "Couldn't check with PayMongo. Try again in a moment." };
  }
  revalidatePath("/billing");
  return { ok: true };
}
