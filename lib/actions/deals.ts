"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { activeDealCount, DEAL_STATUSES, TRANSITIONS, type DealStatus } from "../domain";
import { sampleDeals } from "../sample-deals";
import {
  archiveSchema, dealSchema, deliverableSchema, deliverableStatusSchema, feeSchema, paymentSchema, rightsSchema,
  statusSchema,
} from "../schemas";
import { requireUser } from "../supabase";
import { getAccess, getDeals, getProfile } from "../data";
import { failed, fields, invalid, NOT_FOUND, type ActionResult } from "./result";

// Ids come from the browser. Each write filters by user_id and checks that a row matched;
// row-level security enforces the same rule again in the database.

const saved = (message: string): ActionResult => {
  revalidatePath("/", "layout");
  return { ok: true, message };
};

export async function createDeal(formData: FormData): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsed = dealSchema.safeParse(fields(formData, ["platforms"]));
  if (!parsed.success) return invalid(parsed.error);
  const active = !["paid", "archived"].includes(parsed.data.status);
  if (active && activeDealCount(await getDeals()) >= (await getAccess()).maxActive)
    return { message: "Your plan's active deal limit is reached. See Settings, then Plan and billing." };
  const { data, error } = await supabase.from("deals").insert(parsed.data).select("id").single();
  if (error) return failed(error);
  revalidatePath("/", "layout");
  redirect(`/deals/${data.id}`);
}

export async function updateDeal(id: string, formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { data: deal } = await supabase.from("deals").select("status").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!deal) return NOT_FOUND;
  const parsed = dealSchema.safeParse({ ...fields(formData, ["platforms"]), status: deal.status });
  if (!parsed.success) return invalid(parsed.error);
  // Status only changes through changeStatus, so a stale edit form can't undo a move.
  const changes = { ...parsed.data, status: undefined };
  const { data, error } = await supabase.from("deals").update(changes).eq("id", id).eq("user_id", userId).select("id");
  if (error) return failed(error);
  if (!data.length) return NOT_FOUND;
  revalidatePath("/", "layout");
  redirect(`/deals/${id}`);
}

export async function changeStatus(id: string, formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const next = statusSchema.safeParse(formData.get("status"));
  if (!next.success) return { message: "Choose a status from the list." };
  const status = next.data as DealStatus;

  const { data: deal } = await supabase
    .from("deals")
    .select("status, gross_fee, withholding_tax, paid_at, net_received")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!deal) return NOT_FOUND;
  const from = deal.status as DealStatus;
  if (!TRANSITIONS[from].includes(status))
    return { message: `A deal can't move from ${DEAL_STATUSES[from]} to ${DEAL_STATUSES[status]}. Refresh the page.` };

  let extra = {};
  if (status === "archived") {
    const parsed = archiveSchema.safeParse(fields(formData));
    if (!parsed.success) return { errors: { archive_reason: ["Choose a reason"] } };
    extra = parsed.data;
  } else if (status === "confirmed" && deal.gross_fee === null) {
    const parsed = feeSchema.safeParse(fields(formData));
    if (!parsed.success) return invalid(parsed.error);
    extra = parsed.data;
  } else if (status === "paid" && (deal.paid_at === null || deal.net_received === null)) {
    const parsed = paymentSchema.safeParse(fields(formData));
    if (!parsed.success) return invalid(parsed.error);
    if (deal.gross_fee !== null && parsed.data.withholding_tax > deal.gross_fee)
      return { errors: { withholding_tax: ["Withholding tax can't be more than the fee"] } };
    extra = parsed.data;
  }

  const { data, error } = await supabase
    .from("deals")
    .update({ status, ...extra })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", from)
    .select("id");
  if (error) return failed(error);
  if (!data.length) return { message: "This deal changed somewhere else. Refresh the page." };
  return saved(`Moved to ${DEAL_STATUSES[status]}.`);
}

export async function recordPayment(id: string, formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const parsed = paymentSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { data: deal } = await supabase
    .from("deals")
    .select("gross_fee")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!deal) return NOT_FOUND;
  if (deal.gross_fee !== null && parsed.data.withholding_tax > deal.gross_fee)
    return { errors: { withholding_tax: ["Withholding tax can't be more than the fee"] } };
  const { error } = await supabase.from("deals").update(parsed.data).eq("id", id).eq("user_id", userId);
  if (error) return failed(error);
  return saved("Payment recorded.");
}

export async function deleteDeal(id: string): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("deals").delete().eq("id", id).eq("user_id", userId);
  if (error) return failed(error);
  revalidatePath("/", "layout");
  redirect("/deals");
}

export async function saveDeliverable(
  dealId: string,
  id: string | null,
  formData: FormData,
): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const parsed = deliverableSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  // On insert, the (deal_id, user_id) foreign key rejects a deal that isn't this creator's.
  const { data, error } = id
    ? await supabase.from("deliverables").update(parsed.data).eq("id", id).eq("user_id", userId).select("id")
    : await supabase.from("deliverables").insert({ ...parsed.data, deal_id: dealId }).select("id");
  if (error) return failed(error);
  if (!data.length) return NOT_FOUND;
  return saved(id ? "Deliverable saved." : "Deliverable added.");
}

export async function setDeliverableStatus(id: string, formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const status = deliverableStatusSchema.safeParse(formData.get("status"));
  if (!status.success) return { message: "Choose a status from the list." };
  const { data, error } = await supabase
    .from("deliverables")
    .update({ status: status.data })
    .eq("id", id)
    .eq("user_id", userId)
    .select("id");
  if (error) return failed(error);
  if (!data.length) return NOT_FOUND;
  return saved("Status saved.");
}

export async function deleteDeliverable(id: string): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("deliverables").delete().eq("id", id).eq("user_id", userId);
  if (error) return failed(error);
  return saved("Deliverable deleted.");
}

export async function saveRights(dealId: string, formData: FormData): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsed = rightsSchema.safeParse(fields(formData, ["paid_usage_platforms"]));
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase
    .from("rights_terms")
    .upsert({ ...parsed.data, deal_id: dealId }, { onConflict: "deal_id,user_id" });
  if (error) return failed(error);
  return saved("Usage rights saved.");
}

export async function setForm2307(id: string, received: boolean): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from("deals").update({ form_2307_received: received === true }).eq("id", id).eq("user_id", userId).select("id");
  if (error) return failed(error);
  if (!data.length) return NOT_FOUND;
  return saved(received ? "Marked as received." : "Marked as missing.");
}

export async function addSampleDeals(): Promise<ActionResult> {
  if (process.env.NODE_ENV === "production") return { message: "Sample deals are only available in development." };
  const { supabase } = await requireUser();
  const { today } = await getProfile();
  if ((await getDeals()).length) return { message: "You already have deals, so samples weren't added." };
  const { deals, deliverables, rights } = sampleDeals(today);
  for (const [table, rows] of [["deals", deals], ["deliverables", deliverables], ["rights_terms", rights]] as const) {
    const { error } = await supabase.from(table).insert(rows);
    if (error) return failed(error);
  }
  return saved("Sample deals added.");
}
