import { Download, GitCompareArrows, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { readClaim } from '../lib/contract'
import {
  comparisonToCsv,
  comparisonToJson,
  parseClaimIds,
  toComparisonRow,
  type ClaimComparisonRow,
} from '../lib/compare'

interface ComparisonPanelProps {
  initialIds?: string
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function ComparisonPanel({
  initialIds = 'claim-v1',
}: ComparisonPanelProps) {
  const [input, setInput] = useState(initialIds)
  const [rows, setRows] = useState<ClaimComparisonRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()

  async function compare() {
    const ids = parseClaimIds(input)
    if (ids.length === 0) {
      setError('Enter at least one claim ID.')
      return
    }
    setLoading(true)
    setError(undefined)
    try {
      const loaded = await Promise.all(ids.map((id) => readClaim(id)))
      const nextRows = loaded
        .filter((claim): claim is NonNullable<typeof claim> => Boolean(claim))
        .map(toComparisonRow)
      setRows(nextRows)
      if (nextRows.length === 0) setError('No matching claims were found.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Compare failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="tool-panel compare-panel">
      <div className="panel-heading">
        <span className="panel-icon secondary">
          <GitCompareArrows size={20} />
        </span>
        <div>
          <h2>Compare claims</h2>
          <p>Read several on-chain claims in parallel and export the result.</p>
        </div>
      </div>
      <div className="form-stack">
        <label className="field">
          <div className="field-heading">
            <span>Claim IDs</span>
            <span>one per line</span>
          </div>
          <textarea
            rows={3}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="claim-v1"
          />
        </label>
      </div>
      <div className="screen-actions">
        <button
          type="button"
          className="primary-button"
          disabled={loading}
          onClick={() => void compare()}
        >
          {loading ? <LoaderCircle className="spin" size={14} /> : null}
          Compare
        </button>
        <button
          type="button"
          className="secondary-button"
          disabled={rows.length === 0}
          onClick={() =>
            download('claim-comparison.csv', comparisonToCsv(rows), 'text/csv')
          }
        >
          <Download size={14} /> CSV
        </button>
        <button
          type="button"
          className="secondary-button"
          disabled={rows.length === 0}
          onClick={() =>
            download(
              'claim-comparison.json',
              comparisonToJson(rows),
              'application/json',
            )
          }
        >
          <Download size={14} /> JSON
        </button>
      </div>
      {error && <p className="field-message">{error}</p>}
      {rows.length > 0 && (
        <div className="compare-table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Claim</th>
                <th>Decision</th>
                <th>Present</th>
                <th>Missing</th>
                <th>Payout bps</th>
                <th>Consistency</th>
                <th>Round</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.claimId}>
                  <td>
                    <code>{row.claimId}</code>
                  </td>
                  <td>{row.decisionLabel}</td>
                  <td>{row.presentMask}</td>
                  <td>{row.missingMask}</td>
                  <td>{row.payoutBps}</td>
                  <td>{row.consistency || 'unknown'}</td>
                  <td>{row.round}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="panel-footnote">
        Comparison reads use the same public get_claim view; exporting never
        requires a wallet.
      </p>
    </section>
  )
}
