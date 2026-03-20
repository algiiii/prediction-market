# Market Lifecycle — State Machine

Each prediction market passes through five sequential states. A market is created and immediately open for trading. Trading stops when the deadline is reached (the market becomes Closed). During the voting window, shareholders submit their votes on the winning outcome; if a Chainlink feed is configured, `resolveMarket()` reads oracle data to confirm or determine the winner. Once a winner is determined, the market is Resolved and winners can call `claimPrize()` to collect their ETH. `claimPrize` burns the winner's ShareToken balance and transfers proportional ETH.

## State Descriptions

| State | Meaning | Entry Condition | Allowed Actions |
|-------|---------|----------------|-----------------|
| **Created** | Market exists in storage with all parameters set | `createMarket()` transaction confirmed | None — transitions immediately to Open in same transaction |
| **Open** | Market is active; users can buy ERC-20 share tokens; prices adjust via LMSR | Immediately after creation (same tx) | `buyShares(marketId, outcomeId)` — purchase shares in any outcome |
| **Closed** | Trading window ended; voting begins | `block.timestamp >= market.deadline` | `vote(marketId, outcomeId)` — shareholders declare the winning outcome; `resolveMarket(marketId)` — reads oracle and/or tallies votes to determine winner |
| **Resolved** | Winning outcome determined via Chainlink confirmation and/or vote tally | `resolveMarket()` call that determines winner via Chainlink confirmation and/or vote tally | `claimPrize(marketId)` — winning shareholders may now collect ETH |
| **Claimed** | All prizes collected; market lifecycle complete | Each winning shareholder calls `claimPrize()` (state is per-claim) | No further actions; market is terminal |

## Notes

- **Created → Open** transition happens in the same transaction as `createMarket()`. There is no separate "activate" call.
- **Open → Closed** is enforced by timestamp comparison in the contract. No explicit close transaction is needed; the first call to `vote()` or `claimPrize()` after the deadline will enforce the state transition.
- **Hybrid resolution**: The Closed state supports both `vote()` (for shareholder input) and `resolveMarket()` (for final determination). `resolveMarket()` is callable by anyone after the deadline — it is not gated to the creator. If `chainlinkFeed != address(0)`, it reads `AggregatorV3Interface.latestRoundData()` to verify or arbitrate the vote. If `chainlinkFeed = address(0)`, the outcome with the most votes wins directly. See docs/DECISIONS.md Section 3 for full hybrid resolution logic.
- **Claimed** is logically per-shareholder (each winner calls `claimPrize()` individually). The market struct's `resolved` flag becomes `true` when the winner is determined (Resolved state), not when all prizes are collected. Resolved markets can have indefinitely unclaimed prizes with no cleanup.
- **claimPrize ERC-20 burn**: `claimPrize` burns the winner's ShareToken balance (`ShareToken.burn(msg.sender, balance)`) and transfers proportional ETH. The market contract is the authorized burner; no `approve()` step is needed from the user.
