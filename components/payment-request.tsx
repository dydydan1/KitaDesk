"use client";

import { useState, type ReactNode } from "react";
import { PrintButton } from "@/components/print-button";

/** Payment instructions are typed here and printed only. They're never sent to the server. */
export function PaymentRequest({ children }: { children: ReactNode }) {
  const [how, setHow] = useState("");
  return (
    <>
      <div className="mb-4 space-y-3 print:hidden">
        <label className="block font-medium">
          <span className="mb-1.5 block">How they can pay you (optional, not saved)</span>
          <textarea className="input" rows={3} maxLength={500} value={how} onChange={(e) => setHow(e.target.value)} placeholder="GCash or bank name, account name and number" />
        </label>
        <PrintButton />
      </div>
      <article aria-label="Payment request preview" className="panel space-y-5 p-6 wrap-anywhere print:border-0 print:p-0">
        {children}
        {how && (
          <section>
            <h3 className="text-lg">How to pay</h3>
            <p className="whitespace-pre-line">{how}</p>
          </section>
        )}
        <p className="text-sm text-muted">This is a payment request. It is not an official receipt or invoice.</p>
      </article>
    </>
  );
}
