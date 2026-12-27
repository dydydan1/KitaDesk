// Runs against the local Supabase as real signed-in users. Never point this at production: it creates accounts.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEAL_STATUSES, TRANSITIONS, type DealStatus } from "../lib/domain.ts";
import { sampleDeals } from "../lib/sample-deals.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
assert.match(url, /^http:\/\/(127\.0\.0\.1|localhost):/, "test:db only runs against a local Supabase");

const client = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const run = crypto.randomUUID().slice(0, 8);
const TABLES = ["profiles", "deals", "deliverables", "rights_terms", "activity_events", "rate_card_services"];

const visitor = client();
const benPassword = crypto.randomUUID();
let ana: SupabaseClient, ben: SupabaseClient, anaId: string, benId: string, dealId: string;

async function newCreator(name: string, password: string = crypto.randomUUID()): Promise<[SupabaseClient, string]> {
  const supabase = client();
  const { data, error } = await supabase.auth.signUp({ email: `${name}-${run}@example.com`, password });
  assert.ifError(error);
  assert.ifError((await supabase.from("profiles").insert({ display_name: name })).error);
  return [supabase, data.user!.id];
}

async function insertDeal(supabase: SupabaseClient, fields: object = {}): Promise<string> {
  const { data, error } = await supabase
    .from("deals").insert({ brand_name: "Private Brand", campaign_title: "Secret", ...fields }).select("id").single();
  assert.ifError(error);
  return data!.id;
}

before(async () => {
  [[ana, anaId], [ben, benId]] = await Promise.all([newCreator("ana"), newCreator("ben", benPassword)]);
  dealId = await insertDeal(ana, { gross_fee: 5000, brand_contact_email: "client@example.com" });
  for (const [table, row] of [
    ["deliverables", { deal_id: dealId, content_type: "ugc_video" }],
    ["rights_terms", { deal_id: dealId }],
    ["rate_card_services", { name: "Reel", content_type: "instagram_reel", starting_price: 8000 }],
    ["rate_card_services", { name: "Hidden service", content_type: "other", is_visible: false }],
  ] as const) assert.ifError((await ana.from(table).insert(row)).error);
});

test("another creator can't read, change or delete anything", async () => {
  for (const table of TABLES) {
    assert.ok((await ana.from(table).select("*").eq("user_id", anaId)).data!.length, `ana sees her ${table}`);
    assert.deepEqual((await ben.from(table).select("*").eq("user_id", anaId)).data, [], `ben reads ${table}`);
    if (table === "activity_events") continue;
    const stamp = { updated_at: "2000-01-01" };
    assert.deepEqual((await ben.from(table).update(stamp).eq("user_id", anaId).select()).data, [], `ben updates ${table}`);
    assert.deepEqual((await ben.from(table).delete().eq("user_id", anaId).select()).data, [], `ben deletes ${table}`);
  }
});

test("another creator can't add rows to a deal or in someone's name", async () => {
  const attempts = [
    ben.from("deliverables").insert({ deal_id: dealId, content_type: "other" }),
    ben.from("deliverables").insert({ deal_id: dealId, content_type: "other", user_id: anaId }),
    ben.from("rights_terms").upsert({ deal_id: dealId, rights_type: "paid_usage" }, { onConflict: "deal_id,user_id" }),
    ben.from("deals").insert({ brand_name: "x", campaign_title: "x", user_id: anaId }),
    ana.from("deals").update({ user_id: benId }).eq("id", dealId),
  ];
  for (const [i, { error }] of (await Promise.all(attempts)).entries()) assert.ok(error, `attempt ${i} must fail`);
});

test("visitors can't touch any table, and activity can't be forged", async () => {
  for (const table of TABLES) assert.ok((await visitor.from(table).select("*")).error, `visitor reads ${table}`);
  assert.ok((await visitor.from("deals").insert({ brand_name: "x", campaign_title: "x" })).error);
  assert.ok((await ana.from("activity_events").insert({ user_id: anaId, deal_id: dealId, event_type: "x" })).error);
  assert.ok((await ana.from("activity_events").delete().eq("deal_id", dealId)).error);
});

test("rate cards can't be read without signing in", async () => {
  assert.ok((await visitor.from("profiles").select("*")).error);
  assert.ok((await visitor.from("rate_card_services").select("*")).error);
  assert.ok((await visitor.rpc("get_public_rate_card", { slug: "anything" })).error, "the old public read is gone");
  assert.ok((await ana.from("profiles").update({ contact_url: "javascript:alert(1)" }).eq("user_id", anaId)).error);
});

test("the database allows exactly the transitions the app offers", async () => {
  const statuses = Object.keys(DEAL_STATUSES) as DealStatus[];
  const row = (status: DealStatus) => ({
    status, paid_at: "2026-12-01", net_received: 1, archive_reason: status === "archived" ? "lost" : null,
  });
  await Promise.all(statuses.map(async (from) => {
    for (const to of statuses.filter((s) => s !== from)) {
      const id = await insertDeal(ana, row(from));
      const { error } = await ana.from("deals").update(row(to)).eq("id", id);
      assert.equal(!error, TRANSITIONS[from].includes(to), `${from} to ${to}`);
    }
  }));
});

test("archiving needs a reason, paid needs a payment, and both are logged", async () => {
  const id = await insertDeal(ana);
  const move = (fields: object) => ana.from("deals").update(fields).eq("id", id);
  assert.ok((await move({ status: "archived" })).error);
  for (const status of ["negotiating", "confirmed", "creating", "posted"]) assert.ifError((await move({ status })).error);
  assert.ok((await move({ status: "paid" })).error);
  assert.ifError((await move({ status: "paid", paid_at: "2026-12-27", net_received: 4900 })).error);
  const { data } = await ana.from("activity_events").select("event_type").eq("deal_id", id);
  const types = data!.map((e) => e.event_type);
  assert.equal(types.filter((t) => t === "status_changed").length, 5);
  assert.equal(types.filter((t) => t === "payment_received").length, 1);
  assert.equal(types.filter((t) => t === "deal_created").length, 1);
});

test("sample deals load", async () => {
  const { deals, deliverables, rights } = sampleDeals("2026-12-27");
  for (const [table, rows] of [["deals", deals], ["deliverables", deliverables], ["rights_terms", rights]] as const)
    assert.ifError((await ben.from(table).insert(rows)).error);
  // The app reads rights as one object per deal. A list here silently hides every expiry alert.
  const { data } = await ben.from("deals").select("rights_terms(*)").eq("id", rights[0].deal_id).single();
  assert.equal((data!.rights_terms as unknown as { deal_id: string }).deal_id, rights[0].deal_id);
});

test("photos can only go in the owner's folder, as images", async () => {
  const png = new Blob([new Uint8Array(8)], { type: "image/png" });
  assert.ifError((await ana.storage.from("avatars").upload(`${anaId}/photo`, png, { upsert: true })).error);
  assert.ok((await ben.storage.from("avatars").upload(`${anaId}/photo`, png, { upsert: true })).error);
  assert.ok((await visitor.storage.from("avatars").upload(`${anaId}/x`, png)).error);
  const html = new Blob(["<script>"], { type: "text/html" });
  assert.ok((await ana.storage.from("avatars").upload(`${anaId}/page`, html)).error);
});

// Last, because it removes ben.
test("deleting an account removes only that account", async () => {
  assert.ok((await visitor.rpc("delete_own_account")).error, "visitors can't call it");
  await insertDeal(ben);
  assert.ifError((await ben.rpc("delete_own_account")).error);
  for (const table of TABLES) assert.deepEqual((await ben.from(table).select("*")).data, [], `ben's ${table} are gone`);
  const login = await client().auth.signInWithPassword({ email: `ben-${run}@example.com`, password: benPassword });
  assert.equal(login.error?.code, "invalid_credentials");
  assert.ok((await ana.from("deals").select("id")).data!.length, "ana keeps her deals");
});

test("creators can read their payments but can't write them or mark them paid", async () => {
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const intent = `pi_${run}`;
  const row = { user_id: anaId, plan: "creator", amount: 19900, payment_intent_id: intent, checkout_url: "https://pm.test" };
  assert.ifError((await admin.from("payments").insert(row)).error);
  const paidUntil = async () => (await ana.from("payments").select("paid_until").single()).data!.paid_until;

  assert.ok((await ana.from("payments").insert({ ...row, payment_intent_id: `${intent}-fake` })).error, "insert");
  assert.ok((await ana.from("payments").update({ paid_until: "2099-01-01" }).eq("user_id", anaId)).error, "update");
  assert.ok((await ana.rpc("record_payment", { intent, paid_amount: 19900 })).error, "rpc");
  assert.deepEqual((await ben.from("payments").select("*")).data, []);
  assert.ok((await visitor.from("payments").select("*")).error);

  await admin.rpc("record_payment", { intent, paid_amount: 100 });
  assert.equal(await paidUntil(), null, "wrong amount");
  await admin.rpc("record_payment", { intent, paid_amount: 19900 });
  const first = await paidUntil();
  assert.ok(first);
  await admin.rpc("record_payment", { intent, paid_amount: 19900 });
  assert.equal(await paidUntil(), first, "a repeated event adds nothing");
});

test("rate limits count attempts and only the server can touch them", async () => {
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const hit = async (who: SupabaseClient, window_seconds = 60) =>
    who.rpc("hit_rate_limit", { bucket: `test-${run}`, max_hits: 2, window_seconds });
  assert.deepEqual([(await hit(admin)).data, (await hit(admin)).data, (await hit(admin)).data], [true, true, false]);
  for (const outsider of [visitor, ana]) assert.ok((await hit(outsider)).error);
  assert.ok((await ana.from("rate_limits").select("*")).error);
});

test("a signed-in creator can't fill the database or storage by calling it directly", async () => {
  const huge = "x".repeat(70_000);
  assert.ok((await ana.from("deals").update({ notes: huge }).eq("id", dealId)).error, "huge row");
  const service = { name: "s", content_type: "other" };
  assert.ok((await ana.from("rate_card_services").insert(Array.from({ length: 60 }, () => service))).error, "too many rows");
  const photo = new Blob(["x"], { type: "image/png" });
  assert.ok((await ana.storage.from("avatars").upload(`${anaId}/extra`, photo)).error, "extra file");
  assert.ifError((await ana.storage.from("avatars").upload(`${anaId}/photo`, photo, { upsert: true })).error);
  await ana.storage.from("avatars").remove([`${anaId}/photo`]);
});

test("the trial start date can't be moved", async () => {
  const read = async () => (await ana.from("profiles").select("created_at").eq("user_id", anaId).single()).data!.created_at;
  const before = await read();
  assert.ifError((await ana.from("profiles").update({ created_at: "2099-01-01" }).eq("user_id", anaId)).error);
  assert.equal(await read(), before);
});

test("rate card style is limited to known colors and three links", async () => {
  const save = (row: object) => ana.from("profiles").update(row).eq("user_id", anaId);
  assert.ifError((await save({ rate_card_color: "navy", work_links: ["https://example.com"] })).error);
  assert.ok((await save({ rate_card_color: "pink" })).error);
  assert.ok((await save({ work_links: ["https://a.com", "https://b.com", "https://c.com", "https://d.com"] })).error);
});
