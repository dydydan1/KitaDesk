import { createHmac } from "node:crypto";
import { findTestUrl, validSignature } from "../lib/paymongo.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays, addMonths, attentionItems, calendarEvents, expiryState, filterDeals, formatDate, formatMoney, incomeTotals,
  activeDealCount, brandReport, followUpMessages, paidInYear, quoteTotals, toCsv, nearestDeadline, paymentState, planAccess, relativeDay, reminderLines, suggestedStatus, todayIn, type Deal, type Deliverable, type Rights,
} from "../lib/domain.ts";
import { sampleDeals } from "../lib/sample-deals.ts";
import { dealSchema, deliverableSchema, paymentSchema, rightsSchema } from "../lib/schemas.ts";

const TODAY = "2026-12-27";

const deal = (d: Partial<Deal> = {}): Deal => ({
  id: "1", brand_name: "Brand", campaign_title: "Campaign", status: "inquiry", archive_reason: null,
  brand_contact_name: null, brand_contact_email: null, campaign_description: null, platforms: [],
  campaign_start_date: null, campaign_end_date: null, brief_url: null, notes: null, gross_fee: null, currency: "PHP",
  invoice_number: null, invoice_date: null, payment_due_date: null, payment_channel: null, withholding_tax: 0,
  net_received: null, paid_at: null, form_2307_received: false, deliverables: [], rights_terms: null, ...d,
});
const item = (d: Partial<Deliverable> = {}): Deliverable => ({
  id: "1", deal_id: "1", content_type: "tiktok_video", description: null, platform: null, due_date: null,
  post_date: null, draft_url: null, live_url: null, status: "not_started", revision_count: 0, notes: null, ...d,
});
const rights = (r: Partial<Rights> = {}): Rights => ({
  rights_type: "paid_usage", paid_usage_platforms: [], rights_start_date: null, rights_end_date: null,
  exclusivity_category: null, exclusivity_end_date: null, renewal_fee: null, notes: null, ...r,
});

test("today follows the creator's timezone, not UTC", () => {
  const lateUtc = new Date("2026-12-26T16:30:00Z"); // 00:30 on the 27th in Manila
  assert.equal(todayIn("Asia/Manila", lateUtc), "2026-12-27");
  assert.equal(todayIn("America/New_York", lateUtc), "2026-12-26");
});

test("date-only values never shift a day", () => {
  assert.equal(formatDate("2027-01-01"), "Jan 1, 2027");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2027-01", -1), "2026-12");
  assert.equal(relativeDay("2026-12-26", TODAY), "1 day ago");
  assert.equal(relativeDay("2026-12-28", TODAY), "tomorrow");
});

test("money shows the right symbol", () => {
  assert.equal(formatMoney(15000, "PHP"), "₱15,000");
  assert.equal(formatMoney(450.5, "USD"), "$450.50");
});

test("payment state", () => {
  assert.equal(paymentState(deal(), TODAY), "not_invoiced");
  assert.equal(paymentState(deal({ invoice_number: "1" }), TODAY), "awaiting_payment");
  assert.equal(paymentState(deal({ status: "awaiting_payment" }), TODAY), "awaiting_payment");
  assert.equal(paymentState(deal({ payment_due_date: TODAY }), TODAY), "awaiting_payment");
  assert.equal(paymentState(deal({ payment_due_date: "2026-12-26" }), TODAY), "overdue");
  assert.equal(paymentState(deal({ payment_due_date: "2026-12-01", paid_at: TODAY, net_received: 0 }), TODAY), "paid");
});

test("income totals keep currencies apart and ignore archived receivables", () => {
  const totals = incomeTotals([
    deal({ gross_fee: 1000.1, withholding_tax: 20.05, payment_due_date: "2026-12-10" }),
    deal({ gross_fee: 100, currency: "USD", payment_due_date: "2026-12-31" }),
    deal({ gross_fee: 500, payment_due_date: "2027-01-05" }),
    deal({ gross_fee: 9999, payment_due_date: "2026-12-10", status: "archived", archive_reason: "lost" }),
    deal({ status: "archived", archive_reason: "historical", paid_at: "2026-12-01", net_received: 700.7 }),
    deal({ status: "paid", paid_at: "2026-11-30", net_received: 300 }),
  ], TODAY);
  assert.deepEqual(totals.expected, { PHP: 1000.1, USD: 100 });
  assert.deepEqual(totals.received, { PHP: 700.7, USD: 0 });
  assert.deepEqual(totals.outstanding, { PHP: 1480.05, USD: 100 });
  assert.deepEqual(totals.overdue, { PHP: 980.05, USD: 0 });
});

test("rights expire after their last day and warn from 30 days out", () => {
  assert.equal(expiryState("2026-12-26", TODAY), "expired");
  assert.equal(expiryState(TODAY, TODAY), "expiring_soon");
  assert.equal(expiryState("2027-01-26", TODAY), "expiring_soon"); // exactly 30 days
  assert.equal(expiryState("2027-01-27", TODAY), "active");
});

test("attention covers overdue work, overdue money, and rights on finished deals", () => {
  const kinds = (d: Deal) => attentionItems([d], TODAY).map((e) => e.kind);
  assert.deepEqual(kinds(deal({ deliverables: [item({ due_date: "2026-12-01" })] })), ["deliverable"]);
  assert.deepEqual(kinds(deal({ deliverables: [item({ due_date: "2026-12-01", status: "posted" })] })), []);
  assert.deepEqual(kinds(deal({ deliverables: [item({ due_date: TODAY })] })), []);
  assert.deepEqual(kinds(deal({ payment_due_date: "2026-12-01" })), ["payment"]);
  const terms = rights({ rights_end_date: "2027-01-10", exclusivity_end_date: "2027-01-12" });
  assert.deepEqual(kinds(deal({ status: "archived", archive_reason: "historical", rights_terms: terms })), ["rights", "rights"]);
  assert.deepEqual(kinds(deal({ status: "archived", archive_reason: "lost", rights_terms: terms })), []);
});

test("nearest deadline ignores finished work and paid invoices", () => {
  const d = deal({
    payment_due_date: "2027-01-05",
    deliverables: [item({ due_date: "2026-12-01", status: "cancelled" }), item({ due_date: "2027-01-08" })],
  });
  assert.equal(nearestDeadline(d, TODAY)?.date, "2027-01-05");
  assert.equal(nearestDeadline({ ...d, paid_at: TODAY, net_received: 1 }, TODAY)?.date, "2027-01-08");
});

test("status suggestions are always allowed moves", () => {
  assert.equal(suggestedStatus(deal({ status: "creating", deliverables: [item({ status: "posted" })] }), TODAY)?.status, "posted");
  assert.equal(suggestedStatus(deal({ status: "creating" }), TODAY), null);
  assert.equal(suggestedStatus(deal({ status: "creating", paid_at: TODAY, net_received: 1 }), TODAY), null);
  assert.equal(suggestedStatus(deal({ status: "posted", paid_at: TODAY, net_received: 1 }), TODAY)?.status, "paid");
});

test("filters hide archived deals unless asked for", () => {
  const deals = [
    deal({ brand_name: "Tala", platforms: ["tiktok"] }),
    deal({ brand_name: "Alon", status: "archived", archive_reason: "lost" }),
  ];
  const names = (f: object) => filterDeals(deals, f, TODAY).map((d) => d.brand_name);
  assert.deepEqual(names({}), ["Tala"]);
  assert.deepEqual(names({ status: "archived" }), ["Alon"]);
  assert.deepEqual(names({ q: " tal " }), ["Tala"]);
  assert.deepEqual(names({ platform: "instagram" }), []);
  assert.deepEqual(names({ payment: "not_invoiced", brand: "Tala" }), ["Tala"]);
});

test("sample deals trigger every kind of alert and calendar entry", () => {
  const s = sampleDeals(TODAY);
  const deals = s.deals.map((d) => deal({
    ...d,
    deliverables: s.deliverables.filter((x) => x.deal_id === d.id).map((x) => item(x)),
    rights_terms: rights(s.rights.find((r) => r.deal_id === d.id) ?? { rights_type: "none" }),
  }));
  assert.deepEqual(new Set(attentionItems(deals, TODAY).map((e) => e.kind)), new Set(["deliverable", "payment", "rights"]));
  assert.deepEqual(new Set(calendarEvents(deals, TODAY).map((e) => e.kind)), new Set(["deliverable", "post", "payment", "rights"]));
});

const dealForm = {
  brand_name: " Tala ", campaign_title: "Reel", gross_fee: "", currency: "PHP", brand_contact_name: "",
  brand_contact_email: "", campaign_description: "", platforms: [], campaign_start_date: "", campaign_end_date: "",
  brief_url: "", notes: "", invoice_number: "", invoice_date: "", payment_due_date: "", payment_channel: "",
  withholding_tax: "", net_received: "", paid_at: "", status: "inquiry",
};
const badFields = (input: object) =>
  dealSchema.safeParse({ ...dealForm, ...input }).error?.issues.map((i) => i.path[0]) ?? [];

test("deal form", () => {
  const minimal = dealSchema.parse(dealForm);
  assert.equal(minimal.brand_name, "Tala");
  assert.equal(minimal.gross_fee, null);
  assert.equal(minimal.withholding_tax, 0);
  assert.equal(dealSchema.parse({ ...dealForm, gross_fee: "15,000.50" }).gross_fee, 15000.5);
  assert.equal(dealSchema.parse({ ...dealForm, brief_url: "drive.google.com/x" }).brief_url, "https://drive.google.com/x");
  assert.deepEqual(badFields({ status: "confirmed" }), ["gross_fee"]);
  assert.deepEqual(badFields({ status: "paid", gross_fee: "1" }), ["net_received", "paid_at"]);
  assert.deepEqual(badFields({ gross_fee: "-5" }), ["gross_fee"]);
  assert.deepEqual(badFields({ gross_fee: "10", withholding_tax: "11" }), ["withholding_tax"]);
  assert.deepEqual(badFields({ brief_url: "javascript:alert(1)" }), ["brief_url"]);
  assert.deepEqual(badFields({ payment_due_date: "2026-02-30" }), ["payment_due_date"]);
  assert.deepEqual(badFields({ campaign_start_date: "2026-02-02", campaign_end_date: "2026-02-01" }), ["campaign_end_date"]);
});

test("errors say how to fix the field", () => {
  const messages = dealSchema.safeParse({
    ...dealForm, brief_url: "javascript:x", gross_fee: "abc", brand_contact_email: "x", paid_at: "x", payment_channel: "x",
  }).error!.issues.map((i) => i.message);
  assert.deepEqual(messages.map((m) => m.split(" ")[0]), ["Enter", "Enter", "Enter", "Choose", "Enter"]);
});

test("payment, deliverable, rights forms", () => {
  const payment = { withholding_tax: "", net_received: "", paid_at: TODAY, payment_channel: "gcash" };
  assert.equal(paymentSchema.safeParse(payment).success, false);
  assert.equal(paymentSchema.parse({ ...payment, net_received: "0" }).net_received, 0);

  const blank = { description: "", platform: "", due_date: "", post_date: "", draft_url: "", live_url: "", notes: "" };
  assert.equal(
    deliverableSchema.parse({ ...blank, content_type: "ugc_video", status: "approved", revision_count: "" }).revision_count, 0,
  );

  const hidden = rightsSchema.parse({
    rights_type: "none", paid_usage_platforms: ["meta"], rights_start_date: TODAY, rights_end_date: "2026-01-01",
    exclusivity_category: "telco", exclusivity_end_date: TODAY, renewal_fee: "", notes: "",
  });
  assert.deepEqual([hidden.paid_usage_platforms, hidden.rights_end_date, hidden.exclusivity_end_date], [[], null, TODAY]);
});

test("only a correctly signed PayMongo webhook is accepted, and the test link is found wherever it is", () => {
  const sign = (body: string) => createHmac("sha256", "whsk").update(`1.${body}`).digest("hex");
  assert.ok(validSignature(`t=1,te=${sign("{}")},li=`, "{}", "whsk"));
  assert.ok(!validSignature(`t=1,te=${sign("{}")},li=`, '{"a":1}', "whsk"), "changed body");
  assert.ok(!validSignature(`t=1,te=,li=${sign("{}")}`, "{}", "whsk"), "live signature");
  assert.ok(!validSignature(null, "{}", "whsk"));
  assert.equal(findTestUrl({ attributes: { next_action: { code: { test_url: "https://pm.test/x" } } } }), "https://pm.test/x");
  assert.equal(findTestUrl({ next_action: { test_url: "javascript:alert(1)" } }), undefined);
});

test("plan access: trial, each plan, and after the trial", () => {
  assert.deepEqual(planAccess(TODAY, undefined, TODAY), { maxActive: Infinity, premium: true });
  assert.deepEqual(planAccess("2026-12-26", undefined, TODAY), { maxActive: 0, premium: false });
  assert.deepEqual(planAccess("2026-12-26", "creator", TODAY), { maxActive: 10, premium: false });
  assert.deepEqual(planAccess("2026-12-26", "premium", TODAY), { maxActive: Infinity, premium: true });
  assert.equal(activeDealCount([deal(), deal({ status: "posted" }), deal({ status: "paid" }), deal({ status: "archived" })]), 2);
});

test("follow-ups are offered only for money still owed, with the right tense", () => {
  const owed = deal({ gross_fee: 5000, withholding_tax: 500, payment_due_date: "2026-12-20" });
  const late = followUpMessages(owed, "Bea", TODAY)!;
  assert.match(late.English, /₱4,500 .*was due on Dec 20, 2026/);
  assert.match(late.Taglish, /na due po noong Dec 20, 2026/);
  assert.match(followUpMessages({ ...owed, payment_due_date: "2027-01-05" }, "Bea", TODAY)!.English, /is due on/);
  assert.equal(followUpMessages({ ...owed, paid_at: TODAY, net_received: 4500 }, "Bea", TODAY), null);
  assert.equal(followUpMessages(deal({ gross_fee: 5000 }), "Bea", TODAY), null, "not invoiced yet");
});

test("reminders mention an item only on its notice days", () => {
  const due = (date: string) => reminderLines([deal({ gross_fee: 100, payment_due_date: date })], TODAY);
  assert.equal(due(TODAY).length, 1);
  assert.equal(due("2026-12-26").length, 1, "1 day late");
  assert.equal(due("2026-12-25").length, 0, "2 days late");
  assert.equal(due("2026-12-20").length, 1, "7 days late");
  const content = (date: string, status: Deliverable["status"] = "not_started") =>
    reminderLines([deal({ deliverables: [item({ due_date: date, status })] })], TODAY);
  assert.equal(content("2026-12-28").length, 1, "tomorrow");
  assert.equal(content("2026-12-29").length, 0);
  assert.equal(content("2026-12-28", "posted").length, 0, "already done");
  assert.equal(reminderLines([deal({ rights_terms: rights({ rights_end_date: "2027-01-03" }) })], TODAY).length, 1);
});

test("quote totals stay exact and never mix currencies", () => {
  const lines = [
    { name: "Reel", quantity: 3, price: 0.1, currency: "PHP" as const },
    { name: "Video", quantity: 1, price: 100, currency: "USD" as const },
    { name: "Skipped", quantity: 0, price: 999, currency: "PHP" as const },
  ];
  const [php, usd] = quoteTotals(lines, [{ label: "Usage", percent: 50 }, { label: "Rush", percent: 0 }]);
  assert.deepEqual([php.subtotal, php.total, php.extras.length], [0.3, 0.45, 1]);
  assert.equal(usd.total, 150);
});

test("brand report: totals, days to pay, late payments", () => {
  const paid = deal({ paid_at: "2026-12-11", net_received: 100, invoice_date: "2026-12-01", payment_due_date: "2026-12-05" });
  const late = deal({ brand_name: "brand ", gross_fee: 50, payment_due_date: "2026-12-20" });
  assert.deepEqual(brandReport([paid, late], TODAY), [
    { brand: "Brand", currency: "PHP", deals: 2, late: 2, paid: 100, daysToPay: 10 },
  ]);
  assert.equal(paidInYear([paid, late], "2026", TODAY).length, 1);
  assert.equal(paidInYear([paid], "2027", TODAY).length, 0);
});

test("CSV quotes text and disarms spreadsheet formulas", () => {
  assert.equal(toCsv([['=HYPERLINK("x")', "a,b", -5, null]]), `"'=HYPERLINK(""x"")","a,b","-5",""`);
});
