import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Skips row-level security. Only for recording checkouts and confirmed payments. */
export const adminClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });

export async function recordPayment(intent: string, amount: number) {
  const { error } = await adminClient().rpc("record_payment", { intent, paid_amount: amount });
  if (error) throw error;
}
