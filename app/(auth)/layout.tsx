import { APP_NAME } from "@/lib/domain";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <header className="flex flex-col justify-between gap-6 bg-ube px-6 py-8 text-white lg:p-14">
        <p className="font-display text-xl font-semibold">{APP_NAME}</p>
        <p className="font-display max-w-[16ch] text-3xl leading-tight font-semibold text-balance lg:text-6xl lg:leading-[1.05]">
          Never miss a brand payment, deadline, or content-rights renewal.
        </p>
        <p className="hidden max-w-prose lg:block">The business workspace for Filipino creators.</p>
      </header>
      <main className="mx-auto w-full max-w-md px-6 py-10 lg:self-center">{children}</main>
    </div>
  );
}
