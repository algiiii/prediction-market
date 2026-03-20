# Project Design Decisions

This document captures every design decision locked during Phase 1 planning. Both teammates (molteni and algisi) should read it before Phase 2 begins. If anything looks wrong or you want to revisit a decision, flag it now — Phase 2 implementation starts immediately after this review.

---

## 1. Tech Stack

**Blockchain / Smart Contracts**

- **Solidity 0.8.28** — already configured in hardhat.config.ts; current stable version.
- **Hardhat 3 (not Foundry as primary)** — repo scaffolded with Hardhat 3 + Mocha; Foundry test files coexist but Hardhat is the primary test runner.
- **OpenZeppelin v5.6.1** — already installed; provides ReentrancyGuard, Ownable, and **ERC-20** (used for share tokens), saving hand-rolling of security primitives and token logic.
- **Chainlink Data Feeds** — used for market resolution consensus (see Section 3). Install with `npm install @chainlink/contracts` from blockchain/. On Sepolia, Chainlink price feeds are live; for local dev, use a mock `AggregatorV3Interface` (Chainlink provides `MockV3Aggregator` in their test helpers).
- **Node.js v22 LTS (pinned via .nvmrc)** — Hardhat does not officially support odd-numbered Node versions (v25 warned); v22 is the current LTS; .nvmrc added in Phase 1 so both teammates get the same environment automatically.
- **Network: local Hardhat node for dev, Sepolia for testnet** — Hardhat node is zero-config for dev; Sepolia is already wired in hardhat.config.ts with SEPOLIA_RPC_URL and SEPOLIA_PRIVATE_KEY env vars.

**Frontend**

- **React 19 + Vite** — already scaffolded; modern React with fast build tooling.
- **Tailwind CSS** — already configured in the scaffold; utility-first CSS aligns with rapid UI development.
- **ethers.js v6** — already in package.json; the current major version (v5 is deprecated); MetaMask integration uses BrowserProvider (note: v6 API differs from v5 — Web3Provider is replaced by BrowserProvider).

**Fixed-Point Math (for LMSR in Solidity)**

- **PRBMath (UD60x18)** — recommended over ABDK Math 64x64; actively maintained, ergonomic API (ud/ln/exp/unwrap), audited; install with `npm install @prb/math` from blockchain/.
- Discussion point: ABDK Math 64x64 is the battle-tested alternative. If gas costs become a concern in Phase 2, this is worth comparing.

---

## 2. Share Model — ETH-funded ERC-20 Share Tokens

What we chose: Users buy shares by sending ETH directly. Each market outcome is backed by a **dedicated ERC-20 token contract** (one token per outcome, deployed at market creation). Share positions are represented by ERC-20 token balances — shares **can be transferred between wallets**.

Why: ERC-20 tokens enable composability (shares can be listed, transferred, or integrated with other DeFi primitives). They also provide a standard interface the frontend can query via `balanceOf` without custom contract read logic. The approval flow (`approve()` + `transferFrom()`) adds a small UX step but is well understood by MetaMask users and handled natively by ethers.js.

Implementation notes:
- Deploy a minimal `ShareToken` contract (extending `ERC20` from OpenZeppelin v5) for each outcome at market creation time.
- The `PredictionMarket` contract is the sole minter (`mint` callable only by the market contract).
- On `claimPrize`, winners send back their winning-outcome tokens (`burn` or `transferFrom` to a dead address) in exchange for their ETH payout.
- Token addresses for each outcome are stored in the `Market` struct (see Section 6).

~~Out of scope: ERC-20 share tokens were considered and explicitly excluded.~~ **Revised: ERC-20 share tokens are now in scope and required.**

---

## 3. Market Resolution — Hybrid: On-Chain Voting + Chainlink Oracle

What we chose: A two-layer resolution mechanism combining on-chain shareholder voting with a Chainlink Data Feed as an authoritative check.

**Layer 1 — Shareholder vote:** After a market's deadline, any address holding a non-zero balance of any outcome ERC-20 token can call `vote(marketId, outcomeId)`. Votes are weighted equally (1 address = 1 vote, regardless of token balance). The outcome with the highest vote count is the *candidate winner*.

**Layer 2 — Chainlink confirmation:** When `resolveMarket(marketId)` is called, the contract reads the relevant Chainlink Data Feed (configured per market at creation time) via `AggregatorV3Interface.latestRoundData()`. The on-chain feed value is used to verify or arbitrate the candidate winner:
- For markets with a binary numeric outcome (e.g. "ETH price above $X at deadline"), the Chainlink answer is deterministic and overrides the vote entirely.
- For markets where no direct feed exists, the Chainlink feed serves as a sanity-check quorum anchor (configurable per market, can be set to `address(0)` to fall back to vote-only).

Why: Voting alone is gameable by large token holders and produces no verifiable ground truth. Chainlink adds a trustless external reference that makes the resolution auditable and harder to manipulate. Sepolia already has live Chainlink feeds (ETH/USD, BTC/USD, etc.), so integration cost is low.

Implementation notes:
- Each `Market` struct stores a `chainlinkFeed address` (the `AggregatorV3Interface` address for that market, or `address(0)` for vote-only markets).
- For local dev, deploy `MockV3Aggregator` and wire it as the feed address.
- `resolveMarket` is callable by anyone after the deadline — it is not gated to the creator.

Discussion points (to resolve before Phase 2):
- **Feed selection UX**: who picks the Chainlink feed at market creation? The creator? A whitelist maintained by the contract owner?
- **Tie-breaking**: if the vote is tied and no Chainlink feed is configured, what is the fallback? (e.g. refund all participants, or first-voted outcome wins)
- **Minimum vote quorum**: should a minimum number of votes be required before Chainlink confirmation is even attempted?

---

## 4. LMSR for Share Pricing

What we chose: Logarithmic Market Scoring Rule (LMSR) as the AMM mechanism for pricing shares.

Why: Industry standard for prediction markets (Augur, Gnosis, Polymarket predecessors). Fair price discovery. Well-understood Solidity implementation patterns. Aligns with grading criteria.

Key formulas (brief):
- Cost function: C(q) = b · ln(Σ exp(qᵢ / b))
- Price of outcome i: Pᵢ = exp(qᵢ / b) / Σ exp(qₖ / b) — this is also the implied probability
- Trade cost: cost = C(q_after) − C(q_before)

Full formula reference with worked example and Solidity code skeleton: see docs/LMSR.md

Status in grading: LMSR AMM is listed as a Bonus feature. The core contract must be stable first. AMM work is deferred to Phase 4 if time allows.

---

## 5. LMSR Liquidity Parameter (b)

What we chose: Per-market b parameter, derived from the ETH funding provided at market creation. Formula: b = F / ln(n), where F = initial funding (ETH) and n = number of outcomes. Stored as uint256 in the Market struct (1e18 wei scale). This is the Gnosis approach.

Why: Allows markets with different funding levels to coexist. Each market's maximum loss is bounded by its own b. More flexible than a global fixed b.

Discussion point: A fixed global b is simpler to implement. Per-market b is more correct but adds a field to the struct and requires computing ln at creation time. Team should confirm this is the approach for Phase 2.

---

## 6. Contract Data Structures (Locked for Phase 2)

These are locked — Phase 2 must implement against this schema without changing field names or types.

**ShareToken contract** (one deployed per outcome per market):
```
Extends OpenZeppelin ERC20.
Constructor args: name (string), symbol (string), marketContract (address).
mint(address to, uint amount)  — callable only by marketContract
burn(address from, uint amount) — callable only by marketContract (used during claimPrize)
```

**Market struct:**
```
question        string         — The market question text
options         string[]       — Array of outcome option labels
shareTokens     address[]      — ERC-20 token contract address per outcome (indexed by outcomeId)
deadline        uint           — Unix timestamp; trading closes when block.timestamp >= deadline
totalPool       uint           — Total ETH in the market pool (wei)
resolved        bool           — True once a winning outcome is determined
winningOutcome  uint           — The outcomeId of the winning option (valid only when resolved = true)
voteCount       uint[]         — Number of votes cast per outcome (indexed by outcomeId)
creator         address        — Address that created the market (for frontend display)
b               uint           — LMSR liquidity parameter (1e18 scale, in wei)
chainlinkFeed   address        — AggregatorV3Interface address for resolution oracle; address(0) = vote-only
```

> Note: `totalShares` per outcome is now derived from `ShareToken.totalSupply()` for each outcome token, rather than stored as a separate field in the struct. This keeps the struct leaner and avoids divergence between the mapping and actual token supply.

**Storage mappings:**
```
mapping(uint => Market)   markets       — O(1) lookup by market ID
uint                      nextMarketId  — monotonically increasing ID counter
```

> Note: the `shares[address][outcomeId]` mapping from the original design is **removed** — share balances are now tracked by the ERC-20 token contracts themselves (`ShareToken.balanceOf(address)`).

Note on `creator`: included despite being left to discretion — costs 20 bytes, enables frontend to show market creator, and avoids a mid-Phase-2 rework. Decision made in Phase 1.

Note on `b`: added to struct so each market carries its own liquidity parameter. If LMSR is not implemented, this field can remain unused without affecting other logic.

---

## 7. Events (Recommended Schema)

These event signatures are not locked at the contract ABI level yet, but the team should use these as the starting point in Phase 2 to avoid divergence.

```
MarketCreated(uint indexed marketId, address indexed creator, string question, uint deadline, address[] shareTokens, address chainlinkFeed)
SharesBought(uint indexed marketId, address indexed buyer, uint outcomeId, uint amount, uint cost)
VoteCast(uint indexed marketId, address indexed voter, uint outcomeId)
MarketResolved(uint indexed marketId, uint winningOutcome, bool resolvedByOracle)
PrizeClaimed(uint indexed marketId, address indexed claimer, uint amount)
```

> `MarketCreated` now includes `chainlinkFeed` so the frontend can display whether a market has oracle-backed resolution.
> `MarketResolved` includes a `resolvedByOracle` boolean to distinguish Chainlink-resolved markets from vote-only ones — useful for frontend display and off-chain auditing.

Why: `indexed` fields are required for efficient event filtering in ethers.js (the frontend uses these to update the UI after transactions).

---

## 8. Market Lifecycle (State Machine)

Five sequential states. A market moves through them in order; no state can be skipped.

```
Created   → Open      : same transaction as createMarket() — market is immediately open for trading
Open      → Closed    : block.timestamp >= market.deadline (enforced on first call after deadline)
Closed    → Resolved  : resolveMarket() reads Chainlink feed (if configured) and/or tallies votes to determine winner
Resolved  → Claimed   : each winning shareholder calls claimPrize() individually
```

`claimPrize` flow with ERC-20:
1. User calls `claimPrize(marketId)`.
2. Contract reads user's balance of the winning outcome's `ShareToken`.
3. Contract calls `ShareToken.burn(msg.sender, balance)` to destroy the tokens.
4. Contract transfers the proportional ETH payout to `msg.sender`.

Full state diagram with guard conditions: see docs/STATE_MACHINE.md

Discussion point: "Claimed" is per-shareholder (each winner claims individually). The market's `resolved` flag is set when a winner is determined, not when all prizes are collected. This means a market can be both "Resolved" and have unclaimed prizes indefinitely — is that acceptable?

---

## 9. Frontend / Web3 Integration

What we chose:
- MetaMask as the browser wallet (EIP-1193 provider via window.ethereum)
- ethers.js BrowserProvider wraps MetaMask: `new ethers.BrowserProvider(window.ethereum)`
- Signer-connected contract for writes: `new ethers.Contract(ADDRESS, ABI, signer)`
- Provider-connected contract for reads: `new ethers.Contract(ADDRESS, ABI, provider)`
- ABI imported from Hardhat compilation artifacts: `blockchain/artifacts/contracts/PredictionMarket.sol/PredictionMarket.json`
- **ShareToken ABI** also imported from artifacts: `blockchain/artifacts/contracts/ShareToken.sol/ShareToken.json` — used to call `balanceOf`, `approve`, and `transfer` on each outcome token.
- **Chainlink ABI**: use `@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.json` to read `latestRoundData()` directly from the frontend for displaying the current oracle value alongside market state.

ETH value for buyShares: pass as `{ value: ethers.parseEther("0.01") }` override — ethers.js forwards this as msg.value.

**ERC-20 approval for claimPrize**: before calling `claimPrize`, the frontend must call `shareToken.approve(predictionMarketAddress, balance)` so the market contract can burn the user's tokens. Alternatively, the contract can use `burnFrom` if the token supports it.

Contract address: hardcoded for local dev (from `npx hardhat ignition deploy`), updated to Sepolia address in Phase 4.

Full call sequence (read, create, buy, vote, claim): see docs/DATA_FLOW.md

---

## 10. Architecture Diagrams Format

What we chose: Mermaid diagrams as code blocks in Markdown files, committed to docs/. Four files: ARCHITECTURE.md, STATE_MACHINE.md, DATA_FLOW.md, LMSR.md.

Why: Renders natively in GitLab (since v10.3). Source-controlled. No export tooling needed. PDF export via browser print from GitLab or VS Code preview.

---

## 11. What Is Explicitly Out of Scope

These were discussed and ruled out. Do not implement them.

| Feature | Why excluded |
|---------|-------------|
| ~~ERC-20 share tokens~~ | ~~ETH-only model is simpler and sufficient~~ — **Revised: ERC-20 tokens are now in scope** |
| ~~Chainlink / external oracle~~ | ~~On-chain voting chosen instead~~ — **Revised: Chainlink is now in scope for resolution** |
| Conditional markets | Too complex for the timeline |
| Mobile app | Web dApp only |
| Mainnet deployment | Sepolia testnet is sufficient for submission |

---

## Open Discussion Points (Before Phase 2 Starts)

Mark each as resolved or deferred when the team has discussed:

- [ ] **Vote quorum / tie-breaking**: What happens if two outcomes are tied in vote count and no Chainlink feed is configured? (e.g. refund all, or first-voted wins)
- [ ] **b parameter confirmation**: Confirmed per-market b (vs. a fixed global b)?
- [ ] **LMSR bonus scope**: Confirm LMSR is deferred to Phase 4 and core Phase 2 can use a simpler pricing model (e.g., fixed price or equal share split) as a placeholder.
- [ ] **Claimed state handling**: Acceptable that resolved markets can have indefinitely unclaimed prizes with no cleanup?
- [ ] **ERC-20 burn mechanism**: Use `burn(from, amount)` callable only by the market contract, or expose `burnFrom` and rely on the standard `approve` + `burnFrom` flow? Agree before writing `ShareToken.sol`.
- [ ] **Token naming convention**: What name/symbol scheme for each outcome token? e.g. `MKTID-0`, `MKTID-1`, or something based on the outcome label?
- [ ] **Chainlink feed selection**: Who picks the feed at market creation — the creator freely, or from a whitelisted set controlled by the contract owner? What happens if the feed returns stale data (check `updatedAt` against a staleness threshold)?
- [ ] **Oracle-only vs hybrid per market**: Should the contract support markets where Chainlink alone resolves (no vote needed), or is the vote always required as the first layer?

---

*Document generated: 2026-03-14. Decisions reflect Phase 1 planning output, revised 2026-03-20 to adopt ERC-20 share tokens and Chainlink oracle resolution. See .planning/ for full planning history.*
