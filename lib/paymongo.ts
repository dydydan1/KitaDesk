// Server only (it reads the secret key). No "server-only" import so the unit tests can load it.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentMethod } from "./plans";

// shortcut: test keys only. Before going live, accept sk_live_, show next_action.code.image_url for QR Ph
// (GCash already redirects), and check the `li` signature.
// A test payment costs nothing, so on a live site it must be switched on deliberately.
export const checkoutEnabled = () =>
  Boolean(process.env.PAYMONGO_SECRET_KEY?.startsWith("sk_test_") && process.env.SUPABASE_SECRET_KEY) &&
  (process.env.NODE_ENV !== "production" || process.env.ALLOW_TEST_CHECKOUT === "true");

async function api(path: string, attributes?: object) {
  const response = await fetch(`https://api.paymongo.com/v1/${path}`, {
    method: attributes ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${process.env.PAYMONGO_SECRET_KEY}:`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: attributes && JSON.stringify({ data: { attributes } }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`PayMongo ${path}: ${response.status} ${JSON.stringify(body.errors)}`);
  return body.data;
}

/** PayMongo's docs name test_url but not where it sits in the response, so look for it anywhere. */
export function findTestUrl(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    if (key === "test_url" && typeof child === "string" && child.startsWith("https://")) return child;
    const found = findTestUrl(child);
    if (found) return found;
  }
}

/** A payment of `amount` centavos and the page where it gets paid. GCash sends the buyer back to `returnUrl`. */
export async function createPayment(type: PaymentMethod, amount: number, description: string, returnUrl: string) {
  const intent = await api("payment_intents", { amount, currency: "PHP", payment_method_allowed: [type], description });
  const method = await api("payment_methods", { type });
  const attached = await api(`payment_intents/${intent.id}/attach`, { payment_method: method.id, return_url: returnUrl });
  const url: unknown = type === "gcash" ? attached.attributes.next_action?.redirect?.url : findTestUrl(attached);
  if (typeof url !== "string" || !url.startsWith("https://")) throw new Error(`PayMongo sent no ${type} payment page`);
  return { intentId: intent.id as string, url };
}

/** The amount paid in centavos, or null while the payment isn't complete. */
export async function paidAmount(intentId: string): Promise<number | null> {
  const { attributes } = await api(`payment_intents/${encodeURIComponent(intentId)}`);
  return attributes.status === "succeeded" ? attributes.amount : null;
}

/** Checks the Paymongo-Signature header of a test-mode webhook against the raw body. */
export function validSignature(header: string | null, body: string, secret: string) {
  const parts = Object.fromEntries((header ?? "").split(",").map((part) => part.split("=")));
  if (!parts.t || !parts.te) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${parts.t}.${body}`).digest("hex"));
  const given = Buffer.from(parts.te);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
