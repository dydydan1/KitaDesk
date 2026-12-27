"use client";

import { startTransition, useId, useRef, useState, useTransition } from "react";
import { changeStatus } from "@/lib/actions/deals";
import type { ActionResult } from "@/lib/actions/result";
import {
  ARCHIVE_REASONS, DEAL_STATUSES, expectedNet, incompleteCount, TRANSITIONS, type Deal, type DealStatus,
} from "@/lib/domain";
import { Field, Form, Select, Submit } from "./form";
import { PaymentFields } from "./payment-fields";

/** Moves a deal to an allowed next status, asking first for anything that status needs. */
export function StatusMenu({
  deal, today, suggestion,
}: { deal: Deal; today: string; suggestion?: { status: DealStatus; reason: string } | null }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<DealStatus>();
  const [result, setResult] = useState<ActionResult>();
  const [pending, start] = useTransition();

  const open = incompleteCount(deal);
  const needsPayment = deal.paid_at === null || deal.net_received === null;
  const asks = (status: DealStatus) =>
    status === "archived" ||
    (status === "posted" && open > 0) ||
    (status === "confirmed" && deal.gross_fee === null) ||
    (status === "paid" && needsPayment);

  async function submit(data: FormData) {
    const next = await changeStatus(deal.id, data);
    if (next?.ok) dialog.current?.close();
    // Inside the dialog the form shows its own errors.
    startTransition(() => setResult(next?.ok ? next : undefined));
    return next;
  }

  function choose(status: DealStatus) {
    setResult(undefined);
    if (asks(status)) {
      setTarget(status);
      dialog.current?.showModal();
      return;
    }
    const data = new FormData();
    data.set("status", status);
    start(async () => {
      try {
        setResult(await changeStatus(deal.id, data));
      } catch {
        setResult({ message: "Couldn't reach the server. Try again." });
      }
    });
  }

  const next = TRANSITIONS[deal.status];

  return (
    <div>
      <label htmlFor={id} className="sr-only">Status of {deal.campaign_title}</label>
      <select
        id={id}
        value={deal.status}
        disabled={pending || !next.length}
        onChange={(e) => choose(e.target.value as DealStatus)}
        className="input font-medium disabled:opacity-70"
      >
        <option value={deal.status}>{DEAL_STATUSES[deal.status]}</option>
        {next.map((status) => (
          <option key={status} value={status}>
            {status === "archived" ? "Archive…" : `Move to ${DEAL_STATUSES[status]}`}
          </option>
        ))}
      </select>
      <p role="status" className={`text-sm ${result?.ok ? "text-leaf" : "text-sili"} ${result?.message ? "mt-1.5" : ""}`}>
        {pending ? "Saving…" : result?.message}
      </p>
      {suggestion && (
        <p className="mt-2 text-sm text-muted">
          {suggestion.reason}{" "}
          <button type="button" onClick={() => choose(suggestion.status)} className="link min-h-6">
            Move to {DEAL_STATUSES[suggestion.status]}
          </button>
        </p>
      )}

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-panel bg-white p-5 text-ink sm:p-6"
        onClose={() => setTarget(undefined)}
      >
        {target && (
          <Form action={submit}>
            <input type="hidden" name="status" value={target} />
            <h2 id={`${id}-title`}>
              {target === "archived" ? "Archive this deal" : `Move to ${DEAL_STATUSES[target]}`}
            </h2>
            {target === "archived" && (
              <>
                <p className="text-muted">Archived deals leave the board and can&apos;t be reopened.</p>
                <Select label="Why are you archiving it?" name="archive_reason" options={ARCHIVE_REASONS} placeholder="Choose a reason" />
              </>
            )}
            {target === "posted" && (
              <p>
                {open === 1 ? "1 deliverable isn't" : `${open} deliverables aren't`} marked as posted yet. Move the
                deal only if everything has been posted or delivered.
              </p>
            )}
            {target === "confirmed" && (
              <Field
                label={`Agreed fee (${deal.currency})`} name="gross_fee" inputMode="decimal"
                hint="Before withholding tax. Enter 0 for a gifted deal."
              />
            )}
            {target === "paid" && <PaymentFields deal={deal} net={expectedNet(deal)} paidAt={today} />}
            <div className="flex flex-wrap items-start gap-3">
              <Submit>{target === "archived" ? "Archive deal" : `Move to ${DEAL_STATUSES[target]}`}</Submit>
              <button type="button" onClick={() => dialog.current?.close()} className="btn btn-quiet">Cancel</button>
            </div>
          </Form>
        )}
      </dialog>
    </div>
  );
}
