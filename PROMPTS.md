# Prompts

## Personalized Audit Summary

```text
Write one concise 100-word paragraph for a startup AI spend audit. Be specific, financially sober, and do not invent facts. Audit JSON: {{audit_json}}
```

## Why This Prompt

The LLM is only used for wording, not audit math. The prompt gives the model the already-computed recommendations and tells it not to invent facts. If Anthropic fails or is not configured, the app uses `buildFallbackSummary` from `lib/auditEngine.ts`.

## Tried and Rejected

- Asking the model to decide savings: rejected because the result was harder to test and could drift between runs.
- Longer consultant-style memos: rejected because the results page needs something scannable and shareable.
