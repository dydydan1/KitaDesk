/** Email reminders stay hidden until everything they need is configured. */
export const remindersEnabled = () =>
  ["RESEND_API_KEY", "REMINDER_FROM", "CRON_SECRET", "SITE_URL", "SUPABASE_SECRET_KEY"].every((name) => process.env[name]);
