export interface WarrantyForm {
  warrantyId: string
  product: string
  holder: string
  termsUrl: string
  requiredMask: string
  coverage: string
  claimDeadline: string
}

export interface ClaimForm {
  claimId: string
  warrantyId: string
  evidenceUrl: string
  claimedOn: string
}

export interface WarrantyRecord {
  issuer: string
  warrantyId: string
  product: string
  holder: string
  termsUrl: string
  requiredMask: number
  required: string[]
  coverage: number
  claimDeadline: string
  state: number
  round: number
}

export interface ClaimRecord {
  claimId: string
  warrantyId: string
  claimant: string
  evidenceUrl: string
  claimedOn: string
  state: number
  decision: number
  presentMask: number
  present: string[]
  missingMask: number
  missing: string[]
  payoutBps: number
  consistency: string
  reasoning: string
  round: number
}

export type WriteAction = 'register' | 'file' | 'assess' | 'withdraw'
export type TransactionPhase =
  | 'idle'
  | 'preparing'
  | 'signing'
  | 'submitted'
  | 'finalized'
  | 'error'

export interface TransactionState {
  phase: TransactionPhase
  action?: WriteAction
  hash?: string
  message?: string
}

export interface Notice {
  tone: 'success' | 'error' | 'info'
  message: string
}
