import type { AuditResult } from "./types";

export function publicAudit(result: AuditResult): AuditResult {
  return {
    ...result,
    input: {
      ...result.input,
      companyName: undefined
    }
  };
}

export function encodeAudit(result: AuditResult): string {
  const json = JSON.stringify(publicAudit(result));
  if (typeof window === "undefined") return "";
  return window.btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeAudit(encoded: string): AuditResult | null {
  try {
    if (typeof window === "undefined") return null;
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(encoded.length / 4) * 4, "=");
    return JSON.parse(decodeURIComponent(escape(window.atob(padded)))) as AuditResult;
  } catch {
    return null;
  }
}
