import { PLATFORMS, type Profile } from "@/lib/domain";
import { Checkboxes, Field, Select } from "./form";

const TIMEZONES = Object.fromEntries(
  Intl.supportedValuesOf("timeZone").map((tz) => [tz, tz.replaceAll("_", " ")]),
);

export function ProfileFields({ profile }: { profile?: Profile }) {
  return (
    <>
      <Field label="Display name" name="display_name" autoComplete="name" defaultValue={profile?.display_name} />
      <Field label="Creator handle (optional)" name="handle" placeholder="@yourname" autoCapitalize="none" defaultValue={profile?.handle} />
      <Checkboxes label="Where do you post?" name="primary_platforms" options={PLATFORMS} defaultValue={profile?.primary_platforms} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Select
          label="Default currency" name="default_currency" options={{ PHP: "Philippine peso (₱)", USD: "US dollar ($)" }}
          defaultValue={profile?.default_currency ?? "PHP"}
        />
        <Select label="Timezone" name="timezone" options={TIMEZONES} defaultValue={profile?.timezone ?? "Asia/Manila"} />
      </div>
    </>
  );
}
