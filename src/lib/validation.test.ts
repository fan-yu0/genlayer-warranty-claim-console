import { describe, expect, it } from 'vitest'
import { NEW_CLAIM, NEW_WARRANTY } from '../config'
import {
  hasErrors,
  validateClaim,
  validateClaimId,
  validateWarranty,
} from './validation'

describe('warranty claim form validation', () => {
  it('accepts contract-compatible warranty inputs', () => {
    expect(validateWarranty(NEW_WARRANTY)).toEqual({})
  })

  it('enforces ID, text, URL, mask, coverage, and calendar constraints', () => {
    const errors = validateWarranty({
      warrantyId: 'x',
      product: '',
      holder: '',
      termsUrl: 'http://example.com/terms',
      requiredMask: '0',
      coverage: '0',
      claimDeadline: '2026-02-30',
    })
    expect(Object.keys(errors)).toEqual([
      'warrantyId',
      'product',
      'holder',
      'termsUrl',
      'requiredMask',
      'coverage',
      'claimDeadline',
    ])
    expect(errors.claimDeadline).toBe('Claim deadline is not a real date.')
  })

  it('accepts a complete claim', () => {
    expect(hasErrors(validateClaim(NEW_CLAIM))).toBe(false)
  })

  it('rejects incomplete evidence and non-calendar dates', () => {
    const errors = validateClaim({
      claimId: '',
      warrantyId: '',
      evidenceUrl: 'http://example.com/evidence',
      claimedOn: '2026-13-01',
    })
    expect(errors).toMatchObject({
      claimId: 'Claim ID must be 3-64 characters.',
      warrantyId: 'Warranty ID must be 3-64 characters.',
      evidenceUrl: 'Use a public HTTPS evidence URL.',
      claimedOn: 'Claimed date is not a real date.',
    })
  })

  it('validates the public read ID separately', () => {
    expect(validateClaimId('claim-v1')).toBeUndefined()
    expect(validateClaimId('x')).toBeDefined()
  })
})
