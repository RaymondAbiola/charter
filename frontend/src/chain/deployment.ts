// Mirrors deployments/1301.json from the contracts repo.
export const deployment = {
  chainId: 1301,
  charter: "0x0E7639C1B56FdF7Df46E8a0aD0B680737FF7E0c0",
  weth: "0xf1c4130ea595FDCE514271432261348b55D345e2",
  usdc: "0xf2ECf9855Ff819C320c5BA9A010890FdaC5Ea605",
  swapRouter: "0xD387b9d5d7F86A6201Db0Bdc081d19B9c0349Ba2",
  poolManager: "0x00B036B58a818B1BC34d502D3fE730Db729e62AC",
  poolId: "0x8bca3974e03dd2863d00ef547ae917e578c596c620207b3a9daec47673e9b3d6",
  deployBlock: 69046536n,
  tickSpacing: 60,
  maxLeases: 4,
  baseFeePips: 3000,
  maintenanceBps: 100,
  minBondBps: 500,
  minRaiseBps: 500,
  shareCapBps: 500,
  auctionDelay: 300,
  explorer: "https://sepolia.uniscan.xyz",
} as const;

// The public sepolia.unichain.org endpoint often answers "block not found" behind its load balancer.
export const rpcUrl =
  process.env.NEXT_PUBLIC_RPC_URL ??
  "https://unichain-sepolia-rpc.publicnode.com";

// currency0 is tWETH (18 decimals), currency1 is tUSDC (6 decimals). Prices are USDC per WETH.
export const DECIMALS0 = 18;
export const DECIMALS1 = 6;
