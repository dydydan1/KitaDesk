import type { Metadata } from "next";
import { ContactUs, LegalPage } from "@/components/legal-page";
import { APP_NAME } from "@/lib/domain";

export const metadata: Metadata = { title: "Privacy" };

// Describes what the code does today. Update it whenever the app starts storing or sharing something new.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="December 28, 2026">
      <h2>What we store</h2>
      <ul>
        <li>Your email and a protected (hashed) version of your password.</li>
        <li>Your profile: display name, handle, platforms, currency and timezone.</li>
        <li>The deals you enter: brand contacts, fees, payments, deliverables, usage rights and notes.</li>
        <li>Your rate card: photo, bio, accounts, services and contact details.</li>
        <li>Records of plan payments: the plan, amount, date and PayMongo&apos;s reference number.</li>
        <li>Whether you turned on email reminders. If you did, our email provider receives your address and the reminder.</li>
        <li>Short-lived, scrambled counts of sign-in and similar attempts, to stop password guessing.</li>
      </ul>
      <h2>How it&apos;s used</h2>
      <p>
        Only to run {APP_NAME} for you. We don&apos;t sell your data, show ads or use tracking cookies. The only
        cookies we set keep you logged in.
      </p>
      <h2>Who can see it</h2>
      <p>
        Your deals, payments, brand contacts and rate card are visible only to your account. A rate card you print or
        download goes wherever you send it. Your rate card photo has its own web address, which works for anyone who has
        it until you remove the photo or delete your account.
      </p>
      <p>
        The companies that host our app, database and email process this data for us. PayMongo processes plan
        payments. People who maintain {APP_NAME} may
        access it when needed to fix a problem or keep the service secure.
      </p>
      <h2>Information about brand contacts</h2>
      <p>You may save other people&apos;s names and emails. Add only what you need to manage the deal.</p>
      <h2>Changing or deleting your data</h2>
      <p>
        You can edit your data at any time. Deleting your account in Settings removes your profile, deals, rate card and
        photo from the live app right away. Copies in backups are removed as those backups expire.
      </p>
      <h2>Questions and requests</h2>
      <ContactUs />
    </LegalPage>
  );
}
