# Milestone update: multi-claim comparison + CSV/JSON export

## Project

Warranty Claim Console — live at
https://fan-yu0.github.io/genlayer-warranty-claim-console/

## What changed

- New `ComparisonPanel` component: enter one or more claim IDs and read each
  `get_claim(claim_id)` from the deployed contract in parallel.
- Renders a side-by-side table: decision, present mask, missing mask, payout
  basis points, consistency, and round.
- Export the comparison to CSV or JSON for audits and payout review workflows.
- New `lib/compare.ts` with unit tests for ID parsing, row mapping, CSV
  escaping, and JSON serialization.

## Why it matters

Warranty programs review many claims at once. Operators need to compare
decisions across claims (for example a full-evidence claim and a partial one)
and keep a portable record without trusting a spreadsheet.

## Verify

1. Open the live console — the sample `claim-v1` loads without a wallet.
2. In "Compare claims", enter one or more claim IDs and click Compare.
3. Rows load from the deployed contract's public `get_claim` view.
4. Click CSV or JSON to download the comparison.

## Evidence

- Repository: https://github.com/Fan-Yu0/genlayer-warranty-claim-console
- Contract: `0x1b977d8A7035A4b021D0f8b1bC2c055C71f64219` (StudioNet)
- Frontend tests: 22 passed (`npm test`), lint + build pass (`npm run check`).
