/**
 * Canonicalizes a phone number using the exact same rules as SQL `public.normalize_lead_phone`:
 * - Strips all non-digits
 * - Strips leading `00` international prefix
 * - Canonicalizes Saudi numbers (+9665..., 9665..., 05..., 5...) to their last 9 digits
 * - Keeps full digits for international numbers
 */
export function normalizeLeadPhone(rawPhone?: string | null): string | null {
  if (!rawPhone) return null
  const trimmed = rawPhone.trim()
  if (!trimmed) return null

  let digits = trimmed.replace(/[^0-9]/g, '')
  if (!digits) return null

  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }

  if (
    (digits.startsWith('966') && digits.length >= 12) ||
    (digits.startsWith('05') && digits.length === 10) ||
    (digits.startsWith('5') && digits.length === 9)
  ) {
    return digits.slice(-9)
  }

  return digits
}

/**
 * Canonicalizes an email address to lowercase trimmed form for deduplication.
 */
export function normalizeLeadEmail(rawEmail?: string | null): string | null {
  if (!rawEmail) return null
  const normalized = rawEmail.trim().toLowerCase()
  return normalized || null
}
