"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { auditSpend, createBlankLine, plansForTool, tools } from "@/lib/auditEngine";
import { encodeAudit } from "@/lib/share";
import type { AuditInput, AuditResult, PlanKey, SpendLine, ToolKey, UseCase } from "@/lib/types";

const STORAGE_KEY = "spendwise.audit.input";

const initialInput: AuditInput = {
  teamSize: 5,
  useCase: "coding",
  lines: [
    { id: "line_1", tool: "cursor", plan: "business", monthlySpend: 200, seats: 5 },
    { id: "line_2", tool: "chatgpt", plan: "team", monthlySpend: 150, seats: 5 }
  ]
};

function dollars(value: number) {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export default function AuditApp() {
  const [input, setInput] = useState<AuditInput>(initialInput);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [leadState, setLeadState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) setInput(JSON.parse(saved) as AuditInput);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
  }, [input]);

  const shareUrl = useMemo(() => {
    if (!result) return "";
    const encoded = encodeAudit(result);
    return `${window.location.origin}/audit/${result.id}?r=${encoded}`;
  }, [result]);

  async function runAudit() {
    const next = auditSpend(input);
    setResult(next);
    setSummaryLoading(true);
    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next)
      });
      const payload = (await response.json()) as { summary?: string };
      if (payload.summary) setResult({ ...next, summary: payload.summary });
    } catch {
      setResult(next);
    } finally {
      setSummaryLoading(false);
    }
  }

  function updateLine(id: string, patch: Partial<SpendLine>) {
    setInput((current) => ({
      ...current,
      lines: current.lines.map((line) => {
        if (line.id !== id) return line;
        const next = { ...line, ...patch };
        if (patch.tool) {
          next.plan = plansForTool(patch.tool)[0]?.key ?? "pro";
        }
        return next;
      })
    }));
  }

  function addLine() {
    setInput((current) => ({
      ...current,
      lines: [...current.lines, createBlankLine(`line_${crypto.randomUUID()}`)]
    }));
  }

  function removeLine(id: string) {
    setInput((current) => ({
      ...current,
      lines: current.lines.filter((line) => line.id !== id)
    }));
  }

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!result) return;
    const form = new FormData(event.currentTarget);
    setLeadState("saving");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audit: result,
          email: form.get("email"),
          companyName: form.get("companyName"),
          role: form.get("role"),
          teamSize: form.get("teamSize"),
          website: form.get("website")
        })
      });
      setLeadState(response.ok ? "saved" : "error");
    } catch {
      setLeadState("error");
    }
  }

  return (
    <>
      <section className="hero">
        <div>
          <h1>Stop overpaying for AI tools.</h1>
          <p>
            SpendWise audits your Cursor, Copilot, Claude, ChatGPT, Gemini, and API bills, then shows the downgrade,
            switch, or credit move that actually saves money.
          </p>
          <div className="actions" style={{ marginTop: 24 }}>
            <a className="primary" href="#audit">Run free audit</a>
            <a className="secondary" href="#results">See report format</a>
          </div>
        </div>
        <div className="heroArt" aria-label="AI spend report preview">
          <div className="heroPanel">
            <strong>$6,240</strong>
            <span>annual savings found in a 5-seat startup stack</span>
          </div>
        </div>
      </section>

      <section className="section" id="audit">
        <div className="sectionHeader">
          <h2>Audit your stack</h2>
          <p>No login. Your email is only asked for after the report has value.</p>
        </div>

        <div className="auditGrid">
          <aside className="panel stack">
            <div className="field">
              <label htmlFor="teamSize">Team size</label>
              <input
                id="teamSize"
                min={1}
                type="number"
                value={input.teamSize}
                onChange={(event) => setInput({ ...input, teamSize: Number(event.target.value) })}
              />
            </div>
            <div className="field">
              <label htmlFor="useCase">Primary use case</label>
              <select
                id="useCase"
                value={input.useCase}
                onChange={(event) => setInput({ ...input, useCase: event.target.value as UseCase })}
              >
                <option value="coding">Coding</option>
                <option value="writing">Writing</option>
                <option value="data">Data</option>
                <option value="research">Research</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="companyName">Company name, optional</label>
              <input
                id="companyName"
                value={input.companyName ?? ""}
                onChange={(event) => setInput({ ...input, companyName: event.target.value })}
                placeholder="Acme AI"
              />
            </div>
            <button className="primary" onClick={runAudit}>Generate audit</button>
          </aside>

          <div className="panel">
            <div className="toolRows">
              {input.lines.map((line) => (
                <div className="toolRow" key={line.id}>
                  <div className="field">
                    <label>Tool</label>
                    <select value={line.tool} onChange={(event) => updateLine(line.id, { tool: event.target.value as ToolKey })}>
                      {tools.map((tool) => (
                        <option key={tool.key} value={tool.key}>{tool.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Plan</label>
                    <select value={line.plan} onChange={(event) => updateLine(line.id, { plan: event.target.value as PlanKey })}>
                      {plansForTool(line.tool).map((plan) => (
                        <option key={plan.key} value={plan.key}>{plan.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Spend/mo</label>
                    <input
                      min={0}
                      type="number"
                      value={line.monthlySpend}
                      onChange={(event) => updateLine(line.id, { monthlySpend: Number(event.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Seats</label>
                    <input
                      min={1}
                      type="number"
                      value={line.seats}
                      onChange={(event) => updateLine(line.id, { seats: Number(event.target.value) })}
                    />
                  </div>
                  <button className="iconButton" aria-label="Remove tool" title="Remove tool" onClick={() => removeLine(line.id)}>
                    x
                  </button>
                </div>
              ))}
            </div>
            <div className="actions" style={{ marginTop: 14 }}>
              <button className="secondary" onClick={addLine}>Add tool</button>
              <button className="primary" onClick={runAudit}>Run audit</button>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="results">
        <div className="sectionHeader">
          <h2>Your report</h2>
          <p>Every recommendation includes current spend, proposed action, savings, and finance-readable reasoning.</p>
        </div>

        {!result ? (
          <div className="panel empty">Run an audit to generate a personalized report.</div>
        ) : (
          <div className="panel">
            <div className="resultsHero">
              <div>
                <span>Potential savings</span>
                <strong>{dollars(result.totalMonthlySavings)}/mo</strong>
                <span>{dollars(result.totalAnnualSavings)} per year from {dollars(result.totalMonthlySpend)}/mo current spend</span>
              </div>
              <div className="badge">{result.highSavings ? "Credex consultation recommended" : "Spend looks controlled"}</div>
            </div>

            <p className="summary">{summaryLoading ? "Generating personalized summary..." : result.summary}</p>

            <div className="breakdown">
              {result.recommendations.map((item) => (
                <article className="resultRow" key={item.lineId}>
                  <div>
                    <h3>{item.toolName}</h3>
                    <p>{dollars(item.currentSpend)} on {item.currentPlan}</p>
                  </div>
                  <div>
                    <h3>{item.recommendation}</h3>
                    <p>{item.reason}</p>
                  </div>
                  <div className="money">{dollars(item.monthlySavings)}/mo</div>
                </article>
              ))}
            </div>

            <div className="leadBox">
              <h3>{result.highSavings ? "Capture more of this with Credex" : "Get notified when new optimizations apply"}</h3>
              <form className="leadForm" onSubmit={submitLead}>
                <input name="email" required placeholder="work@email.com" type="email" />
                <input name="companyName" placeholder="Company" />
                <input name="role" placeholder="Role" />
                <input name="teamSize" placeholder="Team size" type="number" defaultValue={input.teamSize} />
                <input className="honeypot" name="website" tabIndex={-1} autoComplete="off" />
                <button className="primary" type="submit">{leadState === "saving" ? "Saving..." : "Send report"}</button>
              </form>
              {leadState === "saved" && <p>Saved. Check your email for the audit confirmation.</p>}
              {leadState === "error" && <p>Could not save right now. Your on-screen report is still available.</p>}
            </div>

            <div className="actions" style={{ marginTop: 16 }}>
              <button className="secondary" onClick={() => navigator.clipboard.writeText(shareUrl)}>Copy public share URL</button>
              <a className="secondary" href={shareUrl}>Open public version</a>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
