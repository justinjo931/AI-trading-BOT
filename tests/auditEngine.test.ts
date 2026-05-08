import assert from "node:assert/strict";
import test from "node:test";
import { auditSpend } from "../lib/auditEngine";
import type { AuditInput } from "../lib/types";

const baseInput: AuditInput = {
  teamSize: 2,
  useCase: "coding",
  lines: []
};

test("downgrades enterprise plans for very small teams", () => {
  const result = auditSpend({
    ...baseInput,
    lines: [{ id: "1", tool: "claude", plan: "enterprise", monthlySpend: 600, seats: 2 }]
  });

  assert.equal(result.recommendations[0].recommendedAction, "downgrade");
  assert.equal(result.totalMonthlySavings, 560);
  assert.equal(result.highSavings, true);
});

test("does not manufacture savings when spend is already fair", () => {
  const result = auditSpend({
    ...baseInput,
    lines: [{ id: "1", tool: "github-copilot", plan: "individual", monthlySpend: 20, seats: 2 }]
  });

  assert.equal(result.totalMonthlySavings, 0);
  assert.match(result.summary, /looks disciplined/);
});

test("reconciles entered spend above official per-seat pricing", () => {
  const result = auditSpend({
    ...baseInput,
    lines: [{ id: "1", tool: "chatgpt", plan: "plus", monthlySpend: 100, seats: 2 }]
  });

  assert.equal(result.recommendations[0].recommendedMonthlyCost, 40);
  assert.equal(result.recommendations[0].monthlySavings, 60);
});

test("recommends credits for high direct API spend", () => {
  const result = auditSpend({
    teamSize: 8,
    useCase: "mixed",
    lines: [{ id: "1", tool: "openai-api", plan: "api", monthlySpend: 1200, seats: 1 }]
  });

  assert.equal(result.recommendations[0].recommendedAction, "credits");
  assert.equal(result.recommendations[0].monthlySavings, 360);
});

test("suggests a lower-cost coding alternative where defensible", () => {
  const result = auditSpend({
    teamSize: 4,
    useCase: "coding",
    lines: [{ id: "1", tool: "cursor", plan: "business", monthlySpend: 160, seats: 4 }]
  });

  assert.equal(result.recommendations[0].recommendedAction, "switch");
  assert.equal(result.recommendations[0].recommendedMonthlyCost, 60);
});
