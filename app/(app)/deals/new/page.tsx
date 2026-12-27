import type { Metadata } from "next";
import Link from "next/link";
import { DealForm } from "@/components/deal-form";
import { PageHeader } from "@/components/ui";
import { createDeal } from "@/lib/actions/deals";
import { getAccess, getDeals, getProfile } from "@/lib/data";
import { activeDealCount } from "@/lib/domain";

export const metadata: Metadata = { title: "Add deal" };

export default async function NewDealPage() {
  const [{ profile }, access, deals] = await Promise.all([getProfile(), getAccess(), getDeals()]);
  const full = activeDealCount(deals) >= access.maxActive;
  return (
    <>
      <PageHeader title="Add deal" />
      {full ? (
        <div className="panel max-w-2xl space-y-4 p-5 sm:p-6">
          <h2>{access.maxActive ? `You have ${access.maxActive} active deals, your plan's limit` : "Your free trial has ended"}</h2>
          <p>
            Your deals are all still here and you can keep updating them.{" "}
            {access.maxActive ? "Finish or archive one, or move to Premium, to add more." : "Choose a plan to add new ones."}
          </p>
          <Link href="/billing" className="btn btn-main">See plans</Link>
        </div>
      ) : (
        <DealForm action={createDeal} currency={profile.default_currency} />
      )}
    </>
  );
}
