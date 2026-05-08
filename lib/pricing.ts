import type { PlanKey, ToolKey, UseCase } from "./types";

export interface PlanPrice {
  key: PlanKey;
  name: string;
  monthlyPerSeat: number;
  annualOnly?: boolean;
  source: string;
}

export interface ToolPrice {
  key: ToolKey;
  name: string;
  useCases: UseCase[];
  creditEligible: boolean;
  source?: string;
  plans: PlanPrice[];
}

export const tools: ToolPrice[] = [
  {
    key: "cursor",
    name: "Cursor",
    useCases: ["coding", "mixed"],
    creditEligible: true,
    source: "",
    plans: [
      { key: "hobby", name: "Hobby", monthlyPerSeat: 0, source: "https://cursor.com/pricing" },
      { key: "pro", name: "Pro", monthlyPerSeat: 20, source: "https://cursor.com/pricing" },
      { key: "pro-plus", name: "Pro+", monthlyPerSeat: 60, source: "https://cursor.com/pricing" },
      { key: "business", name: "Teams", monthlyPerSeat: 40, source: "https://cursor.com/pricing" },
      { key: "enterprise", name: "Enterprise", monthlyPerSeat: 0, source: "https://cursor.com/pricing" }
    ]
  },
  {
    key: "github-copilot",
    name: "GitHub Copilot",
    useCases: ["coding", "mixed"],
    creditEligible: false,
    source: "",
    plans: [
      { key: "individual", name: "Individual", monthlyPerSeat: 10, source: "https://github.com/features/copilot/plans" },
      { key: "business", name: "Business", monthlyPerSeat: 19, source: "https://github.com/features/copilot/plans" },
      { key: "enterprise", name: "Enterprise", monthlyPerSeat: 39, source: "https://github.com/features/copilot/plans" }
    ]
  },
  {
    key: "claude",
    name: "Claude",
    useCases: ["writing", "research", "coding", "mixed"],
    creditEligible: true,
    source: "",
    plans: [
      { key: "free", name: "Free", monthlyPerSeat: 0, source: "https://www.claude.com/pricing" },
      { key: "pro", name: "Pro", monthlyPerSeat: 20, source: "https://www.claude.com/pricing" },
      { key: "max", name: "Max", monthlyPerSeat: 100, source: "https://www.claude.com/pricing" },
      { key: "team", name: "Team", monthlyPerSeat: 30, source: "https://www.claude.com/pricing" },
      { key: "enterprise", name: "Enterprise", monthlyPerSeat: 0, source: "https://www.claude.com/pricing" },
      { key: "api", name: "API direct", monthlyPerSeat: 0, source: "https://www.anthropic.com/pricing#api" }
    ]
  },
  {
    key: "chatgpt",
    name: "ChatGPT",
    useCases: ["writing", "data", "research", "coding", "mixed"],
    creditEligible: true,
    source: "",
    plans: [
      { key: "plus", name: "Plus", monthlyPerSeat: 20, source: "https://openai.com/chatgpt/pricing/" },
      { key: "team", name: "Business", monthlyPerSeat: 30, source: "https://openai.com/chatgpt/pricing/" },
      { key: "enterprise", name: "Enterprise", monthlyPerSeat: 0, source: "https://openai.com/chatgpt/pricing/" },
      { key: "api", name: "API direct", monthlyPerSeat: 0, source: "https://openai.com/api/pricing/" }
    ]
  },
  {
    key: "anthropic-api",
    name: "Anthropic API",
    useCases: ["coding", "writing", "research", "mixed"],
    creditEligible: true,
    source: "",
    plans: [{ key: "api", name: "API direct", monthlyPerSeat: 0, source: "https://www.anthropic.com/pricing#api" }]
  },
  {
    key: "openai-api",
    name: "OpenAI API",
    useCases: ["coding", "writing", "data", "research", "mixed"],
    creditEligible: true,
    source: "",
    plans: [{ key: "api", name: "API direct", monthlyPerSeat: 0, source: "https://openai.com/api/pricing/" }]
  },
  {
    key: "gemini",
    name: "Gemini",
    useCases: ["writing", "data", "research", "mixed"],
    creditEligible: true,
    source: "",
    plans: [
      { key: "pro", name: "Google AI Pro", monthlyPerSeat: 19.99, source: "https://gemini.google/subscriptions/" },
      { key: "ultra", name: "Google AI Ultra", monthlyPerSeat: 249.99, source: "https://gemini.google/subscriptions/" },
      { key: "api", name: "API", monthlyPerSeat: 0, source: "https://ai.google.dev/pricing" }
    ]
  },
  {
    key: "windsurf",
    name: "Windsurf",
    useCases: ["coding", "mixed"],
    creditEligible: true,
    source: "",
    plans: [
      { key: "free", name: "Free", monthlyPerSeat: 0, source: "https://windsurf.com/pricing" },
      { key: "pro", name: "Pro", monthlyPerSeat: 15, source: "https://windsurf.com/pricing" },
      { key: "team", name: "Team", monthlyPerSeat: 30, source: "https://windsurf.com/pricing" },
      { key: "enterprise", name: "Enterprise", monthlyPerSeat: 60, source: "https://windsurf.com/pricing" }
    ]
  }
];

export const toolMap = new Map(tools.map((tool) => [tool.key, tool]));

export function getPlan(tool: ToolKey, plan: PlanKey): PlanPrice | undefined {
  return toolMap.get(tool)?.plans.find((item) => item.key === plan);
}

export function fairSeatCost(tool: ToolKey, plan: PlanKey, seats: number): number {
  const planPrice = getPlan(tool, plan);
  if (!planPrice) return 0;
  return Math.max(0, seats) * planPrice.monthlyPerSeat;
}
