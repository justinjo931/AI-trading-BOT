import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "SpendWise AI Audit",
    template: "%s | SpendWise AI Audit"
  },
  description: "Find waste in your AI tool stack before your next renewal.",
  openGraph: {
    title: "SpendWise AI Audit",
    description: "Instant AI spend audit for startup teams.",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "SpendWise AI Audit",
    description: "Find AI tool overspend in minutes."
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
