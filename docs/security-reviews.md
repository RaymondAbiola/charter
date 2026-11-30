# Security reviews

Charter has had no paid audit. Before submission it went through four security reviews: a peer review by another hookathon participant, then three internal reviews, each run from a clean context against the latest commit. Every review read `src/` and `test/`, ran `forge test`, and wrote proof-of-concept tests for what it found. Each finding below was checked against the code before anything changed. Real bugs were fixed with a regression test that fails on the old code. Lower-severity issues not worth new code this close to submission are stated as limits in the [README](../README.md#honest-limits).

Every test named here is in the repository and runs with `forge test`.

## Summary

| Round | Commit reviewed | Findings | Fixed | Stated as limits |
| --- | --- | --- | --- | --- |
| 1, peer | `022d018` | 1 marked fix first, plus presentation and evidence points | 1 | 0 |
| 2 | `1657a3d` | 1 High, 3 Medium, 1 Low | 4 | 1 |
| 3 | `1d833bd` | 2 Medium, 1 Low to Medium, 2 Low | 5 | 0 |
| 4 | `d8a5730` | 2 Medium, 1 Low to Medium, 2 Low | 2 | 3 |

The final round found no Critical or High issue, and confirmed that every earlier fix held.

## Round 1: peer review

| Finding | Severity | Outcome | Proof |
| --- | --- | --- | --- |
| A price push inside one block could trip the health check on a lease that was healthy at the block's opening price, evict it and free its slot | Fix first | Fixed: a lease closes only if it also fails at the clamped price | `test_aPushCannotEvictALeaseHealthyAtTheSettlementPrice` (`test/Attacks.t.sol`) |

The round also pointed to the share cap's capacity, the passive estimate's bounds, explorer verification, CI and LP-lending prior art. Each was answered in the README: the capacity table, the measured undercharge bound, verification on three explorers, [CI](../.github/workflows/ci.yml) and the prior-art row.

## Round 2

| Finding | Severity | Outcome | Proof |
| --- | --- | --- | --- |
| Bids compared rent rates only, so a dust-sized bid could evict a large lease, and dust leases at the highest rate could lock every slot | High | Fixed: bids compare rent a year in total, rate times units; rent is capped at 100% a year | `test_aDustBidCannotDisplaceALargeLease`, `test_moreRentInTotalWinsAtALowerRate`, `test_maxRateDustCannotLockASlot` (`test/Auction.t.sol`) |
| Exits, liquidations and refunds paid in PoolManager claims that a wallet could not redeem | Medium | Fixed: `redeem` turns claims into tokens once the hook is approved for them | `test_aManagerRedeemsExitClaimsForTokens` (`test/Exit.t.sol`) |
| A push held into the next block, acted on first, could close a healthy lease | Medium | Fixed: a lease must also fail near the previous swap block's opening price | `test_aPushHeldIntoTheNextBlockCannotClose` (`test/Attacks.t.sol`) |
| Liquidity added and removed around `openLease` lets a lease start above the share cap | Medium | Limit: twin runs at 47 to 70% of active liquidity overcharged the manager by 9% to 240% of the fee and never undercharged, so only the manager who does it pays | README, share cap limit |
| A lease could pay no rent | Low | Fixed: rent must be above zero | `test_rentMustBePositiveAndAtMostAFullYear` (`test/Rent.t.sol`) |

## Round 3

| Finding | Severity | Outcome | Proof |
| --- | --- | --- | --- |
| A winning bidder could take a slot and leave at once, evicting its manager for a few seconds of rent | Medium | Fixed: a lease pays rent for at least seven days, and leaving earlier takes the rest from the bond | `test_anEarlyExitPaysTheRestOfTheMinimumTerm` (`test/Exit.t.sol`) |
| A depositor leaving while a lease was underwater but not yet closed escaped the shortfall it was about to book | Medium | Fixed: that withdrawal is charged its share of the shortfall, and deposits wait | `test_leavingBeforeTheShortfallIsBookedDoesNotDodgeIt` (`test/Liquidation.t.sol`) |
| A small push could make a withdrawal that needed a recall revert | Low to Medium | Fixed: at a pushed price the recalled capital waits idle and pays the withdrawal by value | `test_aPushCannotBlockARecall` (`test/Recall.t.sol`) |
| A small price move between bid and takeover voided a bid posted at the minimum bond | Low | Fixed: 1% slack on that check | `test_aSmallPriceMoveDoesNotVoidAMinimumBondBid` (`test/Auction.t.sol`) |
| A bid at the highest rent could not be outbid, then be cancelled for free when ready | Low | Fixed: a ready bid stays open to anyone's `activate` for a day before it can be cancelled | `test_aMaxRentBidCannotBeWithdrawnBeforeAnyoneCanActivateIt` (`test/Auction.t.sol`) |

The round's suspicion that the first swap block had no anchor was also fixed: the anchor is seeded with the starting price when the pool binds.

## Round 4

| Finding | Severity | Outcome | Proof |
| --- | --- | --- | --- |
| Leaving in the crash block itself still escaped the shortfall, because the clamp hides a crash in the block it happens | Medium | Fixed: the shortfall is measured at the worse of spot and the clamped price, in units at the price it was valued at. Two equal depositors now take the same loss to within 0.01% | `test_leavingInTheCrashBlockDoesNotDodgeTheLoss` (`test/Liquidation.t.sol`) |
| A bid could win on size, then shrink at takeover once its bidder withdrew the capital it needed | Medium | Fixed: such a bid is voided and refunded | `test_aBidThatCanNoLongerGetItsSizeIsVoided` (`test/Auction.t.sol`) |
| Before a block's first swap, valuations see unclamped spot, so whoever orders the start of a block chooses that price | Low to Medium | Limit: liquidation is protected by its second anchor; the rest needs control of block ordering | README, block ordering limit |
| A bid that breaches the share cap can hold a slot for a day | Low | Limit: no funds are lost | README, share cap bid limit |
| A large holder can withdraw and redeposit to recall from a lease, which is not charged the minimum term | Low | Limit: recall is the depositors' right, and the manager's equity is unchanged by it | README, recall limit |

## After the reviews

A judging pass noted that the invariant run left out price pushes, dust leases and ranges away from the price, so "no swap ever reverts" was narrower than it read. The invariant handler now takes all of those actions, alongside the original thirteen. See the README's security section for the run sizes.

## Before deployment

Two bugs were caught before the first deployment and fixed with regression tests: a stale bid could displace a newer, higher-rent lease, and a one-wei swap per block could stall activation and repassivation. Slither's results are summarised in the README.
