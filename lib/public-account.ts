export type PublicAccount = {
  id: string
  pseudo: string
  email: string | null
  balanceCents: number
  hasAvatar: boolean
  hasDonated: boolean
  nextSpinAt: string | null
}
