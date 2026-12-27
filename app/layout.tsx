import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { APP_NAME } from "@/lib/domain";
import "./globals.css";

// latin-ext carries the peso sign.
const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin", "latin-ext"] });
const text = Figtree({ variable: "--font-figtree", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: "The business workspace for Filipino creators. Track brand deals from inquiry to payment.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
