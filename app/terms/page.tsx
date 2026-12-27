import type { Metadata } from "next";
import Link from "next/link";
import { ContactUs, LegalPage } from "@/components/legal-page";
import { APP_NAME, formatMoney } from "@/lib/domain";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="December 27, 2026">
      <h2>What {APP_NAME} is</h2>
      <p>
        A personal tracker for your brand deals. It isn&apos;t accounting, tax, legal or official invoicing software, and
        its totals are only as accurate as what you enter. Check important dates and amounts against your contracts.
      </p>
      <h2>Your account</h2>
      <p>Use your own email, keep your password private, and tell us if you think someone else has used your account.</p>
      <h2>Your content</h2>
      <p>
        What you enter stays yours. You let us store and display it only to run the service, including showing your rate
        card publicly while it&apos;s published.
      </p>
      <h2>Plans and payment</h2>
      <p>
        New accounts start with a {TRIAL_DAYS}-day free trial. After that, monthly plans are{" "}
        {PLANS.map((plan) => `${plan.name} at ${formatMoney(plan.price, "PHP")}`).join(" and ")}. Online payment isn&apos;t
        open yet. Choosing a plan before then costs nothing, and nobody is charged until they pay. Each payment will cover
        30 days, with no automatic renewal.
      </p>
      <h2>Fair use</h2>
      <p>
        Don&apos;t break the law, pretend to be someone else, try to reach other people&apos;s data or disrupt the
        service. We may suspend accounts that do.
      </p>
      <h2>Availability</h2>
      <p>{APP_NAME} is new and may change or be unavailable at times. Keep your own copy of anything you can&apos;t afford to lose.</p>
      <h2>Leaving</h2>
      <p>You can delete your account in Settings at any time. See <Link href="/privacy" className="link">Privacy</Link> for what is removed.</p>
      <h2>Contact</h2>
      <ContactUs />
    </LegalPage>
  );
}
