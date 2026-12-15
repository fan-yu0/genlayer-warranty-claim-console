import type { ClaimForm, WarrantyForm } from '../types'

export type WarrantyErrors = Partial<Record<keyof WarrantyForm, string>>
export type ClaimErrors = Partial<Record<keyof ClaimForm, string>>

function idError(value: string, label: string): string | undefined {
  const id = value.trim()
  if (id.length < 3 || id.length > 64) return `${label} must be 3-64 characters.`
  return undefined
}

function dateError(value: string, label: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return `${label} must be YYYY-MM-DD.`
  }
  const [year, month, day] = value.trim().split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return `${label} is not a real date.`
  }
  return undefined
}

function integerError(
  value: string,
  label: string,
  minimum: number,
  maximum: number,
): string | undefined {
  if (!/^\d+$/.test(value.trim())) return `${label} must be a whole number.`
  const number = Number(value)
  if (number < minimum || number > maximum) {
    return `${label} must be ${minimum}-${maximum}.`
  }
  return undefined
}

export function validateWarranty(form: WarrantyForm): WarrantyErrors {
  const errors: WarrantyErrors = {}
  const warrantyId = idError(form.warrantyId, 'Warranty ID')
  if (warrantyId) errors.warrantyId = warrantyId
  if (form.product.trim().length < 2 || form.product.trim().length > 160) {
    errors.product = 'Product must be 2-160 characters.'
  }
  if (form.holder.trim().length < 2 || form.holder.trim().length > 120) {
    errors.holder = 'Holder must be 2-120 characters.'
  }
  if (!form.termsUrl.trim().startsWith('https://')) {
    errors.termsUrl = 'Use a public HTTPS warranty terms URL.'
  } else if (form.termsUrl.trim().length > 400) {
    errors.termsUrl = 'Terms URL must be 400 characters or fewer.'
  }
  const mask = integerError(form.requiredMask, 'Required evidence mask', 1, 31)
  if (mask) errors.requiredMask = mask
  if (!/^\d+$/.test(form.coverage.trim()) || Number(form.coverage) <= 0) {
    errors.coverage = 'Coverage must be a positive whole number.'
  }
  const deadline = dateError(form.claimDeadline, 'Claim deadline')
  if (deadline) errors.claimDeadline = deadline
  return errors
}

export function validateClaim(form: ClaimForm): ClaimErrors {
  const errors: ClaimErrors = {}
  const claimId = idError(form.claimId, 'Claim ID')
  if (claimId) errors.claimId = claimId
  const warrantyId = idError(form.warrantyId, 'Warranty ID')
  if (warrantyId) errors.warrantyId = warrantyId
  if (!form.evidenceUrl.trim().startsWith('https://')) {
    errors.evidenceUrl = 'Use a public HTTPS evidence URL.'
  } else if (form.evidenceUrl.trim().length > 400) {
    errors.evidenceUrl = 'Evidence URL must be 400 characters or fewer.'
  }
  const claimed = dateError(form.claimedOn, 'Claimed date')
  if (claimed) errors.claimedOn = claimed
  return errors
}

export function validateClaimId(value: string): string | undefined {
  return idError(value, 'Claim ID')
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0
}
