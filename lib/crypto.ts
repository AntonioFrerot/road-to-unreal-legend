const PLACEHOLDER =
  /changeme|placeholder|exemple|example|votre|adresse|todo|xxxx|000000/i

export function isReceivingAddress(value: string): boolean {
  const address = value.trim()
  if (address.length < 26 || address.length > 128) return false
  if (/\s/.test(address)) return false
  if (PLACEHOLDER.test(address)) return false
  if (/^(.)\1+$/.test(address.replace(/^0x/i, ""))) return false
  if (/^0x[a-fA-F0-9]{40}$/.test(address)) return true
  if (/^bc1[02-9ac-hj-np-z]{20,90}$/i.test(address)) return true
  if (/^[1-9A-HJ-NP-Za-km-z]{26,64}$/.test(address)) return true
  return false
}
