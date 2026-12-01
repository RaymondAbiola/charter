import type { ReactNode } from "react";
import Link from "next/link";
import { deployment } from "@/chain/deployment";

export interface Slide {
  kicker: string;
  title: string;
  body: ReactNode;
}

const uniscan = (path: string) => `${deployment.explorer}/${path}`;
const repo = "https://github.com/RaymondAbiola/charter";
const takeover =
  "0x1edb718a2045231ef2455d90097b64943c8654297fe0b37bcd8c9c35aa84d733";
const liquidation =
  "0x47fa924a508caea9961fa6fd48aef5137ac4886605f685596ca16f0a8af5fa0d";

// Every number here is taken from the README, the study in analysis/ or the live events.
export const slides: Slide[] = [
  {
    kicker: "UHI-11 / Active Management and Curated Liquidity",
    title: "Charter",
    body: (
      <>
        <p className="deck-lead">
          Managers rent your liquidity. You are owed what passive would have
          earned, plus rent.
        </p>
        <p>A Uniswap v4 hook, live on Unichain Sepolia.</p>
      </>
    ),
  },
  {
    kicker: "The problem",
    title:
      "Three of four managed vaults left depositors 12 to 14 points behind passive",
    body: (
      <>
        <div
          className="deck-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Vault results table"
        >
          <table>
            <caption>
              Four mainnet Uniswap v3 USDC/WETH vaults, about a year and a half
              each, against a passive full-range position in the same pool
            </caption>
            <thead>
              <tr>
                <th scope="col">Vault</th>
                <th scope="col">Return vs passive</th>
                <th scope="col">Market-making skill vs passive</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Charm Alpha Vault</th>
                <td>-12.7%</td>
                <td>-2.5%</td>
              </tr>
              <tr>
                <th scope="row">G-UNI (Arrakis V1)</th>
                <td>-14.4%</td>
                <td>-1.2%</td>
              </tr>
              <tr>
                <th scope="row">0x381e</th>
                <td>-14.1%</td>
                <td>-2.4%</td>
              </tr>
              <tr>
                <th scope="row">0x5763</th>
                <td>+12.5%</td>
                <td>-1.6%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          The fourth was ahead only because it ended up holding mostly USDC
          through a crash.
        </p>
      </>
    ),
  },
  {
    kicker: "The finding",
    title: "It was not skill. It was the shape of the range",
    body: (
      <ul className="deck-list">
        <li>
          Fees minus loss-versus-rebalancing was within 2.5 points of passive
          for all four vaults.
        </li>
        <li>
          The damage came from the price exposure the range created, a bet the
          depositors never chose.
        </li>
        <li>
          Skill cannot be measured reliably enough to pay on: scored hourly, two
          vaults were both about +0.2%. Scored weekly, the sign flips.
        </li>
        <li>So a fee tied to measured performance pays for luck.</li>
      </ul>
    ),
  },
  {
    kicker: "The idea",
    title: "Do not measure managers. Make them owe the passive result",
    body: (
      <ol className="deck-steps">
        <li>
          <b>Depositors</b> sit in a real full-range position by default.
        </li>
        <li>
          <b>A manager</b> bids rent, posts a bond and takes a slice of that
          capital, to place in any range.
        </li>
        <li>
          <b>The manager owes</b> what that slice would have earned had it
          stayed passive, plus the rent.
        </li>
        <li>
          <b>Above that</b>, the manager keeps everything. <b>Below it</b>, the
          bond pays, not the depositor.
        </li>
      </ol>
    ),
  },
  {
    kicker: "The open problem",
    title: "The am-AMM paper left this for future work",
    body: (
      <>
        <blockquote>
          &ldquo;particularly to concentrated liquidity AMMs, in which different
          liquidity providers may have different returns during the same period
          and may go in or out of range as a result of price changes&rdquo;
          <cite>
            Adams, Moallemi, Reynolds and Robinson, 2024, page 13 of v4
          </cite>
        </blockquote>
        <div
          className="deck-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Comparison table"
        >
          <table>
            <thead>
              <tr>
                <th scope="col" />
                <th scope="col">How they get the job</th>
                <th scope="col">Who carries the risk of the range</th>
                <th scope="col">Concentrated liquidity</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Managed vaults</th>
                <td>It is their vault</td>
                <td>Depositors</td>
                <td>Yes</td>
              </tr>
              <tr>
                <th scope="row">am-AMM</th>
                <td>Highest rent bid</td>
                <td>No range to choose</td>
                <td>No</td>
              </tr>
              <tr className="deck-us">
                <th scope="row">Charter</th>
                <td>Highest rent bid, compared in total</td>
                <td>The manager, through the bond</td>
                <td>Yes</td>
              </tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    kicker: "How it works",
    title: "Every swap checks every lease, and a failing lease closes",
    body: (
      <>
        <p className="deck-lead">
          A manager rents $100,000 and posts a $5,000 bond. The price falls.
        </p>
        <div
          className="deck-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Worked example table"
        >
          <table>
            <tbody>
              <tr>
                <th scope="row">Owed: the passive result</th>
                <td>$90,000</td>
              </tr>
              <tr>
                <th scope="row">Held by the manager&apos;s range</th>
                <td>$86,000</td>
              </tr>
              <tr>
                <th scope="row">Can pay: held + bond - $200 unpaid rent</th>
                <td>$90,800</td>
              </tr>
              <tr>
                <th scope="row">Must keep: owed + 1% margin</th>
                <td>$90,900</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          $90,800 is below $90,900, so the lease closes. The bond pays the
          $4,200 gap, depositors get $90,200, and the manager gets $800 back.
        </p>
        <p>
          No oracle. A push inside one block closes nothing, because a lease
          must also fail near the opening prices of this block and the one
          before.
        </p>
      </>
    ),
  },
  {
    kicker: "The evidence",
    title: "Replayed on the same four vaults, depositors end at passive",
    body: (
      <>
        <div
          className="deck-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Replay results table"
        >
          <table>
            <caption>
              Each vault&apos;s real holdings as one Charter lease, 5% bond,
              block by block
            </caption>
            <thead>
              <tr>
                <th scope="col">Vault</th>
                <th scope="col">Depositors, as it ran</th>
                <th scope="col">As a Charter lease</th>
                <th scope="col">Closed on day</th>
                <th scope="col">Manager&apos;s loss</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Charm Alpha Vault</th>
                <td>-12.3%</td>
                <td>Passive</td>
                <td>103</td>
                <td>3.9%</td>
              </tr>
              <tr>
                <th scope="row">G-UNI</th>
                <td>-14.1%</td>
                <td>Passive</td>
                <td>118</td>
                <td>3.7%</td>
              </tr>
              <tr>
                <th scope="row">0x381e</th>
                <td>-14.1%</td>
                <td>Passive</td>
                <td>169</td>
                <td>4.2%</td>
              </tr>
              <tr>
                <th scope="row">0x5763</th>
                <td>+12.9%</td>
                <td>Passive</td>
                <td>41</td>
                <td>4.0%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="deck-list">
          <li>
            No shortfall outran a bond in any of 24 cases. Checked once a day
            instead of every block, up to 2.65% would have.
          </li>
          <li>
            The lucky vault ends at passive too: depositors give up lucky upside
            for protection from unlucky downside.
          </li>
        </ul>
      </>
    ),
  },
  {
    kicker: "Live on Unichain Sepolia",
    title: "A takeover and a liquidation, on chain",
    body: (
      <>
        <ul className="deck-list">
          <li>
            <b>Takeover.</b> The 5% lease ended level with passive (owed
            109,544.65 tUSDC, held 109,547.33). The 6% lease opened.{" "}
            <a
              href={uniscan(`tx/${takeover}`)}
              target="_blank"
              rel="noreferrer"
            >
              Transaction
            </a>
          </li>
          <li>
            <b>Liquidation, inside a plain swap.</b> The lease owed 93,722.26
            tUSDC and held 83,659.51. The bond paid the 10,062.75 gap, about 892
            came back to the manager, and <code>uncovered()</code> stayed 0.{" "}
            <a
              href={uniscan(`tx/${liquidation}`)}
              target="_blank"
              rel="noreferrer"
            >
              Transaction
            </a>
          </li>
        </ul>
        <p>
          Hook, four libraries and test tokens are verified on Uniscan,
          Blockscout and Sourcify.
        </p>
      </>
    ),
  },
  {
    kicker: "Built to be attacked",
    title: "142 tests, nine attacks, four reviews, no admin",
    body: (
      <ul className="deck-list">
        <li>
          <b>5 invariants</b> over 17 kinds of action, including price pushes
          and dust leases, 64,000 calls each: no swap ever reverts.
        </li>
        <li>
          <b>9 attack tests</b>, each judged by the attacker&apos;s profit or by
          whether a healthy lease closes.
        </li>
        <li>
          <b>4 security reviews</b>, no paid audit. They found real bugs in the
          auction, liquidation and withdrawal paths. Each has a fix or a stated
          limit, and a test.
        </li>
        <li>
          <b>98.7%</b> line coverage. No owner, no upgrade path, no pause.
        </li>
      </ul>
    ),
  },
  {
    kicker: "Honest limits",
    title: "What Charter does not prove",
    body: (
      <ul className="deck-list">
        <li>
          <b>Nobody has to bid.</b> The four studied vaults, even hedged, would
          not have paid rent. We have not shown a strategy that would.
        </li>
        <li>
          <b>Capacity is capped.</b> The 5% share cap leases roughly $250k to
          $450k at a 10% range on the two mainnet pools.
        </li>
        <li>
          <b>Whoever orders the start of a block</b> chooses its opening price.
          Liquidation has a second anchor; other actions are bounded by the
          clamp.
        </li>
        <li>
          <b>After a liquidation</b>, part of the freed capital can sit idle
          until the other token arrives.
        </li>
      </ul>
    ),
  },
  {
    kicker: "Check it yourself",
    title: "Do not take our word for it",
    body: (
      <>
        <ul className="deck-list">
          <li>
            <Link href="/">The live app</Link>, no wallet needed to read it
          </li>
          <li>
            <a href={repo} target="_blank" rel="noreferrer">
              The code on GitHub
            </a>
            : <code>forge test</code> and the offline replay
          </li>
          <li>
            <a
              href={uniscan(`address/${deployment.charter}`)}
              target="_blank"
              rel="noreferrer"
            >
              The hook on Uniscan
            </a>
          </li>
          <li>
            <a
              href={`${repo}/blob/main/docs/security-reviews.md`}
              target="_blank"
              rel="noreferrer"
            >
              Every review finding, its fix and its test
            </a>
          </li>
        </ul>
        <p className="deck-lead">
          Partners: Unichain, as the network the hook is deployed on. No other
          partner integrations.
        </p>
      </>
    ),
  },
];
