import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  CircleAlert,
  CircleSlash,
  FileSearch,
  LoaderCircle,
  RotateCcw,
  ShieldQuestion,
  XCircle,
} from 'lucide-react'
import { CONTRACT_SOURCE_URL, CRITERIA, decisionMeta } from '../config'
import type { ClaimRecord, WarrantyRecord } from '../types'

interface SubmissionResultProps {
  submission: ClaimRecord | null
  task: WarrantyRecord | null
  award: string
  accepted: boolean
  reading: boolean
  busy: boolean
  canWithdraw: boolean
  onWithdraw: () => void
}

function formatMicros(value: string): string {
  const digits = value.padStart(7, '0')
  return `${digits.slice(0, -6) || '0'}.${digits.slice(-6)}`
}

function criteriaState(
  key: string,
  claim: ClaimRecord,
  warranty: WarrantyRecord | null,
) {
  const present = claim.present.includes(key)
  const required = warranty?.required.includes(key) ?? claim.missing.includes(key)
  if (present && required) return { label: 'Proven', tone: 'ok' }
  if (present) return { label: 'Extra', tone: 'ok' }
  if (required) return { label: 'Missing', tone: 'warn' }
  return { label: 'Not required', tone: 'muted' }
}

export function SubmissionResult({
  submission: claim,
  task: warranty,
  award,
  accepted,
  reading,
  busy,
  canWithdraw,
  onWithdraw,
}: SubmissionResultProps) {
  if (reading) {
    return (
      <section className="result-panel loading-state">
        <LoaderCircle className="spin" size={23} /> Reading the live claim and
        warranty...
      </section>
    )
  }
  if (!claim) {
    return (
      <section className="result-panel empty-state">
        <span className="empty-icon">
          <FileSearch size={24} />
        </span>
        <div>
          <h2>No on-chain claim loaded</h2>
          <p>
            Load the live sample or enter a claim ID. Public reads never require
            a wallet.
          </p>
        </div>
      </section>
    )
  }

  const warrantyWithdrawn = warranty?.state === 2
  const claimWithdrawn = claim.state === 2
  const meta = decisionMeta(claim.decision, claim.state)
  const title = warrantyWithdrawn
    ? 'Warranty withdrawn'
    : claimWithdrawn
      ? 'Claim withdrawn'
      : meta.label
  const Icon = warrantyWithdrawn || claimWithdrawn
    ? CircleSlash
    : claim.decision === 1
      ? CheckCircle2
      : claim.decision === 2
        ? BadgeCheck
        : claim.decision === 3
          ? XCircle
          : claim.decision === 4
            ? ShieldQuestion
            : CircleAlert
  const tone = warrantyWithdrawn || claimWithdrawn ? 'blocked' : meta.tone

  return (
    <section className={`result-panel decision-${tone}`}>
      <div className="decision-hero">
        <span className="decision-icon">
          <Icon size={27} />
        </span>
        <div className="decision-copy">
          <p className="eyebrow">Validator-backed warranty verdict</p>
          <h2>{title}</h2>
          <p>
            {claim.reasoning ||
              (warrantyWithdrawn
                ? 'The issuer withdrew the parent warranty, so the payout gate is closed.'
                : meta.description)}
          </p>
        </div>
        <div className="decision-release">
          <span>Payout gate</span>
          <strong>{accepted ? 'Open' : 'Closed'}</strong>
          <code>{claim.claimId}</code>
        </div>
      </div>

      <div className="metric-strip">
        <div>
          <span>Product</span>
          <strong className="metric-small">
            {warranty?.product || claim.warrantyId}
          </strong>
          <small>{claim.warrantyId}</small>
        </div>
        <div>
          <span>Claimed</span>
          <strong className="metric-small">{claim.claimedOn}</strong>
          <small>trusted UTC date</small>
        </div>
        <div>
          <span>Present</span>
          <strong>{claim.presentMask}</strong>
          <small>{claim.present.length} evidence items proven</small>
        </div>
        <div>
          <span>Payout rate</span>
          <strong>{claim.payoutBps.toLocaleString()}</strong>
          <small>basis points</small>
        </div>
        <div>
          <span>Payout amount</span>
          <strong className="metric-small">{formatMicros(award)}</strong>
          <small>{award} base units</small>
        </div>
        <div>
          <span>Round</span>
          <strong>{claim.round}</strong>
          <small>
            {claim.state === 1
              ? 'Assessed'
              : claim.state === 2
                ? 'Withdrawn'
                : 'Draft'}
          </small>
        </div>
      </div>

      <div className="result-grid">
        <section className="result-section">
          <div className="section-title-row">
            <h3>Evidence proven by validators</h3>
            <span>{warranty?.holder || 'Holder unavailable'}</span>
          </div>
          <dl className="evidence-list">
            {CRITERIA.map((criterion) => {
              const state = criteriaState(criterion.key, claim, warranty)
              return (
                <div key={criterion.key}>
                  <dt>
                    {criterion.label} <code>{criterion.bit}</code>
                  </dt>
                  <dd className={state.tone}>
                    {state.tone === 'ok' && <Check size={12} />}
                    {state.label}
                  </dd>
                </div>
              )
            })}
          </dl>
          <div className="finding-list" aria-label="Present evidence">
            {claim.present.length > 0 ? (
              claim.present.map((item) => <code key={item}>{item}</code>)
            ) : (
              <code>no evidence present</code>
            )}
          </div>
          <p className="muted-copy">
            Required mask {warranty?.requiredMask ?? 'unknown'}; missing mask{' '}
            {claim.missingMask}
            {claim.missing.length > 0
              ? ` (${claim.missing.join(', ')})`
              : ''}
            . Evidence consistency: {claim.consistency || 'unknown'}.
          </p>
          <div className="result-links">
            {warranty?.termsUrl && (
              <a href={warranty.termsUrl} target="_blank" rel="noreferrer">
                Warranty terms <ArrowUpRight size={13} />
              </a>
            )}
            <a href={claim.evidenceUrl} target="_blank" rel="noreferrer">
              Claim evidence <ArrowUpRight size={13} />
            </a>
            <a href={CONTRACT_SOURCE_URL} target="_blank" rel="noreferrer">
              Contract source <ArrowUpRight size={13} />
            </a>
          </div>
        </section>

        <section className="result-section quote-section">
          <div className="section-title-row">
            <h3>On-chain payout</h3>
            <span>coverage x bps / 10000</span>
          </div>
          <div className="quote-result">
            <span>Contract-calculated payout</span>
            <strong>{formatMicros(award)}</strong>
            <small>
              {award} base units
              {warranty
                ? ` of ${warranty.coverage.toLocaleString()} coverage`
                : ''}
            </small>
          </div>
          <dl className="evidence-list award-facts">
            <div>
              <dt>Consistency</dt>
              <dd className={claim.consistency === 'consistent' ? 'ok' : 'warn'}>
                {claim.consistency || 'unknown'}
              </dd>
            </div>
            <div>
              <dt>Payout check</dt>
              <dd className={accepted ? 'ok' : 'warn'}>
                {accepted
                  ? 'is_claim_approved = true'
                  : 'is_claim_approved = false'}
              </dd>
            </div>
            <div>
              <dt>Warranty state</dt>
              <dd className={warrantyWithdrawn ? 'warn' : 'ok'}>
                {warrantyWithdrawn
                  ? 'Withdrawn'
                  : warranty?.state === 1
                    ? 'Assessed'
                    : 'Draft'}
              </dd>
            </div>
            <div>
              <dt>Issuer</dt>
              <dd>{warranty?.issuer || 'unavailable'}</dd>
            </div>
          </dl>
          {canWithdraw && !warrantyWithdrawn && (
            <button
              type="button"
              className="withdraw-button"
              disabled={busy}
              onClick={onWithdraw}
            >
              <RotateCcw size={13} /> Withdraw claim as issuer
            </button>
          )}
        </section>
      </div>
    </section>
  )
}
