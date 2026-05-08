# Tests

Run all tests:

```bash
npm test
```

## `tests/auditEngine.test.ts`

- Downgrades enterprise plans for very small teams.
- Does not manufacture savings when the submitted spend is already fair.
- Reconciles entered spend above official per-seat pricing.
- Recommends discounted credits for high direct API spend.
- Suggests a lower-cost coding alternative where the comparison is defensible.
