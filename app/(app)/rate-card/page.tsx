import type { Metadata } from "next";
import { headers } from "next/headers";
import { ConfirmButton, Field, Form, Select, Submit, TextArea } from "@/components/form";
import { Badge, ExternalLink, PageHeader } from "@/components/ui";
import { deleteService, removePhoto, saveRateCard, saveService, setPublished, uploadPhoto } from "@/lib/actions/rate-card";
import { getProfile, getServices } from "@/lib/data";
import { CONTENT_TYPES, formatMoney, PLATFORMS, type Currency, type Service } from "@/lib/domain";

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
        Show on the public page
      </label>
      <Submit>{service ? "Save service" : "Add service"}</Submit>
    </Form>
  );
}

export default async function RateCardPage() {
  const [{ profile }, services, head] = await Promise.all([getProfile(), getServices(), headers()]);
  const host = head.get("host") ?? "";
  const url = `${head.get("x-forwarded-proto") ?? "http"}://${host}/r/${profile.rate_card_slug}`;
  const live = profile.rate_card_is_published;
  const suggestedSlug = (profile.handle ?? profile.display_name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const account = (platform: string) => profile.social_accounts.find((a) => a.platform === platform);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Rate card"><Badge tone={live ? "good" : "neutral"}>{live ? "Published" : "Not published"}</Badge></PageHeader>

      <section className="panel mb-5 space-y-4 p-5 sm:p-6">
        {live ? (
          <p>Anyone with this link can see your rate card: <ExternalLink href={url}>{url}</ExternalLink></p>
        ) : (
          <p className="text-muted">
            Only you can see this. Publish it to get a link for brands. Your deals, payments and brand contacts are
            never on it.
          </p>
        )}
        <Form action={setPublished.bind(null, !live)}>
          <Submit className={live ? "btn-quiet" : "btn-main"}>{live ? "Unpublish" : "Publish"}</Submit>
        </Form>
      </section>

      <section className="panel mb-5 p-5 sm:p-6">
        <h2 className="mb-4">Photo</h2>
        <div className="flex flex-wrap items-start gap-5">
          {profile.photo_url && (
            // eslint-disable-next-line @next/next/no-img-element -- small, already-sized upload from Supabase Storage
            <img src={profile.photo_url} alt="Your current profile photo" className="size-24 rounded-full object-cover" />
          )}
          <Form action={uploadPhoto} className="space-y-3">
            <Field label="Choose a photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WebP, up to 2 MB" />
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
          <Field label="Link name" name="rate_card_slug" autoCapitalize="none" hint={`Your page will be at ${host}/r/link-name`} defaultValue={profile.rate_card_slug ?? suggestedSlug} />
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
          <Field label="Contact email" name="contact_email" type="email" hint="Shown publicly" defaultValue={profile.contact_email} />
          <Field label="Inquiry link" name="contact_url" inputMode="url" autoCapitalize="none" hint="A form or booking page, if you use one" defaultValue={profile.contact_url} />
          <TextArea
            label="Note about rates" name="rate_card_notes"
            defaultValue={profile.rate_card_slug ? profile.rate_card_notes : "Rates may vary based on usage rights, exclusivity, and scope."}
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
  );
}
