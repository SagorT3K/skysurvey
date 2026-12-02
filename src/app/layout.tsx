import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Transparent Paid Surveys & Instant Gift Card Rewards`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Take verified paid surveys with upfront coin rewards, transparent payout rates, and fast gift card redemptions starting at $5.",
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Transparent Paid Surveys & Gift Card Rewards`,
    description:
      "See exact coin rewards and survey duration before you start. Redeem coins for Amazon, Visa, Starbucks, Netflix, and Uber gift cards from $5.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Paid Surveys with Upfront Rewards`,
    description:
      "Earn coins on every completed survey and cash out from $5 in popular gift cards.",
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#f7f8fa] font-sans text-slate-900 selection:bg-brand-100 selection:text-brand-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
