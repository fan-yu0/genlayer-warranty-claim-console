import { describe, expect, it } from 'vitest'
import { normalizeAmount, normalizeClaim, normalizeWarranty } from './normalize'

const warranty = {
  issuer: '0x1234',
  warranty_id: 'warranty-v1',
  product: 'Widget Pro 2026',
  holder: 'Acme Customer',
  terms_url: 'https://example.com/terms.md',
  required_mask: 15,
  required: ['purchase', 'fault', 'coverage', 'use'],
  coverage: 1500000,
  claim_deadline: '2026-12-31',
  state: 1,
  round: 2,
}

const claim = {
  claim_id: 'claim-v1',
  warranty_id: 'warranty-v1',
  claimant: '0xabcd',
  evidence_url: 'https://example.com/evidence.md',
  claimed_on: '2026-12-15',
  state: 1,
  decision: 1,
  present_mask: 15,
  present: ['purchase', 'fault', 'coverage', 'use'],
  missing_mask: 0,
  missing: [],
  payout_bps: 10000,
  consistency: 'consistent',
  reasoning: 'all required warranty evidence provided',
  round: 2,
}

describe('contract response normalization', () => {
  it('reads live snake_case warranty and claim responses', () => {
    expect(normalizeWarranty(warranty)).toMatchObject({
      warrantyId: 'warranty-v1',
      requiredMask: 15,
      coverage: 1500000,
    })
    expect(normalizeClaim(claim)).toMatchObject({
      claimId: 'claim-v1',
      presentMask: 15,
      payoutBps: 10000,
      consistency: 'consistent',
    })
  })

  it('reads Map responses and preserves evidence lists', () => {
    expect(
      normalizeWarranty(
        new Map<string, unknown>([
          ['warranty_id', 'warranty-map'],
          ['required', ['purchase', 'fault']],
          ['required_mask', 3],
        ]),
      ),
    ).toMatchObject({
      warrantyId: 'warranty-map',
      required: ['purchase', 'fault'],
    })
    expect(
      normalizeClaim(
        new Map<string, unknown>([
          ['claim_id', 'claim-map'],
          ['present', ['fault']],
          ['missing', ['serial']],
        ]),
      ),
    ).toMatchObject({
      claimId: 'claim-map',
      present: ['fault'],
      missing: ['serial'],
    })
  })

  it('rejects missing and malformed records', () => {
    expect(normalizeWarranty({})).toBeNull()
    expect(normalizeClaim(null)).toBeNull()
    expect(normalizeWarranty('not a record')).toBeNull()
  })

  it('preserves large payout values', () => {
    expect(normalizeAmount(900719925474099312345n)).toBe(
      '900719925474099312345',
    )
    expect(normalizeAmount('1500000')).toBe('1500000')
    expect(normalizeAmount(undefined)).toBe('0')
  })
})
