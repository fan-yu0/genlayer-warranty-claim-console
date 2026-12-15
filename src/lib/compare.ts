import type { ClaimRecord } from '../types'

export interface ClaimComparisonRow {
  claimId: string
  warrantyId: string
  decision: number
  decisionLabel: string
  presentMask: number
  missingMask: number
  payoutBps: number
  consistency: string
  round: number
}

const DECISION_LABELS: Record<number, string> = {
  0: 'Awaiting assessment',
  1: 'Approved',
  2: 'Partial',
  3: 'Denied',
  4: 'Review required',
}

export function decisionLabel(decision: number, state: number): string {
  if (state === 2) return 'Withdrawn'
  return DECISION_LABELS[decision] ?? 'Awaiting assessment'
}

export function toComparisonRow(claim: ClaimRecord): ClaimComparisonRow {
  return {
    claimId: claim.claimId,
    warrantyId: claim.warrantyId,
    decision: claim.decision,
    decisionLabel: decisionLabel(claim.decision, claim.state),
    presentMask: claim.presentMask,
    missingMask: claim.missingMask,
    payoutBps: claim.payoutBps,
    consistency: claim.consistency,
    round: claim.round,
  }
}

export function parseClaimIds(input: string): string[] {
  return input
    .split(/[\s,]+/)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
}

export function comparisonToCsv(rows: ClaimComparisonRow[]): string {
  const header = [
    'claim_id',
    'warranty_id',
    'decision',
    'decision_label',
    'present_mask',
    'missing_mask',
    'payout_bps',
    'consistency',
    'round',
  ]
  const escape = (value: string | number) => {
    const text = String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const lines = rows.map((row) =>
    [
      row.claimId,
      row.warrantyId,
      row.decision,
      row.decisionLabel,
      row.presentMask,
      row.missingMask,
      row.payoutBps,
      row.consistency,
      row.round,
    ]
      .map(escape)
      .join(','),
  )
  return [header.join(','), ...lines].join('\n')
}

export function comparisonToJson(rows: ClaimComparisonRow[]): string {
  return JSON.stringify(rows, null, 2)
}
