import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PublicAudit from "@/components/PublicAudit";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return {
    title: "Shared AI Spend Audit",
    description: `Shared SpendWise AI audit ${id}`,
    openGraph: {
      title: "Shared AI Spend Audit",
      description: "See the AI tool savings found by SpendWise.",
      type: "article"
    },
    twitter: {
      card: "summary_large_image",
      title: "Shared AI Spend Audit",
      description: "See the AI tool savings found by SpendWise."
    }
  };
}

export default function SharedAuditPage() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="brand" href="/">
          <span className="brandMark" />
          SpendWise AI Audit
        </Link>
      </header>
      <section className="section">
        <Suspense fallback={<div className="panel empty">Loading audit...</div>}>
          <PublicAudit />
        </Suspense>
      </section>
    </main>
  );
}
