export type DonationGoal = {
  cents: number
  reward: string
}

export const donationGoals: DonationGoal[] = [
  { cents: 10_000, reward: "Road to Unreal Legend édition TOP #1 MONDE (Recharge)" },
  { cents: 20_000, reward: "Road to Unreal Legend édition TOP #1 MONDE (Battle Royale)" },
  { cents: 30_000, reward: "Live infini pour finir Minecraft en Hardcore" },
  { cents: 40_000, reward: "On fait un rap premier degré en studio avec clip pour vous" },
  { cents: 50_000, reward: "CUP FORTNITE POUR VOUS 500 € À GAGNER!" },
]

export function currentDonationGoal(cents: number) {
  const nextIndex = donationGoals.findIndex((goal) => cents < goal.cents)
  const completed = nextIndex === -1
  const index = completed ? donationGoals.length - 1 : nextIndex
  const goal = donationGoals[index]
  const fromCents = index === 0 ? 0 : donationGoals[index - 1].cents
  const span = goal.cents - fromCents
  const ratio = completed ? 1 : Math.min(1, Math.max(0, (cents - fromCents) / span))
  return { goal, index, fromCents, ratio, completed }
}
