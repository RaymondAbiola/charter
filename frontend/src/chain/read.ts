import {
  createPublicClient,
  erc20Abi,
  fallback,
  http,
  type PublicClient,
} from "viem";
import { unichainSepolia } from "viem/chains";
import { charterAbi, claimsAbi } from "./abi.ts";
import { deployment, rpcUrl } from "./deployment.ts";
import { depthCurve, fetchPoolLogs, openRanges } from "./depth.ts";
import { fetchEvents, toActivity, type RawEvent } from "./events.ts";
import { logId } from "./logs.ts";
import {
  amounts,
  FULL_TICK,
  liquidationBand,
  priceAtTick,
  priceFromSqrtX96,
  sub,
  unitsValue,
  usdc,
  value,
  weth,
  type Pair,
} from "./math.ts";
import type { Address, Bid, Lease, Snapshot, TokenAmounts } from "./types.ts";

const ZERO = "0x0000000000000000000000000000000000000000";
const hook = { address: deployment.charter, abi: charterAbi } as const;
const claims = { address: deployment.poolManager, abi: claimsAbi } as const;
const slots = Array.from({ length: deployment.maxLeases }, (_, i) => BigInt(i));

export function createReader(client?: PublicClient) {
  const pc =
    client ??
    (createPublicClient({
      chain: unichainSepolia,
      transport: fallback([
        http(rpcUrl, { retryCount: 2 }),
        http("https://sepolia.unichain.org", { retryCount: 2 }),
      ]),
    }) as PublicClient);
  const hookLogs = new Map<string, RawEvent>();
  const poolLogs = new Map<string, RawEvent>();
  let synced = false;

  // Pulls new history from the log index. A failure keeps what is already cached.
  async function sync() {
    try {
      const [h, p] = await Promise.all([
        fetchEvents(new Set(hookLogs.keys())),
        fetchPoolLogs(new Set(poolLogs.keys())),
      ]);
      for (const e of h) hookLogs.set(logId(e), e);
      for (const e of p) poolLogs.set(logId(e), e);
      synced = true;
    } catch {
      synced = false;
    }
  }

  async function read(account: Address | null): Promise<Snapshot> {
    const history = sync();
    const head = await pc.getBlock({ blockTag: "latest" });
    const blockNumber = head.number;

    const [supply, passive, leased, sqrt, bundle, uncovered, idle0, idle1] =
      (await pc.multicall({
        allowFailure: false,
        blockNumber,
        contracts: [
          { ...hook, functionName: "totalSupply" },
          { ...hook, functionName: "passiveLiquidity" },
          { ...hook, functionName: "leasedUnits" },
          { ...hook, functionName: "settlementSqrtPrice" },
          { ...hook, functionName: "bundle" },
          { ...hook, functionName: "uncovered" },
          { ...hook, functionName: "idle0" },
          { ...hook, functionName: "idle1" },
        ],
      })) as [
        bigint,
        bigint,
        bigint,
        bigint,
        readonly [bigint, bigint, bigint],
        bigint,
        bigint,
        bigint,
      ];

    const perSlot = (await pc.multicall({
      allowFailure: false,
      blockNumber,
      contracts: slots.flatMap((slot) => [
        { ...hook, functionName: "lease", args: [slot] } as const,
        { ...hook, functionName: "pendingBid", args: [slot] } as const,
        { ...hook, functionName: "leaseAccount", args: [slot] } as const,
      ]),
    })) as unknown[];

    const price = priceFromSqrtX96(sqrt);
    const leases: Lease[] = [];
    const bids: Bid[] = [];
    slots.forEach((s, i) => {
      const slot = Number(s);
      const l = perSlot[i * 3] as LeaseStruct;
      const b = perSlot[i * 3 + 1] as BidStruct;
      const [acct, bondRaw, rentRaw] = perSlot[i * 3 + 2] as AccountResult;
      if (l.manager !== ZERO) {
        const units = Number(l.units);
        const liquidity = Number(l.liquidity);
        const owed: Pair = [weth(acct.owed0), usdc(acct.owed1)];
        const held: Pair = [weth(acct.held0), usdc(acct.held1)];
        const bond = usdc(bondRaw);
        const rent = usdc(rentRaw);
        const debt = usdc(acct.owedValue);
        leases.push({
          slot,
          manager: l.manager,
          rentPips: l.rentPips,
          rentRate: l.rentPips / 10_000,
          units: l.units,
          capital: unitsValue(units, price),
          bond,
          rentDue: rent,
          equity: usdc(acct.heldValue) + bond - rent,
          debt,
          ticks: { lower: l.tickLower, upper: l.tickUpper },
          range: {
            lower: priceAtTick(l.tickLower),
            upper: priceAtTick(l.tickUpper),
          },
          liquidation: liquidationBand(
            {
              units,
              liquidity,
              tickLower: l.tickLower,
              tickUpper: l.tickUpper,
              bond,
              rent,
              extraHeld: sub(
                held,
                amounts(liquidity, l.tickLower, l.tickUpper, price),
              ),
              extraOwed: sub(
                owed,
                amounts(units, -FULL_TICK, FULL_TICK, price),
              ),
            },
            price,
          ),
          openedAt: Number(l.openedAt) * 1000,
        });
      }
      if (b.bidder !== ZERO)
        bids.push({
          slot,
          manager: b.bidder,
          rentRate: b.rentPips / 10_000,
          units: b.units,
          capital: unitsValue(Number(b.units), price),
          bond: usdc(b.bond),
          range: {
            lower: priceAtTick(b.tickLower),
            upper: priceAtTick(b.tickUpper),
          },
          takeoverAt: Number(b.readyAt) * 1000,
        });
    });

    await history;
    const at = Number(head.timestamp) * 1000;
    const { events, rentPaid } = toActivity([...hookLogs.values()], price);
    const ranges = openRanges([...poolLogs.values()]);

    let wallet: Snapshot["wallet"] = null;
    if (account) {
      const [eth, tokens] = await Promise.all([
        pc.getBalance({ address: account, blockNumber }),
        pc.multicall({
          allowFailure: false,
          blockNumber,
          contracts: [
            {
              address: deployment.weth,
              abi: erc20Abi,
              functionName: "balanceOf",
              args: [account],
            },
            {
              address: deployment.usdc,
              abi: erc20Abi,
              functionName: "balanceOf",
              args: [account],
            },
            {
              address: deployment.weth,
              abi: erc20Abi,
              functionName: "allowance",
              args: [account, deployment.charter],
            },
            {
              address: deployment.usdc,
              abi: erc20Abi,
              functionName: "allowance",
              args: [account, deployment.charter],
            },
            { ...hook, functionName: "balanceOf", args: [account] },
            {
              ...claims,
              functionName: "balanceOf",
              args: [account, BigInt(deployment.weth)],
            },
            {
              ...claims,
              functionName: "allowance",
              args: [account, deployment.charter, BigInt(deployment.weth)],
            },
            {
              ...claims,
              functionName: "balanceOf",
              args: [account, BigInt(deployment.usdc)],
            },
            {
              ...claims,
              functionName: "allowance",
              args: [account, deployment.charter, BigInt(deployment.usdc)],
            },
          ],
        }),
      ]);
      const [w, u, aw, au, shares, c0, ca0, c1, ca1] = tokens as bigint[];
      const redeemable = shares
        ? ((await pc.readContract({
            ...hook,
            functionName: "previewWithdraw",
            args: [shares],
            blockNumber,
          })) as TokenAmounts)
        : ([0n, 0n] as const);
      wallet = {
        address: account,
        eth,
        weth: w,
        usdc: u,
        allowanceWeth: aw,
        allowanceUsdc: au,
        shares,
        redeemable,
        claims: [c0, c1],
        claimAllowance: [ca0, ca1],
      };
    }

    return {
      block: blockNumber,
      at,
      price,
      sqrtPriceX96: sqrt,
      supply,
      passiveUnits: passive,
      leasedUnits: leased,
      total:
        unitsValue(Number(bundle[0]), price) +
        value([weth(bundle[1]), usdc(bundle[2])], price),
      uncovered: usdc(uncovered),
      idle: [idle0, idle1],
      leases,
      bids,
      events,
      rentPaid,
      depth: depthCurve(ranges, price * 0.7, price * 1.3),
      historySynced: synced,
      wallet,
    };
  }

  async function preview(kind: "deposit" | "withdraw", shares: bigint) {
    return (await pc.readContract({
      ...hook,
      functionName: kind === "deposit" ? "previewDeposit" : "previewWithdraw",
      args: [shares],
    })) as TokenAmounts;
  }

  return { client: pc, read, preview };
}

export type Reader = ReturnType<typeof createReader>;

interface LeaseStruct {
  manager: Address;
  rentPips: number;
  openedAt: bigint;
  liquidity: bigint;
  tickLower: number;
  tickUpper: number;
  units: bigint;
}
interface BidStruct {
  bidder: Address;
  rentPips: number;
  readyAt: bigint;
  units: bigint;
  tickLower: number;
  tickUpper: number;
  bond: bigint;
}
type AccountResult = readonly [
  {
    owed0: bigint;
    owed1: bigint;
    held0: bigint;
    held1: bigint;
    owedValue: bigint;
    heldValue: bigint;
  },
  bigint,
  bigint,
  bigint,
];
