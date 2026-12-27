import { timingSafeEqual } from "node:crypto";
import { reminderLines, todayIn, type Deal } from "@/lib/domain";
import { adminClient } from "@/lib/payments";
import { remindersEnabled } from "@/lib/reminders";

export const maxDuration = 60;

// Public on purpose: the scheduler has no session. CRON_SECRET is what proves who is calling.
function authorized(header: string | null) {
  const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  const given = Buffer.from(header ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!remindersEnabled()) return new Response("Reminders aren't set up", { status: 503 });
  if (!authorized(request.headers.get("authorization"))) return new Response("Unauthorized", { status: 401 });

  const db = adminClient();
  // shortcut: one creator at a time, and Supabase returns at most 1,000; batch before a few hundred opt in.
  const { data: profiles, error } = await db
    .from("profiles").select("user_id, timezone, last_reminded_on").eq("email_reminders", true);
  if (error) throw error;

  let sent = 0;
  let failed = 0;
  for (const profile of profiles) {
    try {
      const today = todayIn(profile.timezone);
      if (profile.last_reminded_on === today) continue;
      const deals = await db.from("deals").select("*, deliverables(*), rights_terms(*)").eq("user_id", profile.user_id);
      if (deals.error) throw deals.error;
      const lines = reminderLines(deals.data as Deal[], today);
      if (!lines.length) continue;
      const user = await db.auth.admin.getUserById(profile.user_id);
      if (user.error) throw user.error;

      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.REMINDER_FROM,
          to: user.data.user.email,
          subject: `KitaDesk: ${lines.length} ${lines.length === 1 ? "thing needs" : "things need"} your attention`,
          text: `${lines.map((line) => `- ${line}`).join("\n")}\n\nOpen your dashboard: ${process.env.SITE_URL}/dashboard\nTurn these emails off: ${process.env.SITE_URL}/settings`,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`Email provider answered ${response.status}: ${await response.text()}`);
      // Recorded after sending, so a failed email is tried again on the next run.
      await db.from("profiles").update({ last_reminded_on: today }).eq("user_id", profile.user_id);
      sent++;
    } catch (problem) {
      console.error(problem);
      failed++;
    }
  }
  return Response.json({ sent, failed });
}
