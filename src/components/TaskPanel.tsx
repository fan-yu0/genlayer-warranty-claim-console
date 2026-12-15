import { ClipboardList, RotateCcw } from 'lucide-react'
import { CRITERIA } from '../config'
import type { WarrantyErrors } from '../lib/validation'
import type { WarrantyForm } from '../types'
import { Field } from './Field'

interface WarrantyPanelProps {
  form: WarrantyForm
  errors: WarrantyErrors
  busy: boolean
  connected: boolean
  onChange: (field: keyof WarrantyForm, value: string) => void
  onReset: () => void
  onSubmit: () => void
}

function toggleBit(mask: string, bit: number): string {
  const current = Number(mask) || 0
  return String(current & bit ? current & ~bit : current | bit)
}

export function TaskPanel({
  form,
  errors,
  busy,
  connected,
  onChange,
  onReset,
  onSubmit,
}: WarrantyPanelProps) {
  const mask = Number(form.requiredMask) || 0
  return (
    <section className="tool-panel">
      <div className="panel-heading">
        <span className="panel-icon">
          <ClipboardList size={20} />
        </span>
        <div>
          <h2>Register a warranty</h2>
          <p>Anchor the product terms, required evidence, coverage, and deadline.</p>
        </div>
        <button type="button" className="text-button" onClick={onReset}>
          <RotateCcw size={13} /> Reset
        </button>
      </div>
      <div className="form-stack">
        <div className="form-grid">
          <Field label="Warranty ID" error={errors.warrantyId}>
            <input
              value={form.warrantyId}
              onChange={(event) => onChange('warrantyId', event.target.value)}
              placeholder="warranty-2026-002"
            />
          </Field>
          <Field label="Product" error={errors.product}>
            <input
              value={form.product}
              onChange={(event) => onChange('product', event.target.value)}
            />
          </Field>
        </div>
        <div className="form-grid">
          <Field label="Holder" error={errors.holder}>
            <input
              value={form.holder}
              onChange={(event) => onChange('holder', event.target.value)}
            />
          </Field>
          <Field label="Claim deadline" hint="UTC" error={errors.claimDeadline}>
            <input
              type="date"
              value={form.claimDeadline}
              onChange={(event) => onChange('claimDeadline', event.target.value)}
            />
          </Field>
        </div>
        <Field label="Public warranty terms" hint="HTTPS" error={errors.termsUrl}>
          <input
            type="url"
            value={form.termsUrl}
            onChange={(event) => onChange('termsUrl', event.target.value)}
          />
        </Field>
        <div className="field">
          <div className="field-heading">
            <label>Required claim evidence</label>
            <span>Mask {mask || 0}</span>
          </div>
          <div className="condition-grid criteria-grid">
            {CRITERIA.map((criterion) => (
              <label className="condition-item" key={criterion.key}>
                <input
                  type="checkbox"
                  checked={Boolean(mask & criterion.bit)}
                  onChange={() =>
                    onChange('requiredMask', toggleBit(form.requiredMask, criterion.bit))
                  }
                />
                <span>{criterion.short}</span>
              </label>
            ))}
          </div>
          {errors.requiredMask && (
            <p className="field-message">{errors.requiredMask}</p>
          )}
        </div>
        <Field
          label="Coverage"
          hint="Positive whole units"
          error={errors.coverage}
        >
          <input
            type="number"
            min="1"
            value={form.coverage}
            onChange={(event) => onChange('coverage', event.target.value)}
          />
        </Field>
      </div>
      <button
        type="button"
        className="primary-button full-width"
        disabled={busy || !connected}
        onClick={onSubmit}
      >
        {connected ? 'Register warranty on GenLayer' : 'Connect wallet to register'}
      </button>
      <p className="panel-footnote">
        Coverage is priced by contract code. Validators only decide which
        evidence the public claim proves.
      </p>
    </section>
  )
}
