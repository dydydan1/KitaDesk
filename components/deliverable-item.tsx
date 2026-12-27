"use client";

import { useState, useTransition } from "react";
import { deleteDeliverable, saveDeliverable, setDeliverableStatus } from "@/lib/actions/deals";
import type { ActionResult } from "@/lib/actions/result";
import {
  CONTENT_TYPES, DELIVERABLE_STATUSES, formatDate, isIncomplete, PLATFORMS, relativeDay, type Deliverable,
} from "@/lib/domain";
import { ConfirmButton, Field, Form, Select, Submit, TextArea } from "./form";
import { DeliverableBadge, ExternalLink } from "./ui";

export function DeliverableForm({ dealId, item }: { dealId: string; item?: Deliverable }) {
  return (
    <Form action={saveDeliverable.bind(null, dealId, item?.id ?? null)} resetOnSuccess={!item}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Content type" name="content_type" options={CONTENT_TYPES} defaultValue={item?.content_type ?? "tiktok_video"} />
        <Select label="Platform" name="platform" options={PLATFORMS} placeholder="Not set" defaultValue={item?.platform} />
        <TextArea className="sm:col-span-2" rows={2} label="What's required" name="description" defaultValue={item?.description} />
        <Field label="Due date" name="due_date" type="date" defaultValue={item?.due_date} />
        <Field label="Post date" name="post_date" type="date" defaultValue={item?.post_date} />
        <Field label="Draft link" name="draft_url" inputMode="url" autoCapitalize="none" defaultValue={item?.draft_url} />
        <Field label="Live link" name="live_url" inputMode="url" autoCapitalize="none" defaultValue={item?.live_url} />
        <Select label="Status" name="status" options={DELIVERABLE_STATUSES} defaultValue={item?.status ?? "not_started"} />
        <Field label="Revisions so far" name="revision_count" inputMode="numeric" defaultValue={item?.revision_count ?? 0} />
        <TextArea className="sm:col-span-2" rows={2} label="Notes" name="notes" defaultValue={item?.notes} />
      </div>
      <Submit>{item ? "Save deliverable" : "Add deliverable"}</Submit>
    </Form>
  );
}

export function DeliverableItem({ dealId, item, today }: { dealId: string; item: Deliverable; today: string }) {
  const [result, setResult] = useState<ActionResult>();
  const [pending, start] = useTransition();
  const overdue = isIncomplete(item) && !!item.due_date && item.due_date < today;
  const name = CONTENT_TYPES[item.content_type];

  function setStatus(status: string) {
    const data = new FormData();
    data.set("status", status);
    start(async () => {
      try {
        setResult(await setDeliverableStatus(item.id, data));
      } catch {
        setResult({ message: "Couldn't reach the server. Try again." });
      }
    });
  }

  return (
    <li className="space-y-3 py-5 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 grow basis-60">
          <h3 className="flex flex-wrap items-center gap-2">{name} <DeliverableBadge status={item.status} /></h3>
          {item.description && <p className="mt-1 max-w-prose">{item.description}</p>}
          <p className={`mt-1 text-sm ${overdue ? "font-semibold text-sili" : "text-muted"}`}>
            {item.due_date
              ? `${overdue ? "Overdue: due" : "Due"} ${formatDate(item.due_date)} (${relativeDay(item.due_date, today)})`
              : "No due date"}
          </p>
          <p className="text-sm text-muted">
            {[
              item.platform && PLATFORMS[item.platform],
              item.post_date && `posts ${formatDate(item.post_date)}`,
              item.revision_count > 0 && `${item.revision_count} ${item.revision_count === 1 ? "revision" : "revisions"}`,
            ].filter(Boolean).join(", ")}
          </p>
          {(item.draft_url || item.live_url) && (
            <p className="mt-1 flex gap-4 text-sm">
              {item.draft_url && <ExternalLink href={item.draft_url}>Draft</ExternalLink>}
              {item.live_url && <ExternalLink href={item.live_url}>Live post</ExternalLink>}
            </p>
          )}
          {item.notes && <p className="mt-1 max-w-prose text-sm whitespace-pre-line text-muted">{item.notes}</p>}
        </div>
        <div className="w-full sm:w-52">
          <select
            aria-label={`Status of ${name}`}
            value={item.status}
            disabled={pending}
            onChange={(e) => setStatus(e.target.value)}
            className="input disabled:opacity-70"
          >
            {Object.entries(DELIVERABLE_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <p role="status" className="text-sm text-sili">{!pending && !result?.ok && result?.message}</p>
        </div>
      </div>
      <details>
        <summary className="flex min-h-6 w-fit items-center font-medium text-ube">Edit {name}</summary>
        {/* The key refills the form when the status changes from the menu above. */}
        <div key={item.status} className="mt-4 space-y-4 rounded-control bg-paper p-4">
          <DeliverableForm dealId={dealId} item={item} />
          <ConfirmButton action={() => deleteDeliverable(item.id)} confirm={`Delete this ${name}? This can't be undone.`}>
            Delete
          </ConfirmButton>
        </div>
      </details>
    </li>
  );
}
