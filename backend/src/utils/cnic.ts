/** Normalize CNIC to #####-#######-# when possible. */
export function formatCnic(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 13) return raw.trim();
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function cnicDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}