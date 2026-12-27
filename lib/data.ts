import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { addDays, planAccess, todayIn, type ActivityEvent, type Deal, type Profile, type Service } from "./domain";
import { checkoutEnabled } from "./paymongo";
import { TRIAL_DAYS } from "./plans";
import { requireUser } from "./supabase";

// Row-level security limits every query here to the signed-in creator's own rows.

const DEAL_COLUMNS = "*, deliverables(*), rights_terms(*)";

/** The signed-in creator and today's date where they live. Sends new accounts to onboarding. */
export const getProfile = cache(async (): Promise<{ profile: Profile; today: string }> => {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  if (!data) redirect("/onboarding");
  return { profile: data as Profile, today: todayIn(data.timezone) };
});

/** Plan limits apply only while creators can actually pay. */
export const getAccess = cache(async () => {
  const { profile, today } = await getProfile();
  const trialEnds = addDays(todayIn(profile.timezone, new Date(profile.created_at)), TRIAL_DAYS);
  if (!checkoutEnabled()) return { trialEnds, maxActive: Infinity, rateCard: true };
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("payments").select("plan").gt("paid_until", new Date().toISOString())
    .order("paid_at", { ascending: false }).limit(1);
  if (error) throw error;
  // shortcut: checked in the app only, so calling Supabase directly skips it; move into the database
  // if anyone starts doing that.
  return { trialEnds, ...planAccess(trialEnds, data[0]?.plan, today) };
});

// shortcut: loads every deal and computes in memory; Supabase caps a response at 1,000 rows, so move
// totals and filters into SQL before a creator can reach 1,000 deals (8+ years at 10 a month).
export const getDeals = cache(async (): Promise<Deal[]> => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("deals")
    .select(DEAL_COLUMNS)
    .order("created_at", { ascending: false })
    .order("created_at", { referencedTable: "deliverables" });
  if (error) throw error;
  return data as Deal[];
});

export async function getDeal(id: string): Promise<Deal> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("deals")
    .select(DEAL_COLUMNS)
    .eq("id", id)
    .order("created_at", { referencedTable: "deliverables" })
    .maybeSingle();
  // 22P02: the id in the address isn't a UUID.
  if (error && error.code !== "22P02") throw error;
  if (!data) notFound();
  return data as Deal;
}

export async function getActivity(dealId: string): Promise<ActivityEvent[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("activity_events")
    .select("id, event_type, metadata, created_at")
    .eq("deal_id", dealId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as ActivityEvent[];
}

export async function getServices(): Promise<Service[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("rate_card_services")
    .select("*")
    .order("sort_order")
    .order("created_at");
  if (error) throw error;
  return data as Service[];
}
