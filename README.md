# Road to Unreal Legend

Site de l’événement Fortnite du 6 décembre 2026. Deux joueurs visent le rang Unreal Legend pendant un live continu. Les spectateurs peuvent contribuer, et plus tard saboter la progression selon un barème annoncé.

Le site est en français. Il n’affiche aucun don, aucun lien de paiement et aucune adresse crypto tant qu’ils ne sont pas réellement configurés.

## Démarrage

```bash
npm install
npm run dev
```

Le site est servi sur [http://localhost:3000](http://localhost:3000).

```bash
npm run build
npm start
```

Le classement est enregistré dans un fichier sur le serveur. Il faut un processus Node unique et un disque persistant (`npm start` sur un VPS, par exemple). Sur une plateforme sans disque durable, les paiements confirmés ne resteraient pas en mémoire d’un appel à l’autre.

## Liens et joueurs

- `config/links.ts` : les deux chaînes Twitch, PayPal, Streamlabs et StreamElements. Laisser vide tant que l’URL réelle n’existe pas. Seules les adresses `https` sont affichées. Le bouton Twitch ouvre le choix entre les deux chaînes.
- `config/event.ts` : date et pseudos. Un pseudo vide n’est pas affiché.
- `config/legal.ts` : éditeur, contact, hébergeur.

## Statistiques

`data/stats.json` contient les chiffres sans source automatique :

```json
{
  "lobbyReturns": null,
  "matchesPlayed": null
}
```

`null` affiche « Données indisponibles ». Un entier positif ou zéro affiche cette valeur. Le total des dons n’est pas dans ce fichier : il est calculé à partir des paiements confirmés.

## Règles de sabotage

`config/sabotage.ts` démarre avec un tableau vide. La page des dons indique alors que les règles seront annoncées. Pour publier un palier :

```ts
{
  id: "lobby",
  minAmountCents: 1000,
  title: "Retour lobby",
  consequence: "Les joueurs retournent au lobby."
}
```

Les montants sont en centimes d’euro.

## Cryptomonnaies

`config/crypto.ts` prévoit Bitcoin, Ethereum, Solana, USDC et USDT. Renseigner l’adresse réelle et, pour USDC et USDT, le réseau exact (`Ethereum (ERC-20)`, `Solana`, etc.).

Une adresse vide, trop courte ou manifestement fictive n’est pas affichée. Le site ne crée pas d’adresse et ne demande jamais de clé privée.

## Stripe

Copier `.env.example` vers `.env.local` :

```bash
STRIPE_SECRET_KEY=sk_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

La clé secrète et le secret de webhook restent côté serveur. Le bouton carte ouvre Stripe Checkout : aucune carte n’est saisie sur ce site. Apple Pay et Google Pay apparaissent dans ce parcours lorsqu’ils sont activés sur le compte Stripe et pris en charge par l’appareil.

La page de retour ne compte pas le paiement. Seul le webhook signé l’ajoute au classement, une seule fois, grâce à l’identifiant du paiement.

En local :

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Événements utiles : `checkout.session.completed` et `checkout.session.async_payment_succeeded`.

PayPal, Streamlabs et StreamElements sont de simples redirections. Leurs dons ne rejoignent le classement que s’ils sont ajoutés au registre après vérification, ou s’ils passent par un webhook équivalent branché plus tard sur le même registre.

## Registre des dons

Le fichier réel est `data/donations.json`. Il est ignoré par Git. Le modèle vide est `data/donations.example.json`.

Un ajout manuel, après vérification hors ligne, suit cette forme :

```json
{
  "id": "manuel-2026-12-05-01",
  "amountCents": 1500,
  "currency": "eur",
  "provider": "manual",
  "donorKey": null,
  "displayName": "Pseudo",
  "anonymous": false,
  "createdAt": "2026-12-05T18:00:00.000Z"
}
```

`donorKey` sert uniquement à regrouper une même personne. Il n’est jamais envoyé au navigateur. Sans cette clé, ou si `anonymous` vaut `true`, le don reste une ligne distincte. Ne pas y placer d’e-mail, de nom civil ni de donnée bancaire.

## Ce que le site ne fait pas

Pas de compte à rebours, pas de lecteur de live, pas de suivi des rangs, pas de panneau d’administration, pas de fausse statistique et pas de donateur inventé.
