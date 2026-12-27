// What the landing page and the billing page show. planAccess in domain.ts enforces the limits, only while
// checkout is on, because locking an account before its owner can pay would leave them stuck.

export const TRIAL_DAYS = 14;

/** Monthly prices in Philippine pesos. */
export const PLANS = [
  {
    id: "creator",
    name: "Creator",
    price: 199,
    summary: "For creators with a few brand deals going at once.",
    features: [
      "Up to 10 active deals at a time",
      "Deliverables, revisions and deadlines",
      "Payment and withholding tax tracking",
      "Payment follow-up messages and Form 2307 tracker",
      "Usage-rights and exclusivity alerts",
      "Calendar and monthly income",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    price: 499,
    summary: "For creators who pitch often and juggle many brands.",
    features: [
      "Everything in Creator",
      "Unlimited active deals",
      "Quote builder and payment request PDFs",
      "Usage-rights renewal helper",
      "Brand insights and yearly income report",
      "A printable rate card with your colors and past work",
    ],
  },
] as const;

/** Keys are PayMongo's names for them. */
export const PAYMENT_METHODS = { gcash: "GCash", qrph: "QR Ph" } as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;
