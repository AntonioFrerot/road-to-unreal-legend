import assert from "node:assert/strict"
import { rankDonors } from "../lib/ranking.ts"
import type { StoredDonation } from "../lib/ledger-types.ts"

const base = {
  currency: "eur" as const,
  provider: "manual" as const,
  createdAt: "2026-12-05T18:00:00.000Z",
}

function donation(patch: Partial<StoredDonation> & Pick<StoredDonation, "id" | "amountCents">): StoredDonation {
  return {
    ...base,
    donorKey: null,
    displayName: null,
    anonymous: false,
    ...patch,
  }
}

const ranked = rankDonors([
  donation({ id: "a1", amountCents: 500, anonymous: true, donorKey: "stripe:cus_a", displayName: "Secret" }),
  donation({ id: "a2", amountCents: 700, anonymous: true, donorKey: "stripe:cus_a" }),
  donation({
    id: "b1",
    amountCents: 300,
    donorKey: "stripe:cus_b",
    displayName: "Nova",
    createdAt: "2026-12-05T12:00:00.000Z",
  }),
  donation({
    id: "b2",
    amountCents: 900,
    donorKey: "stripe:cus_b",
    displayName: "Nova",
    createdAt: "2026-12-06T12:00:00.000Z",
  }),
  donation({ id: "c1", amountCents: 400, displayName: "Meme" }),
  donation({ id: "c2", amountCents: 400, displayName: "Meme" }),
])

assert.equal(ranked[0]?.name, "Nova")
assert.equal(ranked[0]?.amountCents, 1200)
assert.equal(ranked.filter((donor) => donor.name === "Anonyme").length, 2)
assert.equal(ranked.filter((donor) => donor.name === "Meme").length, 2)
assert.deepEqual(
  ranked.map((donor) => donor.position),
  [1, 2, 3, 4, 5],
)
console.log("classement ok")
