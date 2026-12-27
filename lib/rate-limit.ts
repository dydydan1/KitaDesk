import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { adminClient } from "./payments";

export const TOO_MANY = { message: "Too many attempts. Wait a few minutes, then try again." };

/** The visitor's address. Trustworthy behind a host that sets x-forwarded-for itself, such as Vercel. */
export const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

/** Counts one attempt per rule ([who, max, minutes]); false once any of them is used up. */
export async function allowed(action: string, ...rules: [who: string, max: number, minutes: number][]) {
  if (!process.env.SUPABASE_SECRET_KEY) {
    // Local development works without it. A live site must not run unprotected.
    if (process.env.NODE_ENV !== "production") return true;
    console.error("SUPABASE_SECRET_KEY is not set, so rate limiting can't run");
    return false;
  }
  const client = adminClient();
  for (const [who, max, minutes] of rules) {
    const { data, error } = await client.rpc("hit_rate_limit", {
      bucket: createHash("sha256").update(`${action}:${who}`).digest("hex"),
      max_hits: max,
      window_seconds: minutes * 60,
    });
    if (error) console.error(error);
    if (data !== true) return false;
  }
  return true;
}
