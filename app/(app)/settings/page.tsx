import type { Metadata } from "next";
import { Form, Submit } from "@/components/form";
import { ProfileFields } from "@/components/profile-fields";
import { PageHeader } from "@/components/ui";
import { logOut, updateProfile } from "@/lib/actions/auth";
import { getProfile } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile } = await getProfile();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />
      <Form action={updateProfile} className="panel space-y-5 p-5 sm:p-6">
        <ProfileFields profile={profile} />
        <Submit>Save settings</Submit>
      </Form>
      <form action={logOut} className="mt-6">
        <button className="btn btn-quiet">Log out</button>
      </form>
    </div>
  );
}
