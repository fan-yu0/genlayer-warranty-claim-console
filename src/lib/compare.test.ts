import { describe, expect, it } from 'vitest'
import { comparisonToCsv, comparisonToJson, parseClaimIds, toComparisonRow } from './compare'

describe('claim comparison export', () => {
  it('splits comma and whitespace separated claim ids', () => {
    expect(parseClaimIds('claim-v1, claim-v2\nclaim-v3')).toEqual([
      'claim-v1',
      'claim-v2',
      'claim-v3',
    ])
  })

  it('builds comparison rows with decision labels', () => {
    const row = toComparisonRow({
      claimId: 'claim-v1',
      warrantyId: 'warranty-v1',
      claimant: '0x1234',
      evidenceUrl: 'https://example.com/e.md',
      claimedOn: '2026-12-15',
      state: 1,
      decision: 1,
      presentMask: 31,
      present: ['purchase'],
      missingMask: 0,
      missing: [],
      payoutBps: 10000,
      consistency: 'consistent',
      reasoning: 'all good',
      round: 1,
    })
    expect(row).toMatchObject({
      claimId: 'claim-v1',
      decisionLabel: 'Approved',
      payoutBps: 10000,
    })
  })

  it('exports CSV with headers and JSON', () => {
    const rows = [
      {
        claimId: 'claim-1',
        warrantyId: 'warranty-1',
        decision: 1,
        decisionLabel: 'Approved',
        presentMask: 31,
        missingMask: 0,
        payoutBps: 10000,
        consistency: 'consistent',
        round: 1,
      },
    ]
    const csv = comparisonToCsv(rows)
    expect(csv.split('\n')[0]).toBe(
      'claim_id,warranty_id,decision,decision_label,present_mask,missing_mask,payout_bps,consistency,round',
    )
    expect(csv.split('\n')[1]).toBe(
      'claim-1,warranty-1,1,Approved,31,0,10000,consistent,1',
    )
    expect(JSON.parse(comparisonToJson(rows))).toEqual(rows)
  })
})
