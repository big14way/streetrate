Street Rate tells a Nigerian paid in USDC what the money is worth at the rate they can actually sell at: on 10 Dec 2026 Coingecko's listed price said ₦1,367 per dollar and a Nigerian exchange in Coingecko's own data said ₦1,492.

# Street Rate

Built for Long Tail, the Coingecko API hackathon on Solana (Consumer Apps track).

## The problem

If you are paid in USDC or USDT in Nigeria, the naira figure a price feed gives you is not what you get when you sell. The listed price sits close to the official exchange rate (₦1,375 on the same day). Nigerian exchanges trade dollar stablecoins at their own rate, and the two drift apart:

| 10 Dec 2026 | Naira per dollar |
|---|---|
| Coingecko listed price (`/simple/price`, tether in NGN) | 1,367 |
| Luno USDT/NGN, from Coingecko exchange tickers | 1,492 |
| Gap | 9.1% |

Over the last 90 days the gap ran from 1.4% to 9.6%, about 3.2% on a typical day, and it has been widening since mid-November. On a $500 payment that is about ₦62,000 today. Anyone who quotes a naira price for their work, or checks what their wallet is worth, using the listed price gets the wrong number.

Both numbers are already in the Coingecko API. Street Rate puts them side by side and does the arithmetic.

## What it does

1. **Amount.** Type what you are being paid. You see the naira value at the listed price and at the exchange rate, and the difference.
2. **Wallet.** Paste a Solana address (nothing to connect or sign). It reads the balances on mainnet, prices every token, and shows the wallet in naira both ways. If a holding is a large share of its token's pool liquidity, it says so.
3. **Ask for naira.** Type a naira amount and your address. You get a Solana Pay request (QR code and link) for the USDC that really comes to that much. The page watches Solana and shows "Paid" only after it has read the transaction and seen that amount of USDC arrive.
4. **History.** Ninety days of the listed price against the exchange rate.
5. **Other currencies.** The same comparison for the 24 currencies where Coingecko lists a USDT pair on a local exchange. On 10 Dec 2026 the rupee (+9.3%), naira (+9.1%), Argentine peso (+7.6%) and hryvnia (+5.0%) were well off the listed price; most others were within 2%.

## Run it

Needs Node 20.9 or newer and a Coingecko API key.

```sh
git clone <this repo> && cd streetrate
npm install
cp .env.example .env      # then put your key in COINGECKO_API_KEY
npm run dev               # http://localhost:3000
```

Things to try:

- Change the amount at the top.
- Paste any Solana mainnet address into the wallet box, for example `vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg`.
- Put your own address under "Ask for naira" and scan the QR code with a Solana wallet.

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

- Coingecko's data has one Nigerian exchange with a naira pair (Luno). Quidax's own public ticker is shown beside it as a second opinion. It is not used in the rate.
- Coingecko has no per-exchange price history, so the exchange line on the 90-day chart is Quidax's daily close from its public API.

## Solana

- **Wallet read** (`lib/solana.ts`): SOL balance and every SPL and Token-2022 account for an address, over mainnet RPC.
- **Payment request**: a Solana Pay transfer request in USDC with a one-time reference key, built in the browser.
- **Payment check** (`/api/payment`): finds the transaction that carries the reference key, reads it, and compares the USDC that reached the recipient with the amount asked for.

The app never holds funds or keys.

## Limits

- The naira rate rests on one exchange inside Coingecko's data. If Luno's quote is stale or missing, the page shows no exchange rate rather than guessing.
- The exchange rate is a traded price. What you receive also depends on the exchange's fees and on how you cash out.
- Tokens with no pool on Coingecko are left out of the wallet total, and the page says how many.
- The default public Solana RPC is rate limited. Set `SOLANA_RPC_URL` to your own for heavy use.

Data by [Coingecko API](https://www.coingecko.com/en/api).
