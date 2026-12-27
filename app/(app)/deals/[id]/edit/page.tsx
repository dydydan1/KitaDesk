import type { Metadata } from "next";
import { DealForm } from "@/components/deal-form";
import { PageHeader } from "@/components/ui";
import { updateDeal } from "@/lib/actions/deals";
import { getDeal } from "@/lib/data";

export const metadata: Metadata = { title: "Edit deal" };

export default async function EditDealPage({ params }: PageProps<"/deals/[id]/edit">) {
  const deal = await getDeal((await params).id);
  return (
    <>
      <PageHeader title="Edit deal" />
      <DealForm action={updateDeal.bind(null, deal.id)} currency={deal.currency} deal={deal} />
    </>
  );
}
