import { addSampleDeals } from "@/lib/actions/deals";
import { Form, Submit } from "./form";
import { AddDealLink, Empty } from "./ui";

export function NoDeals() {
  return (
    <Empty title="Add your first brand deal">
      <p>Got a DM from a brand? Save the name, campaign and fee now, and fill in the rest later.</p>
      <div className="flex flex-wrap items-start gap-3">
        <AddDealLink />
        <Form action={addSampleDeals} className="">
          <Submit className="btn-quiet">Fill with sample deals</Submit>
        </Form>
      </div>
    </Empty>
  );
}
