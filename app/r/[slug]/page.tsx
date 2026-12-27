import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CONTENT_TYPES, formatMoney, PLATFORMS, type PublicRateCard } from "@/lib/domain";

// Unpublishing has to take effect immediately.
export const dynamic = "force-dynamic";

/** Signed out on purpose: the database function is all an anonymous visitor can reach. */
const getRateCard = cache(async (slug: string) => {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { data, error } = await supabase.rpc("get_public_rate_card", { slug: slug.toLowerCase() });
  if (error) throw error;
  if (!data) notFound();
  return data as PublicRateCard;
});

export async function generateMetadata({ params }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const card = await getRateCard((await params).slug);
  return { title: { absolute: `${card.display_name}: rate card` }, description: card.headline ?? undefined };
}

export default async function PublicRateCardPage({ params }: PageProps<"/r/[slug]">) {
  const card = await getRateCard((await params).slug);
  return (
    <main>
      <header className="bg-ube text-white">
        <div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:py-14">
          {card.photo_url && (
            // eslint-disable-next-line @next/next/no-img-element -- small, already-sized upload from Supabase Storage
            <img src={card.photo_url} alt={card.display_name} className="size-28 shrink-0 rounded-full object-cover sm:size-36" />
          )}
          <div className="min-w-0">
            <h1 className="text-4xl leading-tight wrap-anywhere sm:text-5xl">{card.display_name}</h1>
            {card.headline && <p className="mt-2 text-lg">{card.headline}</p>}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-4xl gap-10 px-5 py-10 md:grid-cols-[1.6fr_1fr]">
        <section>
          <h2 className="mb-4 text-2xl">Services</h2>
          {card.services.length ? (
            <ul className="divide-y divide-line border-y border-line">
              {card.services.map((service, i) => (
                <li key={i} className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[1fr_auto]">
                  <div>
                    <h3 className="text-lg">{service.name}</h3>
                    <p className="text-muted">{CONTENT_TYPES[service.content_type]}</p>
                    {service.description && <p className="mt-2 whitespace-pre-line">{service.description}</p>}
                  </div>
                  <p className="font-display text-lg font-semibold">
                    {service.starting_price === null ? "On request" : `From ${formatMoney(service.starting_price, service.currency)}`}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Get in touch for current rates.</p>
          )}
          {card.rate_card_notes && <p className="mt-4 whitespace-pre-line text-muted">{card.rate_card_notes}</p>}
        </section>

        <div className="space-y-8 md:order-last">
          {card.bio && (
            <section>
              <h2 className="mb-2">About</h2>
              <p className="whitespace-pre-line">{card.bio}</p>
            </section>
          )}
          {card.social_accounts.length > 0 && (
            <section>
              <h2 className="mb-2">Audience</h2>
              <ul className="space-y-3">
                {card.social_accounts.map((a) => (
                  <li key={a.platform} className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0 wrap-anywhere">
                      <span className="block font-medium">{PLATFORMS[a.platform]}</span>
                      <span className="text-muted">{a.handle}</span>
                    </span>
                    {a.followers !== null && (
                      <span className="shrink-0 font-semibold">
                        {new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(a.followers)} followers
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(card.contact_email || card.contact_url) && (
            <section className="space-y-3">
              <h2>Work with me</h2>
              {card.contact_url && <a href={card.contact_url} rel="noopener noreferrer nofollow" className="btn btn-main w-full">Send an inquiry</a>}
              {card.contact_email && <a href={`mailto:${card.contact_email}`} className="btn btn-quiet w-full break-all">{card.contact_email}</a>}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
