# Prediction Market Platform

## What This Is

A decentralized prediction market dApp built on Ethereum (Solidity + Hardhat), with a React/Vite/Tailwind frontend. Users create markets around real-world events with a deadline, buy shares in outcomes using ETH, and automatically receive proportional winnings when a market resolves. Built as a SUPSI university project for Blockchain Engineering, Spring 2026.

## Core Value

Users can permissionlessly create and participate in prediction markets — shares are priced dynamically by LMSR, outcomes are resolved by on-chain voting, and winnings are distributed automatically by the contract with no trusted intermediary.

## Requirements

### Validated

(None yet — codebase is starter scaffold only)

### Active

**Core (required for grade):**
- [ ] User can create a predictive market with a question, options, and deadline
- [ ] User can buy shares in any option of an open market using ETH
- [ ] Market prices adjust dynamically based on share purchases (LMSR AMM)
- [ ] Market can be resolved by on-chain voting (token holders declare outcome)
- [ ] Winning share holders automatically receive their proportional ETH prize
- [ ] Dashboard shows active markets with volumes and implied probabilities
- [ ] User can connect MetaMask wallet to interact with the dApp

**Bonus (if core is stable):**
- [ ] LMSR-based AMM fully implemented for price discovery
- [ ] Contract deployed and verified on Sepolia testnet

**Delivery:**
- [ ] README with setup, deployment, run, and test instructions + screenshots
- [ ] Architecture diagrams in `docs/`
- [ ] Live demo ready for presentation

### Out of Scope

| Feature | Reason |
|---------|--------|
| ERC-20 share tokens | ETH-only model chosen — simpler, avoids token approval complexity |
| Chainlink oracle resolution | On-chain voting chosen instead |
| Conditional markets | Too complex for timeline; not needed for grade |
| Mobile app | Web dApp only |
| Mainnet deploy | Sepolia testnet sufficient for submission |

## Context

- **University project:** SUPSI Bachelor in Informatica — Blockchain Engineering, Spring 2026
- **Deadline:** Thursday, 23 April 2026, 23:59 — push to `main` branch on GitLab
- **Evaluation weight:** Presentation 60%, Code quality 15%, Implementation 15%, Docs 10%
- **Demo criticality:** The live demo at presentation is the most important deliverable — it must be flawless
- **Existing scaffolding:** Repo has Hardhat + React/Vite starter (Counter.sol template) — no prediction market logic built yet
- **Team:** molteni + algisi (group project)
- **OpenZeppelin ^5.6.1** already installed — use for security primitives (ReentrancyGuard, Ownable, etc.)

## Constraints

- **Timeline**: 6 weeks total, ~5 weeks remaining from phase 2 onward
- **Tech stack**: Solidity 0.8.28, Hardhat ^3, ethers.js v6, React 19, Vite, Tailwind CSS — locked
- **No ERC-20**: Share positions tracked internally in contract mappings, not as transferable tokens
- **AMM model**: LMSR (Logarithmic Market Scoring Rule) — standard for prediction markets
- **Resolution**: On-chain voting by participants; market creator cannot unilaterally resolve
- **Networks**: Local Hardhat node for dev, Sepolia for testnet deploy

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| ETH-only shares (no ERC-20) | Reduces complexity; no token approval flow needed; sufficient for demo | — Pending |
| LMSR for AMM pricing | Industry standard for prediction markets (Augur, Gnosis); fair price discovery | — Pending |
| On-chain voting for resolution | Avoids centralized oracle dependency; aligns with decentralization thesis | — Pending |
| OpenZeppelin v5 | Already installed; provides ReentrancyGuard, Ownable, etc. | — Pending |
| Sepolia for testnet | Already configured in hardhat.config.ts with environment variable support | — Pending |
| AMM as bonus feature | Core must be stable first; AMM only if time allows after Phase 3 | — Pending |

---
*Last updated: 2026-03-13 after initialization*
