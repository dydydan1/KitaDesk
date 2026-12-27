import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton, Field, Form, Select, Submit, TextArea } from "@/components/form";
import { PrintButton } from "@/components/print-button";
import { RateCardSheet } from "@/components/rate-card";
import { Badge, PageHeader } from "@/components/ui";
import { deleteService, removePhoto, saveRateCard, saveRateStyle, saveService, uploadPhoto } from "@/lib/actions/rate-card";
import { getAccess, getProfile, getServices } from "@/lib/data";
import { CARD_COLORS, CONTENT_TYPES, formatMoney, PLATFORMS, type Currency, type Service } from "@/lib/domain";

export const metadata: Metadata = { title: "Rate card" };

function ServiceForm({ service, currency, nextOrder }: { service?: Service; currency: Currency; nextOrder: number }) {
  return (
    <Form action={saveService.bind(null, service?.id ?? null)} resetOnSuccess={!service}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Service name" name="name" placeholder="1 Reel with 2 revisions" defaultValue={service?.name} />
        <Select label="Content type" name="content_type" options={CONTENT_TYPES} defaultValue={service?.content_type ?? "tiktok_video"} />
        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          <Field label="Starting price" name="starting_price" inputMode="decimal" hint="Leave blank to show “On request”" defaultValue={service?.starting_price} />
          <Select label="Currency" name="currency" options={{ PHP: "PHP", USD: "USD" }} defaultValue={service?.currency ?? currency} />
        </div>
        <Field label="Position" name="sort_order" inputMode="numeric" hint="Lower numbers show first" defaultValue={service?.sort_order ?? nextOrder} />
        <TextArea className="sm:col-span-2" rows={2} label="What's included" name="description" defaultValue={service?.description} />
      </div>
      <label className="flex min-h-11 w-fit items-center gap-2">
        <input type="checkbox" name="is_visible" defaultChecked={service?.is_visible ?? true} className="size-5 accent-ube" />
        Show on the rate card
      </label>
      <Submit>{service ? "Save service" : "Add service"}</Submit>
    </Form>
  );
}

export default async function RateCardPage() {
  const [{ profile }, services, access] = await Promise.all([getProfile(), getServices(), getAccess()]);
  const account = (platform: string) => profile.social_accounts.find((a) => a.platform === platform);
  const card = {
    ...profile,
    services: services.filter((service) => service.is_visible),
    // Styles are kept when a plan lapses, just not shown.
    ...(!access.premium && { rate_card_color: "ube" as const, work_links: [] }),
  };

  return (
    <div className="max-w-3xl print:max-w-none">
      <div className="print:hidden">
        <PageHeader title="Rate card">
          <Link href="/quote" className="btn btn-quiet">Make a quote</Link>
          {access.premium ? <PrintButton /> : <Link href="/billing" className="btn btn-main">Get Premium to print</Link>}
        </PageHeader>
        <p className="mb-4 text-muted">
          This is what brands will see. In the print window, choose “Save as PDF” to download it. Your deals, payments
          and brand contacts are never on it.
        </p>
      </div>

      <div className={`mb-8 print:mb-0 ${access.premium ? "" : "print:hidden"}`}><RateCardSheet card={card} /></div>

      <div className="print:hidden">
      <h2 className="mb-4">Edit your rate card</h2>

      <section className="panel mb-5 p-5 sm:p-6">
        <h2 className="mb-4">Style and past work</h2>
        {access.premium ? (
          <Form action={saveRateStyle} className="space-y-4">
            <Select label="Header color" name="rate_card_color" defaultValue={profile.rate_card_color}
              options={Object.fromEntries(Object.entries(CARD_COLORS).map(([key, [name]]) => [key, name]))} />
            {[0, 1, 2].map((i) => (
              <Field key={i} label={`Link to past work ${i + 1}`} name={`work_link_${i}`} inputMode="url" defaultValue={profile.work_links[i]} />
            ))}
            <Submit>Save style</Submit>
          </Form>
        ) : (
          <p>Premium lets you pick a header color and link your best past work. <Link href="/billing" className="link">See plans</Link></p>
        )}
      </section>

      <section className="panel mb-5 p-5 sm:p-6">
        <h2 className="mb-4">Photo</h2>
        <div className="flex flex-wrap items-start gap-5">
          {profile.photo_url && (
            // eslint-disable-next-line @next/next/no-img-element -- small, already-sized upload from Supabase Storage
            <img src={profile.photo_url} alt="Your current profile photo" className="size-24 rounded-full object-cover" />
          )}
          <Form action={uploadPhoto} className="space-y-3" submitOnChange>
            <Field label="Choose a photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WebP, up to 2 MB. It uploads as soon as you choose it." />
            <Submit className="btn-quiet">Upload photo</Submit>
          </Form>
          {profile.photo_url && (
            <ConfirmButton action={removePhoto} confirm="Remove your photo?">Remove photo</ConfirmButton>
          )}
        </div>
      </section>

      <section className="panel mb-5 p-5 sm:p-6">
        <h2 className="mb-1">About you</h2>
        <p className="mb-5 text-muted">Your display name, {profile.display_name}, comes from Settings.</p>
        <Form action={saveRateCard}>
          <Field label="Headline" name="headline" placeholder="Skincare and lifestyle creator in Cebu" defaultValue={profile.headline} />
          <TextArea label="Short bio" name="bio" rows={4} defaultValue={profile.bio} />
          <fieldset>
            <legend className="mb-1 font-medium">Accounts</legend>
            <p className="mb-3 text-sm text-muted">Leave a handle blank to hide that platform.</p>
            <div className="space-y-4">
              {Object.entries(PLATFORMS).map(([platform, name]) => (
                <div key={platform} className="grid grid-cols-[1fr_8.5rem] gap-3">
                  <Field label={`${name} handle`} name={`${platform}_handle`} autoCapitalize="none" defaultValue={account(platform)?.handle} />
                  <Field label="Followers" name={`${platform}_followers`} inputMode="numeric" defaultValue={account(platform)?.followers} />
                </div>
              ))}
            </div>
          </fieldset>
          <Field label="Contact email" name="contact_email" type="email" hint="Printed on your rate card" defaultValue={profile.contact_email} />
          <Field label="Inquiry link" name="contact_url" inputMode="url" autoCapitalize="none" hint="A form or booking page, if you use one" defaultValue={profile.contact_url} />
          <TextArea
            label="Note about rates" name="rate_card_notes"
            defaultValue={profile.headline || profile.bio ? profile.rate_card_notes : "Rates may vary based on usage rights, exclusivity, and scope."}
          />
          <Submit>Save rate card</Submit>
        </Form>
      </section>

      <section className="panel p-5 sm:p-6">
        <h2 className="mb-4">Services</h2>
        {services.length ? (
          <ul className="divide-y divide-line">
            {services.map((service) => (
              <li key={service.id} className="py-4 first:pt-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3>{service.name} {!service.is_visible && <Badge>Hidden</Badge>}</h3>
                  <p className="font-semibold">{service.starting_price === null ? "On request" : `From ${formatMoney(service.starting_price, service.currency)}`}</p>
                </div>
                <p className="text-muted">{CONTENT_TYPES[service.content_type]}</p>
                <details className="mt-1">
                  <summary className="flex min-h-6 w-fit items-center font-medium text-ube">Edit {service.name}</summary>
                  <div className="mt-3 space-y-4 rounded-control bg-paper p-4">
                    <ServiceForm service={service} currency={service.currency} nextOrder={service.sort_order} />
                    <ConfirmButton action={deleteService.bind(null, service.id)} confirm={`Delete ${service.name}? This can't be undone.`}>Delete</ConfirmButton>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Add the packages brands ask about most, with a starting price.</p>
        )}
        <details className="mt-4 border-t border-line pt-3" open={!services.length}>
          <summary className="flex min-h-11 w-fit items-center font-semibold text-ube">Add a service</summary>
          <div className="mt-3">
            <ServiceForm key={services.length} currency={profile.default_currency} nextOrder={services.length + 1} />
          </div>
        </details>
      </section>
      </div>
    </div>
  );
}
