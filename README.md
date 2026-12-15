# Warranty Claim Console

A complete GenLayer application for evidence-backed warranty claims and
proportional payouts in after-sales programs.

The console registers a public warranty terms page, the product, the holder,
the required evidence, coverage, and a claim deadline. Customers file public
claims. Anyone can run adjudication: GenLayer validators independently fetch
the terms and claim evidence, agree on a constrained evidence mask, and
deterministic contract code applies the deadline and prices the payout.

## Contract

- Contract source: [`contracts/warranty_claim_adjudicator.py`](./contracts/warranty_claim_adjudicator.py)
- Direct-mode tests: [`tests/direct`](./tests/direct)
- Examples: [`examples/warranty-terms.md`](./examples/warranty-terms.md) and
  [`examples/claim-evidence.md`](./examples/claim-evidence.md)

## Evidence policy

| Bit | Evidence criterion |
| --- | --- |
| 1 | Proof of purchase — receipt, order confirmation, or invoice |
| 2 | Proof of fault — diagnostic report, error log, photo, or repair note |
| 4 | Proof the issue is within the covered warranty scope |
| 8 | Proof of authorized use — proper installation, maintenance record |
| 16 | Serial number or model matches the registered warranty |

Decision order:

1. Terms or evidence unreadable, contradictory, or off-topic -> `REVIEW_REQUIRED`.
2. Claim filed after the warranty's claim deadline -> `DENIED`.
3. Every required bit is present -> `APPROVED`, payout 10000 bps.
4. No required bit is present -> `DENIED`, payout 0 bps.
5. Some required bits are missing -> `PARTIAL`, payout is the share of
   required criteria proven, rounded down.

The contract stores the present mask, missing mask, payout bps, consistency,
and full reasoning on-chain. `payout_amount(claim_id)` prices the payout, and
`is_claim_approved(claim_id)` is a live payout gate that returns false after the
parent warranty is withdrawn.

## Local development

```bash
python -m pytest tests/direct -q
genvm-lint contracts/warranty_claim_adjudicator.py
npm install
npm run check
npm run dev
```

## Portal submission

See [`SUBMISSION.md`](./SUBMISSION.md) for the Portal-ready description and
verification steps.
