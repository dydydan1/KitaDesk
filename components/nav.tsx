"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  dashboard: "M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z",
  deals: "M4 5h4.5v14H4zM10 5h4.5v9H10zM16 5h4v6h-4z",
  calendar: "M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8",
  income: "M8 20V4.5h4.5a4.5 4.5 0 0 1 0 9H8M5 7.5h14M5 10.5h14",
  "rate-card": "M4 5h16v14H4zM7.5 15.5c.5-2 4.5-2 5 0M10 11.2a1.6 1.6 0 1 0 0-.1M15 10h2.5M15 13.5h2.5",
  settings: "M4 8h9M17.5 8H20M4 16h2.5M11 16h9M15.2 5.8v4.4M8.8 13.8v4.4",
};
const LINKS = [
  ["dashboard", "Dashboard"], ["deals", "Deals"], ["calendar", "Calendar"], ["income", "Income"],
  ["rate-card", "Rate card"], ["settings", "Settings"],
] as const;

const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0 fill-none stroke-current stroke-[1.8]" strokeLinejoin="round" strokeLinecap="round">
    <path d={ICONS[name]} />
  </svg>
);

/** Sidebar on desktop, bottom bar on phones, where Settings moves to the top bar. */
export function Nav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0"
    >
      <ul className="grid grid-cols-5 md:block md:space-y-1">
        {LINKS.map(([path, label]) => {
          const active = pathname === `/${path}` || pathname.startsWith(`/${path}/`);
          return (
            <li key={path} className={path === "settings" ? "hidden md:block" : ""}>
              <Link
                href={`/${path}`}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-control md:px-3 md:text-base ${
                  active ? "text-ube md:bg-ube-soft" : "text-muted hover:text-ink"
                } ${active ? "font-semibold" : ""}`}
              >
                <Icon name={path} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const SettingsLink = () => (
  <Link href="/settings" aria-label="Settings" className="grid size-11 place-items-center rounded-control text-muted md:hidden">
    <Icon name="settings" />
  </Link>
);
