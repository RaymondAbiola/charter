# Charter

**Managers rent your liquidity. You are owed what passive would have earned, plus rent.**

[Watch the demo video](https://www.youtube.com/watch?v=2NDS-oeEyiU) · [Live app](https://charter-lease.vercel.app) · [Slide deck](https://charter-lease.vercel.app/deck) · [Security reviews](docs/security-reviews.md)

Charter is a Uniswap v4 hook that turns active liquidity management into a lease. Depositor capital sits in a real full-range position by default. A manager who wants to run some of it bids rent, posts a bond and takes a slice of that capital to place wherever they like in the same pool. Whatever the market does, the manager owes depositors what that capital would have earned had it stayed passive, plus the rent they bid. The hook checks every lease inside every swap and closes any that can no longer pay, as soon as the price that sank it has held through a block open to arbitrage. A pushed price that does not survive that block closes nothing.

Depositors get the passive return without having to judge who is skilled. Managers get capital without having to raise it, and keep everything they earn above the benchmark. The bond, not the depositor, carries the manager's risk.

Replayed block by block through Charter's rules, three real mainnet vaults that cost their depositors 12 to 14 points against a passive LP would instead have cost their managers 3.7 to 4.2% of the capital from their bonds, closing them out within six months. No shortfall outran a bond.

### Do not take our word for it

Every claim here can be checked in a few minutes. Only the last-but-one row needs a wallet and a little test ETH:

| To check | Do this |
| --- | --- |
| You want to see it first | Watch the [demo video](https://www.youtube.com/watch?v=2NDS-oeEyiU), a live walkthrough of the app, a real liquidation and the evidence |
| The deployment is real | Open the [hook on Uniscan](https://sepolia.uniscan.xyz/address/0x705e45579705A7E47e274B9255039Fb6189de0C0#code). The hook and its four libraries are verified, with the source |
| The vault is live | Open the [app](https://charter-lease.vercel.app). Overview reads the vault at a single block, and the Logbook lists every event with its transaction. A liquidation, if one has happened, shows there |
| The tests pass | `git clone --recursive https://github.com/RaymondAbiola/charter && cd charter && forge test` |
| The replay reproduces | `python3 analysis/backtest.py` reproduces the replay figures below from the cached archive samples, with no network |
| The mechanism works | See the [takeover and liquidation already run on this pool](#a-takeover-and-a-liquidation-on-this-pool), or [move the price yourself](#move-the-price-yourself) and watch a lease close inside a swap |
| The reviews are real | Every finding, its fix and its test are in [`docs/security-reviews.md`](docs/security-reviews.md) |

Facts at a glance:

| | |
| --- | --- |
| Demo video | [Watch it on YouTube](https://www.youtube.com/watch?v=2NDS-oeEyiU) |
| Live app | [charter-lease.vercel.app](https://charter-lease.vercel.app), reading and writing the deployed contracts. [Slide deck](https://charter-lease.vercel.app/deck) |
| Theme | UHI-11, Active Management and Curated Liquidity |
| Partners | **Unichain**: the hook is deployed and live on Unichain Sepolia. **No other partner integrations** |
| Network | Unichain Sepolia, hook [`0x705e45579705A7E47e274B9255039Fb6189de0C0`](https://sepolia.uniscan.xyz/address/0x705e45579705A7E47e274B9255039Fb6189de0C0), verified |
| Contracts | One hook plus four delegatecall libraries, every one under the 24 KB limit |
| Tests | 142 tests, including 5 invariants, 9 attack scenarios and a twin-pool benchmark; 98.7% line coverage |
| Security | No paid audit. Four security reviews; every finding, its fix or stated limit, and its test in [`docs/security-reviews.md`](docs/security-reviews.md) |
| Frontend | Next.js app wired to the live contracts, with read-only and fork-based browser tests ([`frontend/`](frontend/)) |
| Evidence | A study of four real mainnet vaults that sets the design, and a block-level replay of the same vaults as Charter leases ([`analysis/`](analysis/)) |

---

## Why

We measured four managed liquidity vaults on mainnet Uniswap v3 USDC/WETH over about a year and a half each, sampled daily from archive state ([`analysis/`](analysis/)). Each is compared with a passive full-range position in the same pool.

| Vault | Return vs passive | Market-making skill vs passive |
| --- | --- | --- |
| Charm Alpha Vault | -12.7% | -2.5% |
| G-UNI (Arrakis V1) | -14.4% | -1.2% |
| `0x381e` | -14.1% | -2.4% |
| `0x5763` | +12.5% | -1.6% |

Three findings shaped Charter:

1. **Depositors lost to a risk they never chose.** In three of the four vaults, depositors ended 12.7 to 14.4 points behind a passive LP, in a falling market and in a rising one. The fourth was ahead only because it ended up holding mostly USDC through a crash.
2. **The losses were not about market-making skill.** Fees minus loss-versus-rebalancing, with the ETH price taken out, was within 2.5 points of passive for all four. The damage came from the price exposure created by the shape of the range.
3. **Skill cannot be measured reliably enough to pay on.** Scored hourly over the same 60 days, two vaults were both about +0.2% against passive. Scored weekly, the sign flips. A fee or a firing rule tied to measured performance pays for luck.

So Charter does not try to measure managers. It transfers the risk to them. A manager who takes a range takes its price exposure, its inventory risk and its gains, and owes depositors a benchmark set by full-range capital, which their choice of range cannot shrink.

### The same four vaults, replayed as Charter leases

We replayed each vault's actual holdings as one Charter lease under the hook's settlement rules. The manager runs the vault's real positions with the depositors' capital, owes the full-range result plus rent, and posts the minimum 5% bond, in WETH as the hook requires on these pools. The daily samples show only the day a lease fails, so each failure was narrowed to the exact block from archive state ([`analysis/backtest.py`](analysis/backtest.py)).

A lease closed in time leaves depositors at passive by construction. What the replay tests is whether the bond is enough to close it in time, and what the managers would have paid instead.

| Vault | Depositors, as they were | Depositors, as a Charter lease | Lease closed | Manager's loss |
| --- | --- | --- | --- | --- |
| Charm Alpha Vault | -12.3% | Passive | Day 103 | 3.9% of the capital |
| G-UNI (Arrakis V1) | -14.1% | Passive | Day 118 | 3.7% |
| `0x381e` | -14.1% | Passive | Day 169 | 4.2% |
| `0x5763` | +12.9% | Passive | Day 41 | 4.0% |

Returns are against passive, at 0% rent. The first column uses Charter's benchmark, which leaves fees uninvested, so it differs from the study table by up to 0.4 points. At 5% rent, depositors would have ended 0.6 to 2.1 points ahead of passive.

- **The bond covered every shortfall.** Across all 24 cases tested, six settings for each of the four vaults (bonds of 5, 10 and 20%, rent of 0 and 5%), no depositor capital was left uncovered. Checked once a day instead, the same leases would have left up to 2.65% uncovered. Checking every block is what makes the bond enough, and closing a block or two later, when the hook's anchors catch up with a crash, still left nothing uncovered.
- **The losing ranges would not have lasted.** To keep running through the whole period, Charm's manager would have needed a bond of 36% of the capital, G-UNI's 63% and `0x381e`'s 15%. Under Charter, the cost of those ranges falls on whoever chose them.
- **Depositors give up the lucky upside too.** `0x5763` ended ahead by holding mostly USDC through the crash. As a Charter lease with a 20% bond, it is never liquidated and the manager ends 19.8% of the capital ahead while depositors get passive. With the minimum 5% bond, it was closed on day 41, before the gain came. Charter trades the upside of a lucky range for protection from an unlucky one.

This models the hook rather than running it. Passive fees come from the pool's full-range fee growth instead of Charter's in-pool estimator, and the manager follows the vault's real strategy without topping up the bond. Only the days a lease failed were searched block by block, so a breach that recovered within a day is missed. The hook would have closed that lease earlier.

### The open problem this answers

Charter applies the idea behind the auction-managed AMM ([Adams, Moallemi, Reynolds and Robinson, 2024](https://arxiv.org/abs/2403.03367)) to concentrated liquidity. In am-AMM, an onchain auction sells the right to manage a constant-product pool, and the manager pays rent to LPs. The paper's closing section ([page 13 of v4](https://arxiv.org/pdf/2403.03367v4)) leaves extending the design

> "particularly to concentrated liquidity AMMs, in which different liquidity providers may have different returns during the same period and may go in or out of range as a result of price changes"

as "left for future work."

Charter's answer is to stop asking what the manager's liquidity earned and instead fix what every depositor is owed: the full-range passive return, which is the same for everyone. The manager's concentrated position can go in and out of range freely, because what is owed is defined by full-range capital, not by where the manager puts it.

Charter joins the two lines of work above. Managed vaults already run concentrated liquidity, and am-AMM already auctions the management job for rent. Neither has both, with the manager carrying the risk:

| | Who runs the liquidity | How they get the job | Who carries the risk of the range | Concentrated liquidity |
| --- | --- | --- | --- | --- |
| Managed vaults (Charm, Arrakis) | A fixed team or strategy | It is their vault | Depositors | Yes |
| am-AMM (the paper) | The auction winner | Highest rent bid | No range to choose: everything is full range | No, left for future work |
| **Charter** | The auction winner | Highest rent bid, compared in total | **The manager, through the bond** | **Yes** |

---

## How it works

```mermaid
flowchart LR
    D[Depositors] -- tokens --> V[Charter vault]
    V -- shares --> D
    V --> P[Passive full-range position]
    V -- leased units --> L1["Lease slot, the manager's range"]
    M[Manager] -- rent bid and bond --> L1
    S[Every swap] --> H{afterSwap}
    H -- accrue passive debt --> V
    H -- check each lease --> L1
    L1 -- "underwater at spot and at both clamped prices, closed" --> V
```

**Depositors** call `deposit` and receive Charter LP shares, an ERC-20 claim on a slice of everything the vault owns. That covers the passive position, every leased unit owed back, unpaid fee debt and rent due. `withdraw` pays out that slice. If the passive position is too small to pay a withdrawal, the hook recalls capital from the lease paying the least rent.

**Managers** call `openLease` on an empty slot. Each lease, up to four at once, sets how many units it takes, a rent rate per year and a bond in token1, and the manager chooses any range. The hook moves those units out of the passive position, converts them and places the manager's position. From then on the lease owes three things:

- **The units themselves**, valued at full range at the current price. This is what the capital would be worth had it never moved.
- **The fees those units would have earned at full range**, tracked per unit by a passive fee accumulator that the hook updates in every swap.
- **Rent**, accruing every second on the units' value, charged from the bond.

The manager keeps everything the range earns beyond that. They can `rebalance` to a new range, `topUpBond`, or `exitLease`, which settles the books and returns any surplus to them.

**Anyone** can take over a slot. `bid` offers more rent a year in total, rate times units, and escrows a new bond. After a five-minute delay, anyone can call `activate` in a block where the price has barely moved, which settles the incumbent and opens the new lease. Rent is set by competition between managers, not by governance.

### Inside every swap

`beforeSwap` records the block's opening price on the block's first swap, snapshots the pool's fee growth in transient storage, and pins the fee at 0.30%.

`afterSwap` does two things.

1. **It accrues what passive capital earned in this swap.** If the vault's capital all sat at full range, its share of the fee is known exactly. Once some of it is leased, the manager's concentrated liquidity takes fee share from everyone in the pool, so the hook prices the counterfactual: the fee those units would have earned had the leased capital stayed at full range. That is the debt.
2. **It checks every lease.** If a lease's held value, plus its bond, less its unpaid rent, falls below what it owes plus a 1% margin, at spot and at spot clamped near the opening prices of this block and the swap block before it, the hook closes it before the swap returns. A crash bigger than the clamp is caught once both opening prices have caught up, a block or two later. The close only removes liquidity, never swaps, and settles at the clamped price. Any surplus goes to the manager as ERC-6909 claims and any shortfall comes from the bond. Anything the bond cannot cover is recorded on chain as `uncovered`, not hidden.

A full check of every lease on every swap would be expensive, so each healthy check arms a **guard**. The lease's spare equity is split into a tick band, a time horizon and a fee budget, sized so the lease stays healthy while all three hold. While they do, a swap only compares the price, the clock and the fee counters against the guard. Leaving any of them forces a full check, which re-arms the guard. A fuzz test confirms that anywhere inside the band, `liquidate` reverts with `Healthy`.

---

## The hard parts

### What does "passive" mean when the manager is in the same pool?

This is where a naive design breaks. If the debt were simply the pool's real fee growth per unit of full-range liquidity, a manager could concentrate tightly around the price. That takes fee share from the passive position and shrinks the very benchmark they owe. The manager would be paying their debt with the depositors' own diluted fees.

Charter prices the counterfactual instead. Each swap's LP fee is divided over the liquidity that would have been there had the managed liquidity stayed full range: everyone else, plus all the depositors' units. Managed liquidity that was in range during the swap is weighted by how much of the swap's price path its range covered.

The exact counterfactual depends on how traders would have behaved in a different pool, so no onchain number can be exact. What we can do is bound it. [`test/Twin.t.sol`](test/Twin.t.sol) runs identical swaps through the Charter pool and a hookless twin where the capital really stayed passive, with arbitrage pulling both to the same outside price.

| Manager's share of active liquidity | Flow | Pool's real passive fees (floor) vs truth | Charter's debt (ceiling) vs truth |
| --- | --- | --- | --- |
| 2.1% | retail | -1.86% | +0.11% |
| 2.1% | balanced | -1.18% | +1.56% |
| 2.1% | arbitrage | -0.08% | +2.99% |
| 7.9% | balanced | -3.57% | +5.89% |
| 24.7% | balanced | -10.32% | +22.57% |

The figures are errors in the fee part of the debt only; the principal owed is exact. Using the pool's real fees would undercharge the manager, and the shortfall would come out of depositors. Charter's estimate errs the other way: at a 2.1% share it charged the manager between 0.11% and 2.99% more fee than the truth, and in none of these runs less. It can undercharge slightly: over more than 2,000 random flows and lease sizes the worst was 0.27% of the fee, and a fuzz test fails if it ever falls more than 0.5% short, or if the pool's real fees exceed the truth by more than 1%. The error grows with the manager's share, so Charter **caps managed liquidity at 5% of the pool's active liquidity**, counting every lease as in range. The cap protects both sides: it keeps the small undercharge, which depositors would bear, and the larger overcharge, which the manager bears, both within a few percent.

The cap also limits how much capital Charter can lease. A concentrated range holds more liquidity per dollar, so the narrower the range, the less capital fits under 5%. On the two mainnet USDC/WETH pools, for all leases together:

| Manager's range | Liquidity per dollar vs full range | Leasable capital, 0.05% pool | Leasable capital, 0.30% pool |
| --- | --- | --- | --- |
| ±5% | 41.5x | $129k | $231k |
| ±10% | 21.5x | $250k | $445k |
| ±25% | 9.5x | $566k | $1.0M |
| ±50% | 5.4x | $984k | $1.8M |

Read at block 26,516,097 (November 2026, ETH at $1,645), from each pool's active liquidity. Deposits beyond that stay passive. The cap is a deploy parameter: a higher one leases more and widens the estimate's error, which the twin table shows growing mostly against the manager.

### Liquidating inside a swap, with no oracle

The only price Charter trusts is the pool's own, and the pool's price can be pushed within a block. Two rules make a push unprofitable:

- **A push cannot close a lease.** Rent, withdrawals and liquidations are valued at spot, clamped so that its square root stays within 1% of the block's opening value, about 2% in price. Before a block's first swap there is nothing to clamp to, so the first transactions of a block see spot. A lease is closed only when it fails at spot, at that clamped price, and at spot clamped the same way to the opening price of the swap block before. A push inside one block cannot evict a healthy lease or hand its slot to a rival, and neither can a push carried into the next block and acted on first thing: the price that block opened at was never open to arbitrage for a whole block. A real crash closes the lease once both opening prices have caught up. Replayed block by block on the four mainnet vaults, that wait left nothing uncovered; in a synthetic crash falling 2.3% every block, it left under 1% of the bond uncovered.
- **Debt is valued at the same clamped price as the holdings.** An early version took the debt's token mix at spot, which let a push inflate the debt and move bond to depositors. Testing caught it before deployment.

Eight attack tests in [`test/Attacks.t.sol`](test/Attacks.t.sol) judge each attack by the attacker's own profit at a fixed reference price, or by whether it closes a healthy lease, and every one fails:

| Attack | Result |
| --- | --- |
| Manager wash-trades through their own range to farm fees | Loses: the fees paid go to other LPs and into the debt |
| Large depositor pushes the price to force a liquidation, then pushes back | Nothing closes, because the lease is healthy at the clamped price; the push only costs fees |
| Rival pushes the price to evict a healthy lease and take its slot | Fails: the lease is still open after the push and after the push back |
| Large depositor pushes in one block, then liquidates first thing in the next | Fails: the previous block's opening price still anchors the check |
| Manager pushes the price so their capital looks cheaper when rent is charged | Saving stays under 3% of the rent, and the push costs more |
| Depositor pushes the price before withdrawing while a lease owes fee debt | Worse off than withdrawing honestly |
| Outsider sandwiches a manager's rebalance | Depositors keep what they are owed; the sandwich loses |
| Price games around a deposit while leases are open | Attacker loses; existing depositors are not diluted |

A ninth, sandwiching a forced liquidation, lives in [`test/Liquidation.t.sol`](test/Liquidation.t.sol): it closes nothing and also loses. A security review found the block-boundary push; it is fixed and its test is the eighth above.

### Exact rent

Rent accrues every second on the leased units' value and is collected lazily, whenever a lease is touched. Lazy collection usually leaks to rounding: early versions let a manager erase rent entirely by touching the lease every block, then overcharged by 8% after the first fix. Charter carries an exact remainder (`rentCarry`, in value × rate × seconds), so collecting every block equals collecting once, to within one wei. A test checks exactly that.

### An auction that cannot be gamed cheaply

A bid must pay at least 5% more rent a year in total, rate times units, than both the current lease and any pending bid. Rent must be above zero and at most 100% a year. A security review found that an earlier version compared rates alone: a dust-sized bid at a 5% higher rate could take over a large lease, and dust leases at the highest rate could lock every slot. Comparing rent in total fixes both, and [`test/Auction.t.sol`](test/Auction.t.sol) checks each case. A later review found that a winning bidder could take the slot and leave at once, evicting the manager for a few seconds of rent. A lease now pays rent for at least seven days: leaving earlier takes the rest of that rent from the bond. A ready bid stays open for a day before its bidder can cancel it, so anyone can hold a bidder to its offer, and a small price move between bid and takeover no longer voids a bid posted at the minimum bond. The last review found that a bid could win on size and then shrink at takeover if its bidder withdrew the capital it needed; such a bid is now voided and refunded instead of opened smaller. The bond is escrowed, and an outbid bidder is refunded at once. Activation waits five minutes, and must happen in a block where the price has barely moved, so a takeover cannot be timed against a push. At activation the hook re-checks the bid against whoever holds the slot now. A pre-deploy review caught a bug here: a stale 6% bid placed against a 5% lease could displace a newer 10% lease. The fix and its regression test are in [`test/Auction.t.sol`](test/Auction.t.sol). A dust swap in every block cannot stall activation either.

### Deposits and withdrawals while capital is out

Shares price everything the vault owns, including receivables. Before any deposit or withdrawal, every lease's rent is collected and its fee debt paid from what it holds, which leaves the manager's equity unchanged. A withdrawal is paid by value from idle tokens and passive liquidity. If passive is short, the hook first recalls capital: it shrinks or closes the lease paying the least rent and settles the slice at exactly what those units owe. The manager's equity is unchanged by a recall. If the price has been pushed, the recalled capital is not re-added at spot; it waits idle and pays the withdrawal by value.

### Fitting under 24 KB

The hook owns every position, so the flows had to run in its context. They live in four external libraries called by delegatecall: `VaultLogic`, `LeaseLogic`, `RiskLogic` and `ViewLogic`. The hook stays the only owner and the only caller the PoolManager sees, and the frontend reads a single address.

| Contract | Runtime size |
| --- | --- |
| `Charter` (hook and LP token) | 22,058 B |
| `LeaseLogic` | 17,163 B |
| `RiskLogic` | 7,604 B |
| `ViewLogic` | 6,324 B |
| `VaultLogic` | 6,041 B |

---

## Gas

Measured by [`test/Gas.t.sol`](test/Gas.t.sol) through the test router, with every contract and library the swap touches cooled first, as in a fresh transaction. The figures exclude the 21,000 base cost. The hookless pool has the same tokens, fee and liquidity.

| Pool state | Swap gas | Over a hookless pool |
| --- | --- | --- |
| No hook | 73,171 | |
| Charter, no leases | 101,357 | +28,186 |
| Charter, 1 lease, guard holding | 147,861 | +74,690 |
| 2 leases, guards holding | 159,727 | +86,556 |
| 3 leases, guards holding | 171,593 | +98,422 |
| 4 leases, guards holding | 183,650 | +110,479 |
| 1 lease, full check | 209,595 | |
| 4 leases, full check | 430,914 | |

The guarded path is the normal one: each extra lease adds about 12,000 gas. A full check happens when a lease's guard expires, after at most a day, or when price or fees leave its budget, and it re-arms the guard for the swaps that follow. With no leases open, Charter adds about 28,000 gas to a swap. These are first swaps of a block, which also record the opening price.

---

## Security and testing

```bash
forge test                                  # 142 tests
forge test --match-path test/Gas.t.sol -vv  # the gas table above
forge test --match-path test/Twin.t.sol -vv # the twin-pool table above
forge coverage --ir-minimum --report summary --no-match-coverage "(^test|^script|^lib/)"
```

[GitHub Actions](.github/workflows/ci.yml) runs the build with contract sizes, every test and coverage on each push, along with the frontend's lint, type check, unit tests and build.

- **Invariants** ([`test/invariant/`](test/invariant/)): four actors take 17 kinds of action, 128 calls deep: targeted bids at occupied slots, price pushes of up to 2,000e18 against 4,000e18 of pool liquidity, dust leases and dust bids at rents up to 100% a year, and leases on ranges away from the price, alongside deposits, withdrawals, swaps, takeovers, exits and liquidations. After every call, five properties must hold:
  1. the PoolManager claims the hook holds equal its books
  2. vault totals equal the sum over leases
  3. every Uniswap position's liquidity equals what the books say
  4. share supply adds up
  5. **no swap ever reverts**

  The hook runs inside every swap, so a revert would freeze the pool. That is the property we care about most. CI runs 64 sequences on every push. A 500-sequence run, 64,000 calls per property, also passed with every property holding and no swap reverting.
- **Attacks:** the nine above, each judged by the attacker's profit or by whether a healthy lease closes.
- **Twin pool:** the passive benchmark against a real counterfactual, plus a fuzz test of the bracket.
- **Guard soundness:** a fuzz test that a lease inside its armed band is never liquidatable.
- **Regressions:** the bugs found in review have tests that fail on the old code.
- **Coverage:** 98.7% of lines, 96.8% of statements, 99.3% of functions and 76.9% of branches across `src/`.
- **Security reviews:** no paid audit. Four security reviews, a peer review and three internal reviews each run from a clean context, found bugs in the auction, liquidation and withdrawal paths. Every finding, its fix or stated limit, and the test that proves the fix are in [`docs/security-reviews.md`](docs/security-reviews.md). The final round found no Critical or High issue.
- **Static analysis:** `slither . --filter-paths "lib/|test/|script/" --exclude-informational --exclude-optimization` reports 46 Low and Medium findings and no High. We reviewed each one. They are fields deliberately ignored from `getSlot0`, view functions that return a library call directly, locals that start at zero on purpose, intended comparisons with zero, ERC-6909 transfers (which revert rather than return false), state and events written after calls into the hook's own libraries or the PoolManager inside an unlock that cannot be re-entered, and intended timestamp checks. None is a bug.
- **No admin.** Charter has no owner, no upgrade path and no pause. Every parameter is immutable from deployment. Nobody can change the terms a depositor or manager signed up to, at the cost of having no emergency brake.

Identity never comes from a hook callback's `sender`, which inside a hook is the router, not the user. Deposits, leases and bids all go through Charter's own entry points, which use `msg.sender`, and depositor payouts go to the address the caller names.

---

## Hook permissions

| Callback | Why |
| --- | --- |
| `beforeInitialize` | Binds the hook to the one pool it was configured for, and rejects any other pool or a second initialization. |
| `beforeSwap` | Records the block's opening price, snapshots the pool's fee growth in transient storage, and returns the 0.30% fee as an override, so the fee the hook prices debt with is exactly the fee the pool charged. |
| `afterSwap` | Accrues the passive benchmark, then checks every lease and liquidates any that is underwater at spot and at spot clamped near the opening prices of this block and the swap block before. |

No callback changes a swap's amounts. A trader pays exactly what they would pay in a plain 0.30% pool.

## Parameters

| Parameter | Value | Why |
| --- | --- | --- |
| Lease slots | 4 | Each guarded lease adds about 12,000 gas per swap |
| Minimum bond | 5% of the leased value | First-loss capital ahead of depositors. A bigger bond widens the guard band and survives bigger moves; a single gap swap can still exceed it (see limits) |
| Maintenance margin | 1% of what is owed | Closes a lease while it still has equity, so the gap between spot and the settlement price is paid from the bond |
| Settlement clamp | 1% of the square-root price, about 2% in price | Bounds what a same-block push can do to any valuation; liquidation also clamps to the previous swap block's opening price, so a push held into the next block cannot close a lease |
| Share cap | 5% of active liquidity | Keeps the passive estimate within a few percent of the truth (see the twin-pool table); limits leasable capital to the amounts in the capacity table |
| Minimum raise | 5% of the higher yearly rent, rate times units | A bid must pay depositors more in total, so dust cannot displace a large lease |
| Rent | Above 0, at most 100% a year | Every lease pays something, and no rate is out of a rival's reach |
| Minimum term | 7 days of rent | Taking a slot and leaving at once costs a week of rent, so a bid cannot evict for free; depositor recalls are not charged it |
| Cancel grace | 1 day after a bid is ready | Anyone can activate a ready bid before its bidder can withdraw it |
| Takeover delay | 5 minutes | Gives the incumbent time to respond and stops timing a takeover against a push |
| Pool fee | 0.30% | |

---

## Live on Unichain Sepolia

All contracts, including the four libraries the hook calls, are verified on [Uniscan](https://sepolia.uniscan.xyz), [Blockscout](https://unichain-sepolia.blockscout.com) and [Sourcify](https://sourcify.dev). The pool is tWETH / tUSDC with a 0.30% fee and 60-tick spacing, opened at 3,000 tUSDC per tWETH. Both tokens are open-mint test tokens deployed for this pool.

| Contract | Address |
| --- | --- |
| Charter hook and LP token | [`0x705e45579705A7E47e274B9255039Fb6189de0C0`](https://sepolia.uniscan.xyz/address/0x705e45579705A7E47e274B9255039Fb6189de0C0) |
| tWETH (currency0, 18 decimals) | [`0x7645b4E446f1a6E9aB79376fC1c02EA029841B41`](https://sepolia.uniscan.xyz/address/0x7645b4E446f1a6E9aB79376fC1c02EA029841B41) |
| tUSDC (currency1, 6 decimals) | [`0x9A41E2dEdBD9c49FC7413077766cE81D5E3950F1`](https://sepolia.uniscan.xyz/address/0x9A41E2dEdBD9c49FC7413077766cE81D5E3950F1) |
| PoolSwapTest router | [`0xC526e4E249971de5b7E7F140470D17d7D11789F3`](https://sepolia.uniscan.xyz/address/0xC526e4E249971de5b7E7F140470D17d7D11789F3) |
| PoolModifyLiquidityTest router | [`0xAC24A8C6568289f9cCD388818C74c66cA5723866`](https://sepolia.uniscan.xyz/address/0xAC24A8C6568289f9cCD388818C74c66cA5723866) |
| Uniswap v4 PoolManager | [`0x00B036B58a818B1BC34d502D3fE730Db729e62AC`](https://sepolia.uniscan.xyz/address/0x00B036B58a818B1BC34d502D3fE730Db729e62AC) |
| `LeaseLogic` library | [`0x48977F721e1ba071254a91586905Ebe31E5020Bc`](https://sepolia.uniscan.xyz/address/0x48977F721e1ba071254a91586905Ebe31E5020Bc) |
| `RiskLogic` library | [`0xe08cBB3634cFDD2a6b47940e8487fa63a1838433`](https://sepolia.uniscan.xyz/address/0xe08cBB3634cFDD2a6b47940e8487fa63a1838433) |
| `VaultLogic` library | [`0x0BCD098945393abA8941EE45e404F4ED77fFDc63`](https://sepolia.uniscan.xyz/address/0x0BCD098945393abA8941EE45e404F4ED77fFDc63) |
| `ViewLogic` library | [`0x565fF801C1680290cD032Ab160a1A73578705c57`](https://sepolia.uniscan.xyz/address/0x565fF801C1680290cD032Ab160a1A73578705c57) |

Pool ID: `0x5e24d5e76ba48a4b6848d02c1c953903260580ba6893ae4bbc947c0026a1d2db`

At deployment, [`script/Seed.s.sol`](script/Seed.s.sol) set up the following:
- outside liquidity
- a deposit of about $329,000 in test tokens
- one lease of a third of that capital at 5% rent, with twice the minimum bond
- six swaps
- a competing 6% bid on the same slot

### A takeover and a liquidation on this pool

Both were then run on the live pool from the deployer wallet. Every figure below is read from the hook's events:

| Step | Transaction | What the chain recorded |
| --- | --- | --- |
| Takeover | [`0x1edb…d733`](https://sepolia.uniscan.xyz/tx/0x1edb718a2045231ef2455d90097b64943c8654297fe0b37bcd8c9c35aa84d733), `activate(0)` | The 5% lease ended level with passive: it owed 109,544.65 tUSDC and held 109,547.33, so no bond was used and its bond came back to the manager as claims. The 6% lease opened in its place |
| Liquidation | [`0x47fa…fa0d`](https://sepolia.uniscan.xyz/tx/0x47fa924a508caea9961fa6fd48aef5137ac4886605f685596ca16f0a8af5fa0d), a plain swap through the router | After the price was stepped down with `Move.s.sol`, the 6% lease owed 93,722.26 tUSDC and held 83,659.51. The hook closed it inside the swap. The bond paid the 10,062.75 gap, about 892 tUSDC of bond came back to the manager, and `uncovered()` stayed 0 |

Both leases belonged to one wallet, and the 6% bid was placed by the seed script, so this shows the mechanism rather than two competing managers. The bond left over, about 892 tUSDC, is close to the 1% margin (about 937 tUSDC): the lease closed while it still had bond, as designed.

### Use the app

The app at [charter-lease.vercel.app](https://charter-lease.vercel.app), built from [`frontend/`](frontend/), runs against these contracts. Connect a browser wallet with a little Unichain Sepolia ETH for gas, then mint test tokens with **Get test tokens** in the header. From there you can deposit, open a lease, bid, activate a takeover, rebalance, top up a bond, exit, redeem the claims an exit pays, and return idle capital to full range, and watch every number update from the chain. See [`frontend/README.md`](frontend/README.md).

### Move the price yourself

The test pool uses mock tokens and a dynamic-fee key, so Uniswap's interface does not route to it. From a clone of this repo, one command trades the pool to any price, given in tUSDC per tWETH. It mints whatever input the trade needs and prints each lease before and after:

```bash
forge script script/Move.s.sol --sig "run(uint256)" 3400 \
  --rpc-url https://unichain-sepolia-rpc.publicnode.com --broadcast --account <keystore> --sender <address>
```

A big jump in one block settles at the clamped price, so step the price over a few blocks to watch a lease fail the way it would in a real market.

Without the repo, trade through the deployed `PoolSwapTest` router directly. Selling 2 tWETH, which pushes the price down:

```bash
RPC=https://unichain-sepolia-rpc.publicnode.com
TWETH=0x7645b4E446f1a6E9aB79376fC1c02EA029841B41
TUSDC=0x9A41E2dEdBD9c49FC7413077766cE81D5E3950F1
HOOK=0x705e45579705A7E47e274B9255039Fb6189de0C0
ROUTER=0xC526e4E249971de5b7E7F140470D17d7D11789F3

cast send $TWETH "mint(address,uint256)" <your address> 10ether --rpc-url $RPC --account <keystore>
cast send $TWETH "approve(address,uint256)" $ROUTER $(cast max-uint) --rpc-url $RPC --account <keystore>
cast send $ROUTER \
  "swap((address,address,uint24,int24,address),(bool,int256,uint160),(bool,bool),bytes)" \
  "($TWETH,$TUSDC,8388608,60,$HOOK)" "(true,-2000000000000000000,4295128740)" "(false,false)" 0x \
  --rpc-url $RPC --account <keystore>
```

To push the price up, mint and approve tUSDC instead and send `(false,<negative tUSDC amount>,1461446703485210103287273052203988822378723970341)`. The hook runs inside each of these swaps. It accrues the passive debt and re-checks every lease, and if one is liquidated, the app's logbook shows it within seconds.

### Deploy your own

```bash
forge script script/Deploy.s.sol --rpc-url <rpc> --broadcast --account <keystore> --sender <address>
forge script script/Seed.s.sol   --rpc-url <rpc> --broadcast --account <keystore> --sender <address>
```

On Unichain Sepolia, `Deploy.s.sol` uses Uniswap's PoolManager. Elsewhere, unless `POOL_MANAGER` is set, it deploys a fresh one, which is how it runs on a local anvil chain. It also keeps tWETH as currency0, so bonds and values are in tUSDC. Both scripts write and read `deployments/<chainId>.json`.

---

## Honest limits

- **Rent depends on managers having an edge.** The study found market-making skill close to passive for all four vaults. If no manager can beat the benchmark, nobody bids, and Charter is simply a passive full-range vault. Depositors lose nothing against passive by finding out. Charter is the safe way to learn whether a manager is worth paying, not a promise that one is. The natural bidder is a market maker that hedges its range's price exposure elsewhere, on a centralised exchange for example, so its result against the debt is its fees minus loss-versus-rebalancing, above what full-range capital earns. Run hedged, the four studied vaults would have been 1.2 to 2.5 points behind that, so none of them would have paid rent and their depositors would simply have stayed passive. We have not shown a strategy that would bid.
- **A fast crash can outrun the bond.** A move far past a lease's range can leave a shortfall bigger than its bond by the time the lease closes, a block or two later. Depositors share it pro rata, because the vault simply holds less, so every share is worth slightly less. A lease can sit underwater for a block or two before it closes; in that window a withdrawal is charged its share of the shortfall the lease would book, and deposits wait, so leaving early does not dodge the loss. The shortfall is measured at the worse of spot and the clamped price, because in the block of a crash the clamp still hides it. A security review found that an earlier version let the first to leave escape it; [`test/Liquidation.t.sol`](test/Liquidation.t.sol) now checks that a depositor leaving in the crash block, or in the window after it, takes the same loss as one leaving after the close, to within 0.01%. The running total is public as `uncovered()`. A test shows it happening rather than pretending it cannot. The bond and the 1% margin absorb ordinary moves; how often a gap outruns them depends on the manager's range and on the market. In the block-level replay of the four mainnet vaults, it did not happen once.
- **The passive benchmark is an estimate.** It sits within a few percent of the truth on the fee part, at the capped share, and leans toward the depositor.
- **The share cap is checked when a lease is placed, rebalanced or taken over,** not as other LPs come and go. If outside liquidity leaves, a lease can end up above 5% until its next change. In the twin tests, a larger share pushed the estimate's error further toward overcharging the manager, not toward depositors: +5.89% at a 7.9% share and +22.57% at 24.7%. So the cost of a breach falls mainly on the manager. Placement itself can also be gamed: liquidity added and removed in the same transaction as `openLease` lets a lease start far above the cap. Twin runs at 47 to 70% of active liquidity overcharged the manager by 9% to 240% of the fee and never undercharged, so a manager who games the cap pays for it.
- **Settlement trusts recent opening prices.** A lease closes only when it fails near the opening prices of two consecutive swap blocks. Someone who controls the order of a whole block, such as a sequencer, could still hold a pushed price through it. Beyond that, Charter trusts the pool's price like any onchain LP position does, and has no external oracle.
- **Payouts arrive as PoolManager claims.** Exits, liquidations and refunded bids pay managers and bidders in ERC-6909 claims, which never fail inside a swap. A wallet turns them into tokens with `redeem`, after approving the hook for that claim; the app does both in one action.
- **Whoever orders the start of a block chooses its opening price.** Valuations are clamped near the opening price of the current block, and liquidations also near the previous one. A sequencer, or anyone who can place the first transactions of a block, can leave the price pushed at the end of one block and act first in the next, where rent, exits, withdrawals and the minimum bond see that price. Liquidation is protected by the second anchor; the rest is limited to what that ordering allows.
- **A bid that breaches the share cap can hold a slot for a day.** The cap is checked at takeover, not at bid time. A bid that cannot take over still has to be beaten on rent, and its bidder can cancel only after the one-day grace, then bid again. No funds are lost, but the auction for that slot can stall.
- **Depositors can recall capital from any lease.** A withdrawal larger than the passive capital shrinks the lease paying the least rent, and a holder large enough can withdraw and redeposit to do it on purpose. Recall is the depositors' right, so it is not charged the minimum term; the manager's equity is unchanged by it.
- **Anyone can initialize the pool.** The hook binds to the first pool created with its key, at whatever price that transaction sets. The deploy script initializes it in the same run.
- **No native ETH.** The pool uses ERC-20 tokens; a WETH wrapper would be a small addition.
- **A static-fee pool would work too.** Nothing in the design needs a dynamic fee; the hook only needs to know the fee. A static-fee deployment would be a small change to the pool key and the bind check.
- **Some upkeep needs a caller.** Swaps run every check, but four calls are left to anyone: `repassivate` puts capital freed by a liquidation or exit back at full range, `activate` settles a ready takeover, `collectRent` moves rent from the bond, and `liquidate` closes a lease whose bond rent has eaten while nobody trades. Until someone calls `repassivate`, freed capital sits idle and earns no fees. After a liquidation the freed capital is mostly one token, and full range takes both in equal value, so `repassivate` returns only what the scarcer token allows. On the live pool, after the liquidation above, 27.4 tWETH (about $82,000 at 3,000) stayed idle: still owned by depositors and counted in their shares, but earning no fees until the other token arrives, for example as rent. The app shows idle capital on its overview with a button that anyone can press to return it. A keeper could run all four; this build does not include one. A push ahead of a withdrawal cannot block it: at a pushed price the recalled capital waits idle instead of being re-added at spot, and the withdrawal is paid from it by value.
- **Partner integrations:** Unichain only, as the network the hook is deployed on. There are no other partner integrations: no oracle, keeper, bridge or partner contract.

## Prior art

| Design | How it differs |
| --- | --- |
| Managed vaults (Charm, Arrakis and others) | Depositors carry the manager's price exposure, and any fee is paid whatever the result. The study above measures what that cost. |
| am-AMM hooks (Maestro, AuctionPool, Turnstile and others) | Auction the right to manage the pool and pay LPs rent. In Maestro the manager even re-concentrates the liquidity, but the LPs still carry whatever that range does. Charter's manager carries it, against a debt set by passive capital. |
| Bonded-manager hooks (Touchstone, UHI-10) | The manager is billed from a bond when a move loses money against an outside market price, and depositors keep the market risk. Charter needs no outside price, and the manager takes on the market risk of their own range. |
| Scored curators (Proving Ground, UHI-7) | A curator's shadow strategy is scored to decide how much capital they may manage. Our study found such scores can flip sign with how often they are sampled, so Charter charges managers instead of scoring them. |
| Tranche hooks (STRATUM, Unistrata, TrancheGuard and others) | A junior tranche absorbs losses passively. Charter's first-loss capital is the bond of the party choosing the risk. |
| Leveraged LP hooks (BoostLP, ybAMM and others) | LPs borrow tokens to enlarge their own position, so the debt is in tokens. Charter's managers owe an LP-indexed benchmark, so depositors keep exposure to the pool's real return. |
| LP lending ([Panoptic](https://panoptic.xyz/docs/faq), [InfinityPools](https://blockworks.co/news/unlimited-leverage-dex-base), [Ammalgam](https://www.theblock.co/news/defi/2026-03-13-unified-lending-trading-defi-protocol-ammalgam-launches-mainnet-vaults-393308)) | Liquidity is lent out: option buyers borrow LP positions and stream a premium from fees, traders borrow concentrated liquidity for leverage, or the pool's own reserves are lent. Lenders get their liquidity back but keep the price exposure of what they lent. A Charter manager also borrows liquidity, but must keep it in the same pool and owes back what full-range capital would have earned there, so the price exposure of the range moves to the manager. |

We searched all 771 entries in the Atrium hook directory, as listed on December 1, 2026 and including this cohort's, by name and description, and read the full description of every close match. We did not find one in which a manager runs depositor capital and owes depositors the passive LP return. The closest are in the table above.

## Repository

| Path | Contents |
| --- | --- |
| [`src/Charter.sol`](src/Charter.sol) | The hook: entry points, callbacks, passive accrual and views |
| [`src/libraries/`](src/libraries/) | `VaultLogic`, `LeaseLogic`, `RiskLogic`, `ViewLogic` (external), plus the math libraries |
| [`src/types/CharterTypes.sol`](src/types/CharterTypes.sol) | The vault's book, leases, guards and bids |
| [`test/`](test/) | Unit, fuzz, twin-pool, attack, gas and invariant suites |
| [`script/`](script/) | Deploy, seed, and move the price |
| [`deployments/1301.json`](deployments/1301.json) | Unichain Sepolia addresses |
| [`docs/security-reviews.md`](docs/security-reviews.md) | Every security review finding, its fix or stated limit, and its test |
| [`analysis/`](analysis/) | The mainnet vault study and the Charter replay, in Python with only the standard library |
| [`frontend/`](frontend/) | The app |

Built with Foundry (solc 0.8.26, via-IR), Uniswap v4-core, v4-periphery and OpenZeppelin's uniswap-hooks.
