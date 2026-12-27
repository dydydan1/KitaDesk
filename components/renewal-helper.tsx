"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { formatMoney, renewalMessage, type Deal, type ISODate } from "@/lib/domain";

export function RenewalHelper({ deal, sender, today }: { deal: Deal; sender: string; today: ISODate }) {
  const [percent, setPercent] = useState("");
  const share = Math.min(Math.max(Number(percent) || 0, 0), 500);
  const suggested = share && deal.gross_fee ? Math.round(deal.gross_fee * share) / 100 : null;
  const fee = suggested ?? deal.rights_terms!.renewal_fee;
  const message = renewalMessage(deal, fee, sender, today);

  return (
    <div className="space-y-3">
      {deal.gross_fee ? (
        <label className="block max-w-xs font-medium">
          <span className="mb-1.5 block">Renewal as % of the {formatMoney(deal.gross_fee, deal.currency)} fee</span>
          <input type="number" min="0" max="500" inputMode="numeric" className="input" value={percent} onChange={(e) => setPercent(e.target.value)} />
        </label>
      ) : null}
      <p role="status" className="font-medium">
        {fee ? `Renewal fee: ${formatMoney(fee, deal.currency)}` : "Enter a percentage to suggest a fee."}
      </p>
      <p className="rounded-control bg-paper p-3 whitespace-pre-line wrap-anywhere">{message}</p>
      <CopyButton text={message} label="message" />
    </div>
  );
}
