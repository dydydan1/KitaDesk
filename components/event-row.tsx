import Link from "next/link";
import type { CalendarEvent, EventKind } from "@/lib/domain";
import { Badge, type Tone } from "./ui";

export const EVENT_KINDS: Record<EventKind, { label: string; tone: Tone }> = {
  deliverable: { label: "Content due", tone: "ube" },
  post: { label: "Post date", tone: "neutral" },
  payment: { label: "Payment due", tone: "good" },
  rights: { label: "Rights end", tone: "warn" },
};

/** One dated item, used by the dashboard lists and the agenda. */
export function EventRow({ event, note, urgent }: { event: CalendarEvent; note?: string; urgent?: boolean }) {
  const { label, tone } = EVENT_KINDS[event.kind];
  return (
    <li>
      <Link href={`/deals/${event.deal.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control px-2 py-3 hover:bg-paper">
        <span className="min-w-0 grow basis-52">
          <span className="block font-semibold">{event.deal.brand_name}</span>
          <span className="block text-muted">{event.label}{event.done && " (done)"}</span>
        </span>
        <span className="flex items-center gap-3">
          {note && <span className={`text-sm ${urgent ? "font-semibold text-sili" : "text-muted"}`}>{note}</span>}
          <Badge tone={tone}>{label}</Badge>
        </span>
      </Link>
    </li>
  );
}
