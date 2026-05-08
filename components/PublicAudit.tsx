"use client";

import { useSearchParams } from "next/navigation";
import { decodeAudit } from "@/lib/share";

function dollars(value: number) {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export default function PublicAudit() {
  const params = useSearchParams();
  const result = decodeAudit(params.get("r") ?? "");

  if (!result) {
    return <div className="panel empty">This shared audit link is invalid or expired.</div>;
  }

  return (
    <div className="panel">
      <div className="resultsHero">
        <div>
          <span>Shared AI spend audit</span>
          <strong>{dollars(result.totalMonthlySavings)}/mo</strong>
          <span>{dollars(result.totalAnnualSavings)} annual savings opportunity</span>
        </div>
        <div className="badge">{result.highSavings ? "High savings opportunity" : "Optimized stack"}</div>
      </div>
      <p className="summary">{result.summary}</p>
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
    </div>
  );
}
