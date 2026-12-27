import { addDays, type Deal, type Deliverable, type ISODate, type Rights } from "./domain.ts";

/** Fictional deals, dated around today, that exercise every status, alert and payment state. */
export function sampleDeals(today: ISODate) {
  const day = (n: number) => addDays(today, n);
  const deals: Partial<Deal>[] = [];
  const deliverables: Partial<Deliverable>[] = [];
  const rights: (Partial<Rights> & { deal_id: string })[] = [];

  function add(
    deal: Partial<Deal> & Pick<Deal, "brand_name" | "campaign_title" | "status">,
    items: (Partial<Deliverable> & Pick<Deliverable, "content_type">)[] = [],
    terms?: Partial<Rights>,
  ) {
    const id = crypto.randomUUID();
    // Every row lists the same keys: a bulk insert sends null, not the default, for a missing one.
    deals.push({
      id, archive_reason: null, brand_contact_name: null, brand_contact_email: null, campaign_description: null,
      platforms: [], brief_url: null, notes: null, gross_fee: null, currency: "PHP", invoice_number: null,
      invoice_date: null, payment_due_date: null, payment_channel: null, withholding_tax: 0, net_received: null,
      paid_at: null, ...deal,
    });
    for (const item of items)
      deliverables.push({
        deal_id: id, description: null, platform: null, due_date: null, post_date: null, draft_url: null,
        live_url: null, status: "not_started", revision_count: 0, notes: null, ...item,
      });
    if (terms)
      rights.push({
        deal_id: id, rights_type: "none", paid_usage_platforms: [], rights_start_date: null, rights_end_date: null,
        exclusivity_category: null, exclusivity_end_date: null, renewal_fee: null, notes: null, ...terms,
      });
  }

  add({
    brand_name: "Sample: Tala Skincare", campaign_title: "Sunscreen launch Reels", status: "creating",
    brand_contact_name: "Bea Santos", brand_contact_email: "bea@example.com", platforms: ["instagram", "tiktok"],
    campaign_description: "Two short videos showing reapplication on a commute.",
    brief_url: "https://example.com/brief", gross_fee: 28000, payment_due_date: day(18), withholding_tax: 560,
  }, [
    { content_type: "instagram_reel", platform: "instagram", due_date: day(-1), status: "revision_requested",
      revision_count: 2, description: "30-second Reel, product shown in the first 3 seconds" },
    { content_type: "tiktok_video", platform: "tiktok", due_date: day(3), post_date: day(5), status: "in_progress",
      description: "Day-in-the-life with sunscreen stick" },
  ], {
    rights_type: "paid_usage", paid_usage_platforms: ["meta"], rights_start_date: day(5), rights_end_date: day(95),
    exclusivity_category: "skincare", exclusivity_end_date: day(65), renewal_fee: 9000,
  });
  add({
    brand_name: "Sample: Kapihan Co.", campaign_title: "Iced latte UGC pack", status: "awaiting_payment",
    platforms: ["tiktok"], gross_fee: 15000, invoice_number: "INV-012", invoice_date: day(-35),
    payment_due_date: day(-5), payment_channel: "gcash",
  }, [{ content_type: "ugc_video", platform: "tiktok", due_date: day(-38), status: "posted" }]);
  add({
    brand_name: "Sample: Lakbay Bags", campaign_title: "Weekend carry-on story set", status: "paid",
    platforms: ["instagram"], gross_fee: 22000, withholding_tax: 440, net_received: 21560, paid_at: today,
    invoice_number: "INV-011", invoice_date: day(-20), payment_due_date: day(-2), payment_channel: "bank_transfer",
  }, [{ content_type: "instagram_story", platform: "instagram", due_date: day(-25), status: "posted" }], {
    rights_type: "paid_usage", paid_usage_platforms: ["meta", "tiktok"], rights_start_date: day(-78),
    rights_end_date: day(12), renewal_fee: 6500,
  });
  add({
    brand_name: "Sample: Northwind Apps", campaign_title: "Budgeting app walkthrough", status: "posted",
    platforms: ["youtube"], gross_fee: 450, currency: "USD", payment_due_date: day(10), payment_channel: "paypal",
  }, [{ content_type: "youtube_video", platform: "youtube", due_date: day(-6), post_date: day(-4), status: "posted",
    live_url: "https://example.com/video" }]);
  add({
    brand_name: "Sample: Merienda Box", campaign_title: "Holiday snack unboxing", status: "confirmed",
    platforms: ["facebook", "tiktok"], gross_fee: 12000,
  }, [{ content_type: "livestream", platform: "facebook", due_date: day(9) }]);
  add({
    brand_name: "Sample: Alon Telecom", campaign_title: "Prepaid data promo", status: "negotiating",
    platforms: ["tiktok"], gross_fee: 35000, notes: "They want 3 months of category exclusivity.",
  });
  add({
    brand_name: "Sample: Bahay Living", campaign_title: "Small-space styling", status: "inquiry",
    platforms: ["instagram"],
  });
  return { deals, deliverables, rights };
}
