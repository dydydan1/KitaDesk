import { checkoutEnabled, validSignature } from "@/lib/paymongo";
import { recordPayment } from "@/lib/payments";

// Public on purpose: PayMongo has no session. The signature is what proves who is calling.
export async function POST(request: Request) {
  const secret = process.env.PAYMONGO_WEBHOOK_SECRET;
  if (!secret || !checkoutEnabled()) return new Response("Webhook not set up", { status: 503 });
  // Real events are a few kilobytes.
  if (Number(request.headers.get("content-length")) > 100_000) return new Response("Too large", { status: 413 });
  const body = await request.text();
  if (!validSignature(request.headers.get("paymongo-signature"), body, secret))
    return new Response("Bad signature", { status: 401 });

  const event = JSON.parse(body).data?.attributes;
  const payment = event?.data?.attributes;
  if (event?.type === "payment.paid" && event.livemode === false && payment?.status === "paid"
    && payment.currency === "PHP" && payment.payment_intent_id) {
    // A thrown error answers 500, so PayMongo sends the event again.
    await recordPayment(payment.payment_intent_id, payment.amount);
  }
  return new Response("OK");
}
