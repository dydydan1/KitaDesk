import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, ExpiryBadge, PaymentBadge } from "@/components/ui";
import { APP_NAME, formatMoney } from "@/lib/domain";
import { PAYMENT_METHODS, PLANS, TRIAL_DAYS } from "@/lib/plans";
import { remindersEnabled } from "@/lib/reminders";

const description =
  "Track every brand deal from the first DM to the day you're paid, including when paid usage rights end. Made for Filipino influencers and UGC creators.";

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME}: brand deal tracker for Filipino creators` },
  description,
  openGraph: { title: `${APP_NAME}: never miss a brand payment, deadline or rights renewal`, description, locale: "en_PH" },
};

const wrap = "mx-auto max-w-6xl px-5 sm:px-8";
const TRIAL = "Start free trial";

// Signed-in visitors never see this page: proxy.ts sends them to their dashboard.
export default function LandingPage() {
  return (
    <>
      <header className="bg-ube text-white">
        <div className={`${wrap} flex items-center gap-1 py-3 sm:gap-4`}>
          <p className="font-display mr-auto text-xl font-semibold">{APP_NAME}</p>
          <nav aria-label="Page sections" className="hidden gap-1 md:flex">
            {[["#how", "How it works"], ["#pricing", "Pricing"], ["#questions", "Questions"]].map(([href, label]) => (
              <a key={href} href={href} className="btn font-medium hover:bg-ube-dark">{label}</a>
            ))}
          </nav>
          <Link href="/login" className="btn hover:bg-ube-dark">Log in</Link>
          <Link href="/signup" className="btn bg-white text-ube hover:bg-ube-soft">Sign up</Link>
        </div>
      </header>

      <main>
        <section className="bg-ube pb-16 text-white sm:pb-24">
          <div className={`${wrap} grid items-center gap-12 pt-8 sm:pt-14 lg:grid-cols-[1.15fr_1fr]`}>
            <div>
              <h1 className="text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-7xl">
                Never miss a brand payment, deadline, or rights renewal.
              </h1>
              <p className="mt-6 max-w-[52ch] text-lg">
                {APP_NAME} keeps every brand deal in one place, from the first DM to the day you&apos;re paid. Made for
                Filipino influencers and UGC creators who run the business side themselves.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href="/signup" className="btn btn-main px-6 text-lg">{TRIAL}</Link>
                <p>{TRIAL_DAYS} days free. No card needed.</p>
              </div>
            </div>
            <DmToDeal />
          </div>
        </section>

        <section id="how" className={`${wrap} scroll-mt-6 py-16 sm:py-24`}>
          <h2 className="max-w-[20ch] text-3xl sm:text-4xl">One deal, from the first DM to the last ad</h2>
          <p className="mt-4 max-w-[60ch] text-lg text-muted">
            Your deals probably live in DMs, Notes, a Google Sheet and your memory. Here is the same deal in {APP_NAME}.
          </p>
          <ol className="mt-12 border-l-2 border-ube pl-6 sm:pl-10">
            <Step title="A brand messages you" example={<><Badge>Inquiry</Badge> <span>Tala Skincare, Sunscreen Reels</span></>}>
              Save the brand and campaign in a few seconds. The fee can wait until you&apos;ve agreed on one.
            </Step>
            <Step title="You make the content" example={<><Badge tone="warn">Revision requested</Badge> <span>Instagram Reel, 2 revisions, due Jan 9</span></>}>
              List each Reel, Story or video with its due date, draft link and revision count, so &ldquo;one last
              change&rdquo; has a number on it.
            </Step>
            <Step title="You wait to be paid" example={<><PaymentBadge state="overdue" /> <span>{formatMoney(27440, "PHP")}, due 5 days ago</span></>}>
              See who owes you, how much, and who is late. Record withholding tax and what actually arrived through
              GCash, Maya, bank transfer or PayPal.
            </Step>
            <Step title="The brand's rights run out" example={<><ExpiryBadge state="expiring_soon" /> <span>Paid usage on KitaDesk ends in 12 days</span></>}>
              Get an alert on your dashboard 30 days before paid usage or exclusivity ends, while there&apos;s still time
              to talk about renewal.
            </Step>
          </ol>
        </section>

        <section className="bg-mango">
          <div className={`${wrap} grid gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:items-center`}>
            <h2 className="text-4xl leading-[1.08] sm:text-6xl">The brand paid for 90 days of ads. Who&apos;s checking on day 91?</h2>
            <div className="max-w-[56ch] space-y-5 text-lg">
              <p>
                When a brand runs your video as an ad, that permission usually has an end date. So does a promise not to
                work with their competitors. Both are easy to forget once you&apos;ve been paid.
              </p>
              <p>
                {APP_NAME} keeps the end dates, the platforms covered and your renewal fee with the deal, and keeps
                watching them after the deal is finished. You decide what to say to the brand. We never contact them.
              </p>
            </div>
          </div>
        </section>

        <section className={`${wrap} grid gap-12 py-16 sm:py-24 lg:grid-cols-2 lg:items-center`}>
          <div>
            <h2 className="text-3xl sm:text-4xl">Send brands your rates as a PDF</h2>
            <p className="mt-4 max-w-[56ch] text-lg text-muted">
              Build a rate card with your bio, follower counts, services and starting prices, then print it or save it as a
              PDF to attach when you&apos;re pitching. Your deals, payments and brand contacts never appear on it.
            </p>
          </div>
          <RateCardExample />
        </section>

        <section className="border-y border-line bg-white">
          <div className={`${wrap} grid gap-x-16 gap-y-6 py-16 sm:py-20 lg:grid-cols-[1fr_1.4fr]`}>
            <h2 className="text-3xl sm:text-4xl">About {APP_NAME}</h2>
            <div className="max-w-[62ch] space-y-4 text-lg">
              <p>
                <em>Kita</em> is Filipino for what you earn. A desk is where you keep track of it. {APP_NAME} is the back
                office for creators who don&apos;t have a manager, an assistant or an accountant on call.
              </p>
              <p>
                It&apos;s a private tracker you fill in yourself. It isn&apos;t a brand marketplace, a post scheduler, or
                accounting and official invoicing software, and it doesn&apos;t connect to your social media, email or
                e-wallets.
              </p>
            </div>
          </div>
        </section>

        <section id="pricing" className={`${wrap} scroll-mt-6 py-16 sm:py-24`}>
          <h2 className="text-3xl sm:text-4xl">Pricing</h2>
          <p className="mt-4 max-w-[60ch] text-lg text-muted">
            Try everything free for {TRIAL_DAYS} days, then choose a monthly plan. Prices are in Philippine pesos.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {PLANS.map((plan) => {
              const top = plan.id === "premium";
              return (
                <section
                  key={plan.id}
                  aria-labelledby={plan.id}
                  className={`flex flex-col rounded-panel p-6 sm:p-8 ${top ? "bg-ube text-white" : "border border-line bg-white"}`}
                >
                  <h3 id={plan.id} className="text-2xl">{plan.name}</h3>
                  <p className={`mt-1 ${top ? "" : "text-muted"}`}>{plan.summary}</p>
                  <p className="mt-6">
                    <span className={`font-display text-5xl font-semibold ${top ? "text-mango" : ""}`}>{formatMoney(plan.price, "PHP")}</span> a month
                  </p>
                  <ul className="mt-6 mb-8 space-y-2.5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-3">
                        <svg viewBox="0 0 20 20" aria-hidden className="mt-0.5 size-5 shrink-0 fill-none stroke-current stroke-2">
                          <path d="m4 10.5 4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Link href="/signup" className={`btn mt-auto ${top ? "btn-main" : "btn-solid"}`}>
                    {TRIAL}<span className="sr-only">, {plan.name}</span>
                  </Link>
                </section>
              );
            })}
          </div>

          <div className="mt-12 grid gap-x-16 gap-y-4 lg:grid-cols-[1fr_1.4fr]">
            <h3 className="text-2xl">How payment will work</h3>
            <div className="max-w-[62ch] space-y-4">
              <p>
                <strong>Online payment isn&apos;t open yet.</strong> Until it is, every account has all features at no
                charge, even after the {TRIAL_DAYS} days.
              </p>
              <p>
                When it opens, you&apos;ll pay with GCash or a QR Ph code through PayMongo, a payment company, so {APP_NAME} won&apos;t see
                your bank or e-wallet login. Each payment covers 30 days and nothing renews by itself. We plan to accept:
              </p>
              <ul className="flex flex-wrap gap-2">
                {Object.values(PAYMENT_METHODS).map((method) => (
                  <li key={method} className="rounded-control border border-line bg-white px-3 py-2 font-medium">{method}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="questions" className="scroll-mt-6 border-t border-line bg-white">
          <div className={`${wrap} grid gap-x-16 gap-y-8 py-16 sm:py-24 lg:grid-cols-[1fr_1.4fr]`}>
            <h2 className="text-3xl sm:text-4xl">Questions</h2>
            <div className="divide-y divide-line border-y border-line">
              <Question ask="Do brands pay me through KitaDesk?">
                No. Brands keep paying you directly, however you agreed. You record the payment here so you know what
                arrived and what&apos;s still missing.
              </Question>
              <Question ask="Will I be charged when the trial ends?">
                No. You don&apos;t enter a card to sign up, so nothing can be charged automatically. A plan starts only
                when you choose one and pay.
              </Question>
              <Question ask="Does it send reminders?">
                Alerts appear on your dashboard when you open {APP_NAME}.{" "}
                {remindersEnabled()
                  ? "You can also turn on email reminders in Settings. Push notifications aren't available."
                  : "Email and push reminders aren't available yet."}
              </Question>
              <Question ask="Can I use it on my phone?">
                Yes. It runs in your phone&apos;s browser, so there&apos;s nothing to install.
              </Question>
              <Question ask="Can I track dollar deals?">
                Yes. Each deal can be in pesos or US dollars. Totals are shown separately and never converted.
              </Question>
              <Question ask="Is it BIR-compliant?">
                No. {APP_NAME} is a personal tracker. It doesn&apos;t issue official invoices or file taxes, so keep using
                your accountant or BIR-registered tools for those.
              </Question>
              <Question ask="Who can see my deals?">
                Only your account. Your rate card goes only to the people you send it to. You can delete
                your account and its data in Settings. Read more in <Link href="/privacy" className="link">Privacy</Link>.
              </Question>
            </div>
          </div>
        </section>

        <section className="bg-ube text-white">
          <div className={`${wrap} flex flex-col items-start gap-8 py-16 sm:py-20 lg:flex-row lg:items-center lg:justify-between`}>
            <h2 className="max-w-[18ch] text-4xl leading-[1.08] sm:text-5xl">Which brand still owes you money?</h2>
            <div className="space-y-3">
              <Link href="/signup" className="btn btn-main px-6 text-lg">{TRIAL}</Link>
              <p>Add your first deal in under a minute.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap items-center gap-x-6 gap-y-2 py-8`}>
        <p className="mr-auto text-muted">{APP_NAME}, the business workspace for Filipino creators</p>
        <Link href="/privacy" className="link inline-flex min-h-6 items-center">Privacy</Link>
        <Link href="/terms" className="link inline-flex min-h-6 items-center">Terms</Link>
      </footer>
    </>
  );
}

function Step({ title, example, children }: { title: string; example: ReactNode; children: ReactNode }) {
  return (
    <li className="relative grid gap-x-12 gap-y-4 pb-12 last:pb-0 lg:grid-cols-[1.2fr_1fr] lg:items-center">
      <span aria-hidden className="absolute top-2 -left-[calc(1.5rem+0.4375rem)] size-3 rounded-full bg-ube ring-4 ring-paper sm:-left-[calc(2.5rem+0.4375rem)]" />
      <div>
        <h3 className="text-xl sm:text-2xl">{title}</h3>
        <p className="mt-2 max-w-[56ch] text-lg text-muted">{children}</p>
      </div>
      <p className="panel flex flex-wrap items-center gap-x-3 gap-y-2 p-4 font-medium">{example}</p>
    </li>
  );
}

const Question = ({ ask, children }: { ask: string; children: ReactNode }) => (
  <details>
    <summary className="min-h-11 py-4 text-lg font-semibold">{ask}</summary>
    <p className="max-w-[62ch] pb-5 text-muted">{children}</p>
  </details>
);

/** A made-up conversation becoming a deal: the moment the product exists for. */
function DmToDeal() {
  return (
    <figure className="mx-auto w-full max-w-md">
      <div className="space-y-2">
        <p className="mr-10 w-fit rounded-2xl rounded-bl-sm bg-ube-soft px-4 py-2.5 text-ink">Hi! Are you open for a collab? 2 videos for our sunscreen launch</p>
        <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-mango px-4 py-2.5 text-ink">Yes po! {formatMoney(28000, "PHP")} for both</p>
        <p className="mr-10 w-fit rounded-2xl rounded-bl-sm bg-ube-soft px-4 py-2.5 text-ink">Deal! We&apos;d also like to run them as ads for 90 days</p>
      </div>
      <div className="mt-5 rounded-panel bg-white p-5 text-ink">
        <p className="font-display text-xl font-semibold">Tala Skincare</p>
        <p className="text-muted">Sunscreen launch Reels</p>
        <p className="font-display mt-3 text-4xl font-semibold">{formatMoney(28000, "PHP")}</p>
        <dl className="mt-4 divide-y divide-line border-t border-line">
          {[
            ["Next video due", "Jan 9"],
            ["Payment due", "Jan 30"],
            ["Ad rights end", "Apr 12"],
          ].map(([label, date]) => (
            <div key={label} className="flex justify-between py-2.5"><dt>{label}</dt><dd className="font-semibold">{date}</dd></div>
          ))}
        </dl>
      </div>
      <figcaption className="mt-3 text-sm">Example deal. The brand is made up.</figcaption>
    </figure>
  );
}

function RateCardExample() {
  return (
    <figure>
      <div className="overflow-hidden rounded-panel border border-line bg-white">
        <div className="bg-ube p-6 text-white">
          <p className="font-display text-2xl font-semibold">Mika Reyes</p>
          <p>Skincare and food creator in Cebu</p>
        </div>
        <ul className="divide-y divide-line px-6">
          {([["1 TikTok video", 8000], ["Instagram Reel and 2 Stories", 12000], ["3 UGC videos", 18000]] as const).map(([name, price]) => (
            <li key={name} className="flex flex-wrap justify-between gap-x-4 py-4">
              <span>{name}</span><span className="font-semibold">From {formatMoney(price, "PHP")}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-3 text-sm text-muted">Example rate card. The creator and prices are made up.</figcaption>
    </figure>
  );
}
