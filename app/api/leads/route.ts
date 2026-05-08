import { NextResponse } from "next/server";
import type { AuditResult } from "@/lib/types";

type LeadPayload = {
  audit: AuditResult;
  email: string;
  companyName?: string;
  role?: string;
  teamSize?: string;
  website?: string;
};

const memoryRateLimit = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const payload = (await request.json()) as LeadPayload;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";

  if (payload.website) {
    return NextResponse.json({ ok: true });
  }

  if (!payload.email || !payload.email.includes("@")) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  if (!allowRequest(ip)) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  await Promise.all([storeLead(payload), sendConfirmation(payload)]);
  return NextResponse.json({ ok: true });
}

function allowRequest(ip: string): boolean {
  const now = Date.now();
  const current = memoryRateLimit.get(ip);
  if (!current || current.resetAt < now) {
    memoryRateLimit.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }

  current.count += 1;
  return current.count <= 5;
}

async function storeLead(payload: LeadPayload) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;

  await fetch(`${url}/rest/v1/audit_leads`, {
    method: "POST",
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      prefer: "return=minimal"
    },
    body: JSON.stringify({
      email: payload.email,
      company_name: payload.companyName,
      role: payload.role,
      team_size: Number(payload.teamSize || payload.audit.input.teamSize),
      audit_id: payload.audit.id,
      total_monthly_savings: payload.audit.totalMonthlySavings,
      high_savings: payload.audit.highSavings,
      audit_json: payload.audit
    })
  });
}

async function sendConfirmation(payload: LeadPayload) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return;

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: payload.email,
      subject: "Your SpendWise AI audit",
      html: `<p>Your audit found <strong>$${Math.round(payload.audit.totalMonthlySavings).toLocaleString()}/mo</strong> in potential savings.</p><p>${payload.audit.highSavings ? "Credex can help you capture more of this through discounted AI infrastructure credits." : "Your stack is already fairly disciplined. We will notify you when new optimizations apply."}</p>`
    })
  });
}
