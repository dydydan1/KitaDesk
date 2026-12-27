import Link from "next/link";
import { Nav, SettingsLink } from "@/components/nav";
import { AddDealLink } from "@/components/ui";
import { logOut } from "@/lib/actions/auth";
import { getProfile } from "@/lib/data";
import { APP_NAME } from "@/lib/domain";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { profile } = await getProfile();
  return (
    <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)] print:block">
      <a href="#main" className="btn btn-solid sr-only z-20 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-white px-4 py-2 md:h-dvh md:flex-col md:items-stretch md:gap-6 md:border-r md:border-b-0 md:p-5 print:hidden">
        <Link href="/dashboard" className="font-display mr-auto text-xl font-semibold text-ube md:mr-0 md:px-3">
          {APP_NAME}
        </Link>
        <AddDealLink />
        <SettingsLink />
        <Nav />
        <div className="mt-auto hidden px-3 md:block">
          <p className="truncate font-medium">{profile.display_name}</p>
          <form action={logOut}>
            <button className="min-h-11 text-muted hover:text-ink">Log out</button>
          </form>
        </div>
      </div>
      <main id="main" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-12 print:p-0">{children}</main>
    </div>
  );
}
