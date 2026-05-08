import { NextResponse } from "next/server";
import { buildFallbackSummary } from "@/lib/auditEngine";
import type { AuditResult } from "@/lib/types";

export async function POST(request: Request) {
  const audit = (await request.json()) as AuditResult;
  const fallback = buildFallbackSummary(audit.totalMonthlySavings, audit.input.useCase, audit.recommendations);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ summary: fallback, provider: "fallback" });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
        max_tokens: 180,
        temperature: 0.3,
        messages: [
          {
            role: "user",
            content: `Write one concise 100-word paragraph for a startup AI spend audit. Be specific, financially sober, and do not invent facts. Audit JSON: ${JSON.stringify({
              useCase: audit.input.useCase,
              teamSize: audit.input.teamSize,
              totalMonthlySpend: audit.totalMonthlySpend,
              totalMonthlySavings: audit.totalMonthlySavings,
              recommendations: audit.recommendations.map((item) => ({
                tool: item.toolName,
                spend: item.currentSpend,
                action: item.recommendation,
                savings: item.monthlySavings,
                reason: item.reason
              }))
            })}`
          }
        ]
      })
    });

    if (!response.ok) {
      return NextResponse.json({ summary: fallback, provider: "fallback" });
    }

    const payload = (await response.json()) as { content?: Array<{ text?: string }> };
    const summary = payload.content?.map((item) => item.text).filter(Boolean).join(" ").trim();
    return NextResponse.json({ summary: summary || fallback, provider: summary ? "anthropic" : "fallback" });
  } catch {
    return NextResponse.json({ summary: fallback, provider: "fallback" });
  }
}
