import type { ClaimForm, WarrantyForm } from './types'

export const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS ||
  '0x3eF52b03608BAa86C589f674a8055006c52dA2a5'
export const GENLAYER_RPC_URL =
  import.meta.env.VITE_GENLAYER_RPC_URL || 'https://studio.genlayer.com/api'
export const EXPLORER_URL = 'https://explorer-studio.genlayer.com'
export const CONTRACT_URL = EXPLORER_URL + '/address/' + CONTRACT_ADDRESS
export const SOURCE_URL =
  'https://github.com/Fan-Yu0/genlayer-warranty-claim-console'
export const CONTRACT_SOURCE_URL =
  SOURCE_URL + '/blob/master/contracts/warranty_claim_adjudicator.py'
export const SAMPLE_WARRANTY_ID = 'warranty-v1'
export const SAMPLE_CLAIM_ID = 'claim-v1'
export const SAMPLE_TERMS_URL =
  'https://raw.githubusercontent.com/Fan-Yu0/genlayer-warranty-claim-console/master/examples/warranty-terms.md'
export const SAMPLE_EVIDENCE_URL =
  'https://raw.githubusercontent.com/Fan-Yu0/genlayer-warranty-claim-console/master/examples/claim-evidence.md'

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10)
}

export const NEW_WARRANTY: WarrantyForm = {
  warrantyId: 'warranty-2026-002',
  product: 'Widget Pro 2026',
  holder: 'Acme Customer',
  termsUrl: SAMPLE_TERMS_URL,
  requiredMask: '15',
  coverage: '1500000',
  claimDeadline: '2026-12-31',
}

export const NEW_CLAIM: ClaimForm = {
  claimId: 'claim-2026-002',
  warrantyId: NEW_WARRANTY.warrantyId,
  evidenceUrl: SAMPLE_EVIDENCE_URL,
  claimedOn: todayUtc(),
}

export const SAMPLE_CLAIM: ClaimForm = {
  claimId: SAMPLE_CLAIM_ID,
  warrantyId: SAMPLE_WARRANTY_ID,
  evidenceUrl: SAMPLE_EVIDENCE_URL,
  claimedOn: '2026-12-15',
}

export const CRITERIA = [
  {
    bit: 1,
    key: 'purchase',
    label: 'Proof of purchase',
    short: 'Purchase',
  },
  { bit: 2, key: 'fault', label: 'Proof of fault', short: 'Fault' },
  {
    bit: 4,
    key: 'coverage',
    label: 'Proof the issue is within the warranty scope',
    short: 'Coverage',
  },
  {
    bit: 8,
    key: 'use',
    label: 'Proof of authorized use',
    short: 'Use',
  },
  {
    bit: 16,
    key: 'serial',
    label: 'Serial number or model matches the registered warranty',
    short: 'Serial',
  },
] as const

export const CRITERIA_LABELS: Record<string, string> = {
  purchase: 'Proof of purchase',
  fault: 'Proof of fault',
  coverage: 'Proof the issue is within the warranty scope',
  use: 'Proof of authorized use',
  serial: 'Serial number or model matches the registered warranty',
}

export const DECISION_META = {
  0: {
    label: 'Awaiting assessment',
    shortLabel: 'Draft',
    tone: 'neutral',
    description: 'The claim is registered and ready for validator review.',
  },
  1: {
    label: 'Claim approved',
    shortLabel: 'Approved',
    tone: 'clear',
    description: 'Every required warranty evidence item is proven.',
  },
  2: {
    label: 'Partial payout',
    shortLabel: 'Partial',
    tone: 'review',
    description: 'Some required evidence is proven; the payout is proportional.',
  },
  3: {
    label: 'Claim denied',
    shortLabel: 'Denied',
    tone: 'blocked',
    description: 'The claim is late or proves no required warranty evidence.',
  },
  4: {
    label: 'Human review required',
    shortLabel: 'Review',
    tone: 'review',
    description:
      'The terms or evidence is unreadable or contradictory, so no payout is priced.',
  },
} as const

export const WITHDRAWN_META = {
  label: 'Claim withdrawn',
  shortLabel: 'Withdrawn',
  tone: 'blocked',
  description: 'The warranty issuer withdrew this claim.',
} as const

export function decisionMeta(decision: number, state: number) {
  if (state === 2) return WITHDRAWN_META
  return DECISION_META[decision as keyof typeof DECISION_META] || DECISION_META[0]
}
