// Mirrors deployments/1301.json from the contracts repo.
export const deployment = {
  chainId: 1301,
  charter: "0x705e45579705A7E47e274B9255039Fb6189de0C0",
  weth: "0x7645b4E446f1a6E9aB79376fC1c02EA029841B41",
  usdc: "0x9A41E2dEdBD9c49FC7413077766cE81D5E3950F1",
  swapRouter: "0xC526e4E249971de5b7E7F140470D17d7D11789F3",
  poolManager: "0x00B036B58a818B1BC34d502D3fE730Db729e62AC",
  poolId: "0x5e24d5e76ba48a4b6848d02c1c953903260580ba6893ae4bbc947c0026a1d2db",
  deployBlock: 69176888n,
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
