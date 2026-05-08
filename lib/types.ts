export type UseCase = "coding" | "writing" | "data" | "research" | "mixed";

export type ToolKey =
  | "cursor"
  | "github-copilot"
  | "claude"
  | "chatgpt"
  | "anthropic-api"
  | "openai-api"
  | "gemini"
  | "windsurf";

export type PlanKey =
  | "free"
  | "hobby"
  | "pro"
  | "plus"
  | "individual"
  | "business"
  | "team"
  | "enterprise"
  | "max"
  | "pro-plus"
  | "api"
  | "ultra";

export interface SpendLine {
  id: string;
  tool: ToolKey;
  plan: PlanKey;
  monthlySpend: number;
  seats: number;
}

export interface AuditInput {
  teamSize: number;
  useCase: UseCase;
  companyName?: string;
  lines: SpendLine[];
}

export type ActionType = "keep" | "downgrade" | "switch" | "credits" | "remove";

export interface AuditRecommendation {
  lineId: string;
  tool: ToolKey;
  toolName: string;
  currentPlan: string;
  currentSpend: number;
  recommendedAction: ActionType;
  recommendation: string;
  recommendedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  reason: string;
}

export interface AuditResult {
  id: string;
  createdAt: string;
  input: AuditInput;
  recommendations: AuditRecommendation[];
  totalMonthlySpend: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  highSavings: boolean;
  summary: string;
}
