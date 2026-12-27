import type { Metadata } from "next";
import { DealForm } from "@/components/deal-form";
import { PageHeader } from "@/components/ui";
import { createDeal } from "@/lib/actions/deals";
import { getProfile } from "@/lib/data";

export const metadata: Metadata = { title: "Add deal" };

export default async function NewDealPage() {
  const { profile } = await getProfile();
  return (
    <>
      <PageHeader title="Add deal" />
      <DealForm action={createDeal} currency={profile.default_currency} />
    </>
  );
}
