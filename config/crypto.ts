export type CryptoAssetConfig = {
  id: string
  symbol: string
  name: string
  /** Réseau exact du transfert. Obligatoire pour USDC et USDT. */
  network: string
  /** Adresse de réception. Laisser vide tant qu'elle n'est pas connue. */
  address: string
}

/**
 * Aucune adresse n'est fournie par défaut.
 * Renseigner `address` et, pour les jetons, le `network` exact avant le live.
 */
export const cryptoAssets: CryptoAssetConfig[] = [
  {
    id: "btc",
    symbol: "BTC",
    name: "Bitcoin",
    network: "Bitcoin",
    address: "",
  },
  {
    id: "eth",
    symbol: "ETH",
    name: "Ethereum",
    network: "Ethereum",
    address: "",
  },
  {
    id: "sol",
    symbol: "SOL",
    name: "Solana",
    network: "Solana",
    address: "",
  },
  {
    id: "usdc",
    symbol: "USDC",
    name: "USD Coin",
    network: "",
    address: "",
  },
  {
    id: "usdt",
    symbol: "USDT",
    name: "Tether",
    network: "",
    address: "",
  },
]
