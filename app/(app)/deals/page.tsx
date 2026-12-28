import type { Metadata } from "next";
import Link from "next/link";
import { DealCard } from "@/components/deal-card";
import { Field, Select } from "@/components/form";
import { NoDeals } from "@/components/no-deals";
import { Empty, PageHeader } from "@/components/ui";
import { getDeals, getProfile } from "@/lib/data";
import { DEAL_STATUSES, filterDeals, PAYMENT_STATES, PLATFORMS, type DealFilters, type DealStatus } from "@/lib/domain";

export const metadata: Metadata = { title: "Deals" };

export default async function DealsPage({ searchParams }: PageProps<"/deals">) {
  const [{ today }, deals, params] = await Promise.all([getProfile(), getDeals(), searchParams]);
  const one = (key: string) => (typeof params[key] === "string" ? params[key] : undefined) || undefined;
  const filters: DealFilters = {
    q: one("q"), status: one("status"), brand: one("brand"), platform: one("platform"), payment: one("payment"),
  };
  const filtered = Object.values(filters).some(Boolean);
  const narrowed = [filters.status, filters.brand, filters.platform, filters.payment].filter(Boolean).length;
  const shown = filterDeals(deals, filters, today);
  // While searching, empty columns would push the matches off the screen.
  const columns = (Object.keys(DEAL_STATUSES) as DealStatus[]).filter((s) =>
    filtered ? shown.some((d) => d.status === s) : s !== "archived",
  );
  const brands = Object.fromEntries([...new Set(deals.map((d) => d.brand_name))].sort().map((b) => [b, b]));

  if (!deals.length)
    return (
      <>
        <PageHeader title="Deals" />
        <NoDeals />
      </>
    );

  return (
    <>
      <PageHeader title="Deals" />
      {/* A plain GET form: filters live in the address, so they survive a refresh. The key refills it on navigation. */}
      <form key={JSON.stringify(filters)} role="search" className="mb-6 space-y-4">
        <div className="flex items-end gap-2">
          <Field className="max-w-md grow" label="Search brand or campaign" name="q" type="search" defaultValue={filters.q} />
          <button className="btn btn-solid">Search</button>
        </div>
        <details open={narrowed > 0}>
          <summary className="min-h-6 w-fit font-medium text-ube">Filters{narrowed > 0 && ` (${narrowed} on)`}</summary>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Select label="Status" name="status" options={DEAL_STATUSES} placeholder="All active" defaultValue={filters.status} />
            <Select label="Brand" name="brand" options={brands} placeholder="All brands" defaultValue={filters.brand} />
            <Select label="Platform" name="platform" options={PLATFORMS} placeholder="All platforms" defaultValue={filters.platform} />
            <Select label="Payment" name="payment" options={PAYMENT_STATES} placeholder="Any payment state" defaultValue={filters.payment} />
          </div>
          <button className="btn btn-quiet mt-3">Apply filters</button>
        </details>
        {filtered && (
          <p className="text-muted">
            {shown.length} {shown.length === 1 ? "deal" : "deals"} found.{" "}
            <Link href="/deals" className="link">Clear search and filters</Link>
          </p>
        )}
      </form>

      {!shown.length ? (
        <Empty title={filtered ? "No deals match" : "No active deals"}>
          <p>
            {filtered ? "Try a different search or clear the filters." : "Everything is archived. "}
            {!filtered && <Link href="/deals?status=archived" className="link">See archived deals</Link>}
          </p>
        </Empty>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Deals by status"
          // Positioned, so visually hidden labels scroll with the board instead of widening the page.
          className="relative space-y-8 md:-mx-8 md:flex md:gap-4 md:space-y-0 md:overflow-x-auto md:px-8 md:pb-4"
        >
          {columns.map((status) => {
            const inColumn = shown.filter((d) => d.status === status);
            return (
              <section
                key={status}
                aria-label={DEAL_STATUSES[status]}
                className={`md:w-72 md:shrink-0 ${inColumn.length ? "" : "hidden md:block"}`}
              >
                <h2 className="mb-3 flex items-baseline justify-between border-b-2 border-ube pb-2 text-base">
                  {DEAL_STATUSES[status]} <span className="font-sans font-medium text-muted">{inColumn.length}</span>
                </h2>
                {inColumn.length ? (
                  <ul className="space-y-3">
                    {inColumn.map((deal) => <DealCard key={deal.id} deal={deal} today={today} />)}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">No deals here</p>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
