# Portal submission draft

## Category

Builder -> Projects

## Contribution date

2026-12-15

## Title

Warranty Claim Console

## One-line summary

A live GenLayer console for evidence-backed warranty claims and proportional payouts.

## Description

Warranty Claim Console is a complete GenLayer application for after-sales
warranty programs. Merchants register a public terms page, product, holder,
required evidence mask, coverage, and claim deadline. Customers file public
claims; the console handles wallet connection, StudioNet switching,
transaction finalization, execution-result checks, and fresh public reads.
Anyone can run adjudication. Validators independently fetch the terms and
claim evidence, extract a constrained evidence mask, and deterministic
contract code returns APPROVED, PARTIAL, DENIED, or REVIEW_REQUIRED. The
payout is proportional to required evidence proven, and payout_amount()
prices the payout from any claim. The claim date is bound to the trusted
transaction date, so post-deadline claims cannot be backdated.
is_claim_approved() is a live payout gate and returns false after the parent
warranty is withdrawn. The console exposes the mask, missing evidence,
consistency, reasoning, on-chain payout, and issuer withdrawal. The
repository is self-contained with contract source, 19 direct-mode tests,
frontend tests, examples, and GitHub Pages deployment.

## Steps

1. Open the live console and inspect the sample without connecting a wallet.
2. Connect any EIP-1193 wallet, register a unique warranty with evidence
   criteria, coverage, and claim deadline.
3. File a unique claim dated to the current trusted UTC date, then run
   adjudication and inspect the payout.

## Expected result

The live sample shows APPROVED, present_mask 15, missing_mask 0, payout_bps
10000, and the correct on-chain payout amount. is_claim_approved is true. A
new warranty and claim can be registered and assessed on gasless StudioNet.

## Links

- Website: https://fan-yu0.github.io/genlayer-warranty-claim-console/
- Repository: https://github.com/Fan-Yu0/genlayer-warranty-claim-console
- Contract: (filled after deploy)
- Contract source: https://github.com/Fan-Yu0/genlayer-warranty-claim-console/blob/master/contracts/warranty_claim_adjudicator.py
- Contract tests: https://github.com/Fan-Yu0/genlayer-warranty-claim-console/tree/master/tests/direct

## Submission status

- Contract tests: `python -m pytest tests/direct -q` -> 38 passed.
- `genvm-lint contracts/warranty_claim_adjudicator.py` -> passed.
- Frontend check: pending.
