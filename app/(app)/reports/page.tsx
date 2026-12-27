import type { Metadata } from "next";
import Link from "next/link";
import { CsvButton } from "@/components/csv-button";
import { PrintButton } from "@/components/print-button";
import { Empty, PageHeader, PremiumOnly } from "@/components/ui";
import { getAccess, getDeals, getProfile } from "@/lib/data";
import { brandReport, formatMoney, paidInYear, toCsv, type Currency, type Deal } from "@/lib/domain";

export const metadata: Metadata = { title: "Reports" };

const Table = ({ label, head, rows }: { label: string; head: string[]; rows: (string | number)[][] }) => (
  <div role="region" aria-label={label} tabIndex={0} className="panel overflow-x-auto">
    <table className="w-full text-left">
      <thead>
        <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-line border-t border-line">
        {rows.map((row, i) => (
          <tr key={i}>{row.map((cell, at) => <td key={at} className="px-4 py-3">{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);

const sum = (deals: Deal[], amount: (d: Deal) => number) =>
  deals.reduce((cents, d) => cents + Math.round(amount(d) * 100), 0) / 100;

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const [{ today }, deals, access, query] = await Promise.all([getProfile(), getDeals(), getAccess(), searchParams]);
  if (!access.premium)
    return <PremiumOnly title="Reports">See which brands pay best and fastest, and export a year of income for your accountant.</PremiumOnly>;

  const years = [...new Set([today.slice(0, 4), ...deals.flatMap((d) => (d.paid_at ? [d.paid_at.slice(0, 4)] : []))])].sort().reverse();
  const year = years.find((y) => y === query.year) ?? years[0];
  const paid = paidInYear(deals, year, today);
  const gross = (d: Deal) => d.gross_fee ?? d.net_received! + d.withholding_tax;
  const form = (d: Deal) => (d.withholding_tax ? (d.form_2307_received ? "Received" : "Missing") : "");

  const groups = [...Map.groupBy(paid, (d) => `${d.brand_name.trim()}|${d.currency}`).values()].map((own) => {
    const money = (amount: (d: Deal) => number) => formatMoney(sum(own, amount), own[0].currency);
    const missing = own.filter((d) => form(d) === "Missing").length;
    return [
      own[0].brand_name, money(gross), money((d) => d.withholding_tax), money((d) => d.net_received!),
      missing ? `${missing} missing` : own.some((d) => d.withholding_tax) ? "All received" : "None withheld",
    ];
  });
  const totals = (["PHP", "USD"] as Currency[]).flatMap((currency) => {
    const own = paid.filter((d) => d.currency === currency);
    return own.length
      ? [`${formatMoney(sum(own, (d) => d.net_received!), currency)} received, ${formatMoney(sum(own, (d) => d.withholding_tax), currency)} withheld`]
      : [];
  });
  const csv = toCsv([
    ["Date paid", "Brand", "Campaign", "Currency", "Gross", "Withholding tax", "Net received", "Invoice number", "Form 2307"],
    ...paid.map((d) => [d.paid_at, d.brand_name, d.campaign_title, d.currency, gross(d), d.withholding_tax, d.net_received, d.invoice_number, form(d)]),
  ]);

  return (
    <>
      <div className="print:hidden">
        <Link href="/income" className="link inline-flex min-h-6 items-center">Back to income</Link>
        <div className="mt-3"><PageHeader title="Reports" /></div>
        <section className="mb-10">
          <h2 className="mb-3">Brand insights</h2>
          {deals.length ? (
            <Table
              label="Brand insights"
              head={["Brand", "Deals", "Paid to you", "Average days to pay", "Late payments"]}
              rows={brandReport(deals, today).map((r) => [
                r.brand, r.deals, formatMoney(r.paid, r.currency), r.daysToPay ?? "No data", r.late,
              ])}
            />
          ) : (
            <Empty title="Add deals to see your brands" />
          )}
          <p className="mt-2 text-sm text-muted">Days to pay count from the invoice date, so deals without one aren&apos;t included.</p>
        </section>
      </div>
      <section>
        <h2 className="mb-3">Income received in {year}</h2>
        <nav aria-label="Year" className="mb-3 flex flex-wrap gap-2 print:hidden">
          {years.map((y) => (
            <Link key={y} href={`/reports?year=${y}`} aria-current={y === year ? "page" : undefined} className={`btn ${y === year ? "btn-solid" : "btn-quiet"}`}>{y}</Link>
          ))}
        </nav>
        {paid.length ? (
          <>
            {totals.map((line) => <p key={line} className="font-medium">{line}</p>)}
            <div className="my-3 flex flex-wrap gap-3 print:hidden">
              <CsvButton csv={csv} filename={`kitadesk-income-${year}.csv`} />
              <PrintButton />
            </div>
            <Table label="Income by brand" head={["Brand", "Gross", "Withheld", "Received", "Form 2307"]} rows={groups} />
          </>
        ) : (
          <Empty title={`No payments recorded in ${year}`} />
        )}
        <p className="mt-2 text-sm text-muted">A personal record, not an accounting or tax document.</p>
      </section>
    </>
  );
}
