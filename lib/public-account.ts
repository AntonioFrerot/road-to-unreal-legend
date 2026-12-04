export type PublicAccount = {
  id: string
  pseudo: string
  email: string | null
  balanceCents: number
  hasAvatar: boolean
  avatarUpdatedAt: string | null
  hasDonated: boolean
  nextSpinAt: string | null
  admin: boolean
}
