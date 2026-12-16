/**
 * Liens publics de l'événement.
 * Laisser une chaîne vide tant que l'adresse réelle n'est pas connue.
 * Seules les URL https sont affichées.
 */
export const twitchChannels = [
  {
    id: "antoniofrerot",
    name: "antoniofrerot",
    url: "https://www.twitch.tv/antoniofrerot",
  },
] as const

export const antonioTwitchUrl = twitchChannels[0].url

export const discordInviteUrl = "https://discord.com/invite/CHhc6ZeeE8"

export const links = {
  paypal: "",
  streamlabs: "",
  streamelements: "",
} as const
