import type { ClaimRecord, WarrantyRecord } from '../types'

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value instanceof Map) return Object.fromEntries(value.entries())
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return null
}

function numberValue(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => String(item))
}

export function normalizeWarranty(raw: unknown): WarrantyRecord | null {
  const record = asRecord(raw)
  const warrantyId = String(record?.warranty_id ?? record?.warrantyId ?? '')
  if (!record || !warrantyId) return null
  return {
    issuer: String(record.issuer ?? ''),
    warrantyId,
    product: String(record.product ?? ''),
    holder: String(record.holder ?? ''),
    termsUrl: String(record.terms_url ?? record.termsUrl ?? ''),
    requiredMask: numberValue(record.required_mask ?? record.requiredMask),
    required: stringList(record.required),
    coverage: numberValue(record.coverage),
    claimDeadline: String(
      record.claim_deadline ?? record.claimDeadline ?? '',
    ),
    state: numberValue(record.state),
    round: numberValue(record.round),
  }
}

export function normalizeClaim(raw: unknown): ClaimRecord | null {
  const record = asRecord(raw)
  const claimId = String(record?.claim_id ?? record?.claimId ?? '')
  if (!record || !claimId) return null
  return {
    claimId,
    warrantyId: String(record.warranty_id ?? record.warrantyId ?? ''),
    claimant: String(record.claimant ?? ''),
    evidenceUrl: String(record.evidence_url ?? record.evidenceUrl ?? ''),
    claimedOn: String(record.claimed_on ?? record.claimedOn ?? ''),
    state: numberValue(record.state),
    decision: numberValue(record.decision),
    presentMask: numberValue(record.present_mask ?? record.presentMask),
    present: stringList(record.present),
    missingMask: numberValue(record.missing_mask ?? record.missingMask),
    missing: stringList(record.missing),
    payoutBps: numberValue(record.payout_bps ?? record.payoutBps),
    consistency: String(record.consistency ?? ''),
    reasoning: String(record.reasoning ?? ''),
    round: numberValue(record.round),
  }
}

export function normalizeAmount(raw: unknown): string {
  if (typeof raw === 'bigint') return raw.toString()
  const amount = String(raw ?? '0')
  return /^\d+$/.test(amount) ? amount : '0'
}
