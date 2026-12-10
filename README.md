Street Rate tells a Nigerian paid in USDC what the money is worth at the rate they can actually sell at: on 10 Dec 2026 Coingecko's listed price said ₦1,367 per dollar and a Nigerian exchange in Coingecko's own data said ₦1,492.

# Street Rate

**Try it: https://streetratehq.vercel.app** (no sign-up, nothing to connect)

**Demo video (2:25): https://youtu.be/-3Lb-I-SrXc**

Built for Long Tail, the Coingecko API hackathon on Solana (Consumer Apps track). New project: the first commit is from 10 Dec 2026.

Most wallet apps and naira checkouts convert at the listed price. Street Rate converts at what a Nigerian exchange is quoting right now, shows both numbers, and says where each one came from.

![The top of the page: the listed price and the exchange rate side by side](docs/screenshots/hero.jpg)

## The problem

If you are paid in USDC or USDT in Nigeria, the naira figure a price feed gives you is not what you get when you sell. Nigerian exchanges trade dollar stablecoins at their own rate, and it drifts away from the listed price:

| 10 Dec 2026 | Naira per dollar |
|---|---|
| Coingecko listed price (`/simple/price`, tether in NGN) | 1,367 |
| Luno USDT/NGN, from Coingecko exchange tickers | 1,492 |
| Gap | 9.1% |

Over the 90 days to 10 Dec 2026 the gap ran from about 1.4% to about 9.4%, about 3.2% on a typical day, and it has been widening since mid-November (the page shows the live figures). On a $500 payment that is about ₦62,000 today. Anyone who quotes a naira price for their work, or checks what their wallet is worth, using the listed price gets the wrong number.

This is how the builder found it: in the week before 10 Dec 2026 he sold USDT on Bybit P2P at ₦1,421 per dollar, while the listed price that week stayed between ₦1,355 and ₦1,363. The sale is his own account and there is no receipt in this repo; the listed price for that week can be checked at `/api/history?currency=NGN`.

Both numbers are already in the Coingecko API. Street Rate puts them side by side and does the arithmetic.

## What it does

1. **Request.** Type a naira amount and your Solana address. You get a Solana Pay request (QR code and link) for the USDC that really comes to that much. The page watches Solana and shows "Paid" only after it has read the transaction and seen that amount of USDC arrive.
2. **Wallet.** Paste a Solana address (nothing to connect or sign). It reads the balances on mainnet, prices every token, and shows the wallet in naira both ways. If a holding is a large share of its token's pool liquidity, it says so.
3. **History.** Ninety days of the listed price against the exchange rate.
4. **Calculator.** Type what you are being paid and pick a currency. You see the value at the listed price, the value at the exchange rate, and the difference.
5. **Currencies.** The same comparison for the 24 currencies where Coingecko lists a USDT pair on a local exchange. On 10 Dec 2026 the naira (+9.1%), rupee (+8.8%), Argentine peso (+7.8%) and hryvnia (+4.9%) were well above the listed price and the Czech koruna was below it (−4.4%, one exchange); most others were within 2%.
6. **Sources.** The page prints live responses from its own endpoints and names the Coingecko endpoint behind each number.

| | |
|---|---|
| ![Payment request and wallet check](docs/screenshots/tools.jpg) | ![Rate calculator](docs/screenshots/calculator.jpg) |
| Request and wallet | Calculator |

![The board of listed price against exchange rate for every currency](docs/screenshots/board.jpg)

## Try it (no key, no wallet, about two minutes)

Open https://streetratehq.vercel.app.

1. Read the headline. You see two naira prices for one dollar: "Listed at" (Coingecko's price) and "Sells for" (a Nigerian exchange, from Coingecko's exchange tickers), a few percent apart.
2. In the card "See a wallet in naira", press "Try an example wallet". After a few seconds you see each token the wallet holds and two totals: what wallet apps show, and what it sells for.
3. In the card "Ask for naira, get paid in USDC", leave ₦150,000, paste any Solana address (the example wallet is `vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg`) and press "Make request". You see a QR code, a `solana:` link and a USDC amount of about 100, with the label "Awaiting payment".
4. In the calculator, change the currency to INR. You see the same kind of gap for the rupee.
5. Or from a terminal, with nothing installed but curl:

```sh
curl -s "https://streetratehq.vercel.app/api/rates?currency=NGN"
# You see the numbers behind the headline, for example:
# {"currency":"NGN","headline":1367.1,"street":1494.38,"gapPct":9.31,"quotes":[{"exchange":"Luno","source":"coingecko",...},...]}

curl -s "https://streetratehq.vercel.app/api/wallet?address=vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg&currency=NGN"
# You see the wallet's holdings read from Solana mainnet, each with a price from Coingecko, and totalUsd.
```

## Run it locally

Needs Node 20.9 or newer and a Coingecko Pro API key (the hackathon's Analyst key works). The code calls `pro-api.coingecko.com`, so a free Demo key will not work. Without a key the page loads and every Coingecko route answers "COINGECKO_API_KEY is not set"; use the live site instead.

```sh
git clone https://github.com/big14way/streetrate.git && cd streetrate
npm install
cp .env.example .env      # then put your key in COINGECKO_API_KEY
npm run dev               # http://localhost:3000
```

Things to try:

- Press "Try an example wallet" in the wallet card, or paste any Solana mainnet address.
- Put your own address in the request card, press "Make request" and scan the QR code with a Solana wallet.
- Change the amount and the currency in the calculator.


To rebuild the list of local exchanges from Coingecko's ticker data:

```sh
node --env-file=.env scripts/scan-exchanges.mjs
```

## How Coingecko API is used

The key stays on the server (`lib/coingecko.ts`); the browser only calls this app's own `/api` routes.

| Endpoint | What it gives the product |
|---|---|
| `/simple/price?ids=tether&vs_currencies=…` | The listed price of a dollar stablecoin in each local currency |
| `/exchanges/{id}/tickers?coin_ids=tether` | What each local exchange quotes for USDT in its own currency, with volume. The exchange rate is the volume-weighted average of these |
| `/coins/tether/tickers` | Used by `scripts/scan-exchanges.mjs` to find which exchanges quote USDT in which local currency (12,000 tickers scanned, 24 currencies found) |
| `/coins/tether/market_chart?vs_currency=ngn&days=90` | Ninety days of the listed price |
| `/onchain/networks/solana/tokens/multi/{addresses}` | Price, name and total pool liquidity for every token in a wallet |
| `/simple/supported_vs_currencies` | Which currencies have a listed price to compare against |

Without these the product has nothing to show: the headline number, the exchange number, the wallet value and the history all come from them.

### What does not come from Coingecko

Stated on the page next to each number:

- Coingecko's data has one Nigerian exchange with a naira pair (Luno). Quidax's public ticker and Bybit's P2P listings (the middle of the ten best offers to buy USDT) are shown beside it as second opinions. They are not used in the rate.
- Coingecko has no per-exchange price history, so the exchange line on the 90-day chart is Quidax's daily close from its public API.

## How Solana is used

- **Wallet read** (`lib/solana.ts`): SOL balance and every SPL and Token-2022 account for an address, over mainnet RPC.
- **Payment request**: a Solana Pay transfer request in USDC with a one-time reference key, built in the browser.
- **Payment check** (`/api/payment`): finds the transaction that carries the reference key, reads it, and compares the USDC that reached the recipient with the amount asked for.

The app never holds funds or keys.

## What ran where

| Claim | Where it ran | How to check |
|---|---|---|
| Listed price and exchange rate, live | Coingecko Pro API, from the deployed site | `GET /api/rates?currency=NGN` on the live site |
| 24 currencies compared | Coingecko Pro API | `GET /api/world` on the live site; `data/local-exchanges.json` is the scan result |
| 90 days of the gap | Coingecko market chart and Quidax daily closes | `GET /api/history?currency=NGN` |
| Wallet read and pricing | Solana mainnet RPC and Coingecko onchain data | `GET /api/wallet?address=vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg&currency=NGN` |
| Payment check reads the real amount | Solana mainnet | The check was run against an existing mainnet transfer of 14.31 USDC to the example wallet ([Solana Explorer](https://explorer.solana.com/tx/4Nffj4YCfYEa4DY6zZ6gGu19EHiKzTXriTMsVL6f29Fz7EewTZgtsfTBfbCvzs8cLZTNe4Ws89j15CpNztsC387q), [Solscan](https://solscan.io/tx/4Nffj4YCfYEa4DY6zZ6gGu19EHiKzTXriTMsVL6f29Fz7EewTZgtsfTBfbCvzs8cLZTNe4Ws89j15CpNztsC387q)), using one of its account keys as the reference: asking for 14.31 gives `enough: true`, asking for 19.31 gives `enough: false`. On 10 Dec 2026 this call returned it: `/api/payment?reference=9jrTvdU2Am3UmgSAX8EKS9wwrSufkWRbZzEukDogqpQg&recipient=vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg&amount=14.31` |

### Not done

- No request made by Street Rate itself has been paid from a wallet yet. The request link follows the Solana Pay transfer format and the check works on a real transfer, but the two have not been run together with real money.
- No Solana Action or Blink.
- No automated tests.
- No users other than the builder.

## How this meets the brief

| The track asks for | Where |
|---|---|
| A link to your live app | https://streetratehq.vercel.app |
| A demo video of up to 3 minutes | https://youtu.be/-3Lb-I-SrXc (2:25, recorded on the live product, AI-voice narration) |
| Setup steps and an `.env.example` | "Run it locally" above; `.env.example` |
| "How Coingecko API is used" | Section above |
| "How Solana is used" | Section above |
| Two to four screenshots | Four, in this README (`docs/screenshots`) |
| Coingecko data attributed wherever it is shown | The line "Data by Coingecko API", with a link, is in the hero, on the moving strip (tablet width and up), on each card, calculator, board and sources panel that shows Coingecko data, and in the footer; numbers from elsewhere are labelled "not Coingecko" |
| Built during the hackathon | First commit 10 Dec 2026; nothing reused from an earlier project |
| Coingecko data is a core part of the product | Both headline numbers, the currency board, the wallet prices and the listed history come from it |
| Uses Solana | Reads wallets on mainnet, makes Solana Pay requests in USDC, checks payments on chain |
| No API keys committed | The key is read from the environment on the server only (`lib/coingecko.ts`); `.env` is git-ignored |

## Limits

- The naira rate rests on one exchange inside Coingecko's data. If Luno's quote is stale or missing, the page shows no exchange rate rather than guessing.
- The exchange rate is a traded price. What you receive also depends on the exchange's fees and on how you cash out.
- Tokens with no pool on Coingecko are left out of the wallet total, and the page says how many.
- Solana reads use two public RPC endpoints with a retry. They are rate limited, so set `SOLANA_RPC_URL` to your own for heavy use.
- Figures are cached. They are normally under two minutes old. After a quiet spell the first visitor can be shown one up to 30 minutes old while a fresh one loads, and two routes can briefly disagree by a fraction of a percent.
- The Bybit P2P quote is slow to load, so it can be missing for the first minute after a quiet spell.

## Credits

- Data by [Coingecko API](https://www.coingecko.com/en/api).
- Globe land outlines: Natural Earth (public domain), through the `world-atlas` package.
- Fonts: Mona Sans and Martian Mono (SIL Open Font License). Icons: Lucide (ISC).
