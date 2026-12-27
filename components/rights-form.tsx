"use client";

import { useState } from "react";
import { saveRights } from "@/lib/actions/deals";
import { RIGHTS_TYPES, USAGE_PLATFORMS, type Deal } from "@/lib/domain";
import { Checkboxes, Field, Form, Select, Submit, TextArea } from "./form";

export function RightsForm({ deal }: { deal: Deal }) {
  const rights = deal.rights_terms;
  const [type, setType] = useState<string>(rights?.rights_type ?? "none");
  return (
    <Form action={saveRights.bind(null, deal.id)}>
      <Select
        label="What can the brand do with your content?" name="rights_type" options={RIGHTS_TYPES}
        defaultValue={type} onChange={(e) => setType(e.target.value)}
      />
      <div hidden={type !== "paid_usage"}>
        <Checkboxes label="Where can they run it as ads?" name="paid_usage_platforms" options={USAGE_PLATFORMS} defaultValue={rights?.paid_usage_platforms} />
      </div>
      <div hidden={type === "none"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rights start" name="rights_start_date" type="date" defaultValue={rights?.rights_start_date} />
          <Field label="Rights end" name="rights_end_date" type="date" defaultValue={rights?.rights_end_date} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exclusivity category" name="exclusivity_category" placeholder="Skincare, telco, food delivery" defaultValue={rights?.exclusivity_category} />
        <Field label="Exclusivity ends" name="exclusivity_end_date" type="date" defaultValue={rights?.exclusivity_end_date} />
        <Field label={`Renewal fee (${deal.currency})`} name="renewal_fee" inputMode="decimal" hint="What you'd charge to extend" defaultValue={rights?.renewal_fee} />
      </div>
      <TextArea label="Notes" name="notes" defaultValue={rights?.notes} />
      <Submit>Save usage rights</Submit>
    </Form>
  );
}
