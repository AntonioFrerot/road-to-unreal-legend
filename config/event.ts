export const eventConfig = {
  name: "ROAD TO UNREAL LEGEND",
  startDay: "6 décembre",
  startYear: "2026",
  startISO: "2026-12-06",
  game: "Fortnite",
  objective: "Unreal Legend",
  players: [
    { id: "joueur-1", pseudo: "" },
    { id: "joueur-2", pseudo: "" },
  ],
} as const

export function announcedPlayers() {
  return eventConfig.players
    .map((player) => player.pseudo.trim())
    .filter((pseudo) => pseudo.length > 0)
}
