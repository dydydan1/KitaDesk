import { CARD_COLORS, CONTENT_TYPES, formatMoney, PLATFORMS, type RateCard } from "@/lib/domain";

/** The sheet a creator prints or saves as PDF. Everything on it is what a brand will see. */
export function RateCardSheet({ card }: { card: RateCard }) {
  return (
    <article
      aria-label="Rate card preview"
      className="overflow-hidden rounded-panel border border-line bg-white [print-color-adjust:exact] print:rounded-none print:border-0"
    >
      <header className={`flex items-center gap-5 p-6 text-white ${CARD_COLORS[card.rate_card_color][1]}`}>
        {card.photo_url && (
          // eslint-disable-next-line @next/next/no-img-element -- small, already-sized upload from Supabase Storage
          <img src={card.photo_url} alt="" className="size-24 shrink-0 rounded-full object-cover" />
        )}
        <div className="min-w-0">
          <h2 className="text-3xl leading-tight wrap-anywhere">{card.display_name}</h2>
          {card.headline && <p className="mt-1 wrap-anywhere">{card.headline}</p>}
        </div>
      </header>

      <div className="grid gap-8 p-6 sm:grid-cols-[1.6fr_1fr] print:grid-cols-[1.6fr_1fr]">
        <section className="min-w-0 wrap-anywhere">
          <h3 className="mb-2 text-lg">Services</h3>
          {card.services.length ? (
            <ul className="divide-y divide-line border-y border-line">
              {card.services.map((service, i) => (
                <li key={i} className="break-inside-avoid py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h4 className="font-semibold">{service.name}</h4>
                    <p className="font-display font-semibold">
                      {service.starting_price === null ? "On request" : `From ${formatMoney(service.starting_price, service.currency)}`}
                    </p>
                  </div>
                  <p className="text-muted">{CONTENT_TYPES[service.content_type]}</p>
                  {service.description && <p className="mt-1 whitespace-pre-line">{service.description}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Get in touch for current rates.</p>
          )}
          {card.rate_card_notes && <p className="mt-3 text-sm whitespace-pre-line text-muted">{card.rate_card_notes}</p>}
        </section>

        <div className="min-w-0 space-y-6 wrap-anywhere">
          {card.bio && (
            <section>
              <h3 className="mb-1 text-lg">About</h3>
              <p className="whitespace-pre-line">{card.bio}</p>
            </section>
          )}
          {card.social_accounts.length > 0 && (
            <section>
              <h3 className="mb-1 text-lg">Audience</h3>
              <ul className="space-y-2">
                {card.social_accounts.map((a) => (
                  <li key={a.platform}>
                    <span className="font-medium">{PLATFORMS[a.platform]}</span> <span className="text-muted">{a.handle}</span>
                    {a.followers !== null && (
                      <span className="block font-semibold">
                        {new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(a.followers)} followers
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {card.work_links.length > 0 && (
            <section>
              <h3 className="mb-1 text-lg">Past work</h3>
              <ul>
                {card.work_links.filter((link) => /^https?:\/\//i.test(link)).map((link) => (
                  <li key={link}><a href={link} target="_blank" rel="noopener noreferrer" className="link">{link}</a></li>
                ))}
              </ul>
            </section>
          )}
          {(card.contact_email || card.contact_url) && (
            <section>
              <h3 className="mb-1 text-lg">Work with me</h3>
              {card.contact_email && <p>{card.contact_email}</p>}
              {card.contact_url && <p>{card.contact_url}</p>}
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
