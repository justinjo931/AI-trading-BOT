import { fairSeatCost, getPlan, toolMap, tools } from "./pricing";
import type { AuditInput, AuditRecommendation, AuditResult, SpendLine, ToolKey, UseCase } from "./types";

const CREDIT_DISCOUNT = 0.3;
const HIGH_SAVINGS_THRESHOLD = 500;

function money(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

function sameVendorDowngrade(line: SpendLine, teamSize: number): { cost: number; label: string; reason: string } | null {
  const tool = toolMap.get(line.tool);
  if (!tool) return null;

  if (line.plan === "enterprise" && teamSize < 50) {
    const business = tool.plans.find((plan) => plan.key === "business" || plan.key === "team" || plan.key === "pro");
    if (business) {
      return {
        cost: fairSeatCost(line.tool, business.key, line.seats),
        label: `${tool.name} ${business.name}`,
        reason: `${tool.name} Enterprise rarely pays back below 50 seats unless you need custom procurement, SSO, or security terms.`
      };
    }
  }

  if ((line.plan === "team" || line.plan === "business") && line.seats <= 2) {
    const individual = tool.plans.find((plan) => plan.key === "pro" || plan.key === "plus" || plan.key === "individual");
    if (individual) {
      return {
        cost: fairSeatCost(line.tool, individual.key, line.seats),
        label: `${tool.name} ${individual.name}`,
        reason: `A ${line.seats}-seat team is usually better served by individual/pro seats until admin controls are worth the premium.`
      };
    }
  }

  if ((line.tool === "claude" || line.tool === "gemini") && line.plan === "max" && line.monthlySpend < 160 * Math.max(1, line.seats)) {
    const pro = tool.plans.find((plan) => plan.key === "pro");
    if (pro) {
      return {
        cost: fairSeatCost(line.tool, pro.key, line.seats),
        label: `${tool.name} ${pro.name}`,
        reason: "Max/Ultra only makes sense when heavy daily usage consistently breaks Pro-tier limits."
      };
    }
  }

  return null;
}

function cheaperAlternative(line: SpendLine, useCase: UseCase): { tool: ToolKey; cost: number; label: string; reason: string } | null {
  if (useCase === "coding" || useCase === "mixed") {
    if (line.tool === "cursor" && line.plan !== "hobby" && line.monthlySpend > line.seats * 20) {
      return {
        tool: "windsurf",
        cost: line.seats * 15,
        label: "Test Windsurf Pro for coding seats",
        reason: "For code completion and agentic IDE work, Windsurf Pro is a comparable lower-cost baseline for many small teams."
      };
    }

    if (line.tool === "github-copilot" && line.plan === "enterprise" && line.seats < 20) {
      return {
        tool: "github-copilot",
        cost: line.seats * 19,
        label: "GitHub Copilot Business",
        reason: "Enterprise is hard to justify for a small team unless audit logs and enterprise controls are explicitly required."
      };
    }
  }

  if ((useCase === "writing" || useCase === "research") && line.tool === "chatgpt" && line.plan === "team" && line.seats <= 2) {
    return {
      tool: "chatgpt",
      cost: line.seats * 20,
      label: "ChatGPT Plus seats",
      reason: "Small writing/research teams usually get the same practical value from Plus before shared workspace features matter."
    };
  }

  return null;
}

function creditRecommendation(line: SpendLine): { cost: number; label: string; reason: string } | null {
  const tool = toolMap.get(line.tool);
  if (!tool?.creditEligible || line.monthlySpend < 250) return null;

  return {
    cost: line.monthlySpend * (1 - CREDIT_DISCOUNT),
    label: "Buy equivalent usage through discounted credits",
    reason: "Spend above $250/month is large enough for discounted AI infrastructure credits to matter after procurement friction."
  };
}

function recommendedBaseline(line: SpendLine, teamSize: number): number {
  const officialCost = fairSeatCost(line.tool, line.plan, line.seats);
  if (officialCost === 0) return line.monthlySpend;
  const allowedVariance = Math.max(10, officialCost * 0.12);
  return line.monthlySpend > officialCost + allowedVariance ? officialCost : line.monthlySpend;
}

export function auditSpend(input: AuditInput, now = new Date()): AuditResult {
  const recommendations = input.lines
    .filter((line) => line.monthlySpend >= 0 && line.seats > 0)
    .map((line) => evaluateLine(line, input.teamSize, input.useCase));

  const totalMonthlySpend = recommendations.reduce((sum, row) => sum + row.currentSpend, 0);
  const totalMonthlySavings = recommendations.reduce((sum, row) => sum + row.monthlySavings, 0);
  const result: AuditResult = {
    id: createAuditId(input, now),
    createdAt: now.toISOString(),
    input,
    recommendations,
    totalMonthlySpend,
    totalMonthlySavings,
    totalAnnualSavings: totalMonthlySavings * 12,
    highSavings: totalMonthlySavings > HIGH_SAVINGS_THRESHOLD,
    summary: buildFallbackSummary(totalMonthlySavings, input.useCase, recommendations)
  };

  return result;
}

function evaluateLine(line: SpendLine, teamSize: number, useCase: UseCase): AuditRecommendation {
  const tool = toolMap.get(line.tool);
  const plan = getPlan(line.tool, line.plan);
  const toolName = tool?.name ?? line.tool;
  const currentPlan = plan?.name ?? line.plan;

  const candidates = [
    {
      action: "keep" as const,
      cost: recommendedBaseline(line, teamSize),
      label: `Keep ${toolName} ${currentPlan}`,
      reason:
        recommendedBaseline(line, teamSize) < line.monthlySpend
          ? `Your entered spend is above the published ${currentPlan} rate for ${line.seats} seats; reconcile billing before renewal.`
          : `${toolName} ${currentPlan} is a reasonable fit for your stated team size and use case.`
    },
    sameVendorDowngrade(line, teamSize) && {
      action: "downgrade" as const,
      ...sameVendorDowngrade(line, teamSize)!
    },
    cheaperAlternative(line, useCase) && {
      action: "switch" as const,
      ...cheaperAlternative(line, useCase)!
    },
    creditRecommendation(line) && {
      action: "credits" as const,
      ...creditRecommendation(line)!
    }
  ].filter(Boolean) as Array<{ action: AuditRecommendation["recommendedAction"]; cost: number; label: string; reason: string }>;

  const best = candidates.reduce((lowest, candidate) => (candidate.cost < lowest.cost ? candidate : lowest));
  const savings = Math.max(0, Math.round(line.monthlySpend - best.cost));

  return {
    lineId: line.id,
    tool: line.tool,
    toolName,
    currentPlan,
    currentSpend: line.monthlySpend,
    recommendedAction: savings > 0 ? best.action : "keep",
    recommendation: savings > 0 ? best.label : `Keep ${toolName} ${currentPlan}`,
    recommendedMonthlyCost: Math.max(0, Math.round(best.cost)),
    monthlySavings: savings,
    annualSavings: savings * 12,
    reason: best.reason
  };
}

export function buildFallbackSummary(
  totalMonthlySavings: number,
  useCase: UseCase,
  recommendations: AuditRecommendation[]
): string {
  if (totalMonthlySavings <= 0) {
    return `Your AI stack looks disciplined for a ${useCase} workflow. Keep watching seat count changes and renewal dates, because most waste starts when small teams quietly move into team or enterprise tiers before they need admin controls.`;
  }

  const top = [...recommendations].sort((a, b) => b.monthlySavings - a.monthlySavings)[0];
  return `This audit found ${money(totalMonthlySavings)} in monthly savings, led by ${top.toolName}. The strongest move is to ${top.recommendation.toLowerCase()}, because ${top.reason.toLowerCase()} Review this before the next renewal, then use credits for the high-volume API or enterprise spend that remains.`;
}

export function createBlankLine(id: string): SpendLine {
  return {
    id,
    tool: "cursor",
    plan: "pro",
    monthlySpend: 20,
    seats: 1
  };
}

export function plansForTool(tool: ToolKey) {
  return toolMap.get(tool)?.plans ?? [];
}

export { tools };

function createAuditId(input: AuditInput, now: Date): string {
  const seed = `${now.toISOString()}-${input.teamSize}-${input.useCase}-${input.lines
    .map((line) => `${line.tool}:${line.plan}:${line.monthlySpend}:${line.seats}`)
    .join("|")}`;
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `aud_${(hash >>> 0).toString(36)}_${now.getTime().toString(36)}`;
}
