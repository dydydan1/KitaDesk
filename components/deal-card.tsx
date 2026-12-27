import Link from "next/link";
import { formatDate, formatMoney, incompleteCount, nearestDeadline, type Deal } from "@/lib/domain";
import { StatusMenu } from "./status-menu";

export function DealCard({ deal, today }: { deal: Deal; today: string }) {
  const deadline = nearestDeadline(deal, today);
  const overdue = !!deadline && deadline.date < today;
  const open = incompleteCount(deal);
  return (
    <li className={`panel flex flex-col gap-3 p-4 ${overdue ? "border-l-4 border-l-sili" : ""}`}>
      <div>
        <h3 className="leading-snug">
          <Link href={`/deals/${deal.id}`} className="hover:underline">{deal.brand_name}</Link>
        </h3>
        <p className="text-muted">{deal.campaign_title}</p>
      </div>
      <p className="font-display text-2xl leading-none font-semibold">
        {deal.gross_fee === null ? <span className="text-base text-muted">No fee yet</span> : formatMoney(deal.gross_fee, deal.currency)}
      </p>
      <div className="text-sm">
        {deadline ? (
          <p className={overdue ? "font-semibold text-sili" : ""}>
            {overdue && "Overdue: "}
            {deadline.label}, {formatDate(deadline.date, { month: "short", day: "numeric" })}
          </p>
        ) : (
          <p className="text-muted">No upcoming deadline</p>
        )}
        {deal.deliverables.length > 0 && (
          <p className="text-muted">{open ? `${open} of ${deal.deliverables.length} deliverables to finish` : "All deliverables done"}</p>
        )}
      </div>
      <StatusMenu deal={deal} today={today} />
    </li>
  );
}
