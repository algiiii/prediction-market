// ABI del contratto PredictionMarket.
// Contiene solo le funzioni e gli eventi usati dal frontend.
export const ABI = [
  // -------------------------------------------------------------------------
  // Funzioni di lettura (view)
  // -------------------------------------------------------------------------

  {
    name: "nextMarketId",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },

  {
    name: "getMarketInfo",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "marketId", type: "uint256" }],
    outputs: [
      { name: "question", type: "string" },
      { name: "options", type: "string[]" },
      { name: "shareTokens", type: "address[]" },
      { name: "deadline", type: "uint256" },
      { name: "totalPool", type: "uint256" },
      { name: "resolved", type: "bool" },
      { name: "winningOutcome", type: "uint256" },
      { name: "creator", type: "address" },
      { name: "b", type: "uint256" },
      { name: "chainlinkFeed", type: "address" },
    ],
  },

  {
    name: "getMarketPrices",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "marketId", type: "uint256" }],
    outputs: [{ name: "", type: "uint256[]" }],
  },

  // -------------------------------------------------------------------------
  // Funzioni di scrittura
  // -------------------------------------------------------------------------

  {
    name: "createMarket",
    type: "function",
    stateMutability: "payable",
    inputs: [
      { name: "question", type: "string" },
      { name: "options", type: "string[]" },
      { name: "deadline", type: "uint256" },
      { name: "chainlinkFeed", type: "address" },
      { name: "priceThresholds", type: "int256[]" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },

  {
    name: "buyShares",
    type: "function",
    stateMutability: "payable",
    inputs: [
      { name: "marketId", type: "uint256" },
      { name: "outcomeId", type: "uint256" },
    ],
    outputs: [],
  },

  {
    name: "vote",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "marketId", type: "uint256" },
      { name: "outcomeId", type: "uint256" },
    ],
    outputs: [],
  },

  {
    name: "resolveMarket",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "marketId", type: "uint256" }],
    outputs: [],
  },

  {
    name: "claimPrize",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "marketId", type: "uint256" }],
    outputs: [],
  },

  {
    name: "refundMarket",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "marketId", type: "uint256" }],
    outputs: [],
  },

  // -------------------------------------------------------------------------
  // Eventi
  // -------------------------------------------------------------------------

  {
    name: "MarketCreated",
    type: "event",
    inputs: [
      { name: "marketId", type: "uint256", indexed: true },
      { name: "creator", type: "address", indexed: true },
      { name: "question", type: "string", indexed: false },
      { name: "deadline", type: "uint256", indexed: false },
      { name: "shareTokens", type: "address[]", indexed: false },
      { name: "chainlinkFeed", type: "address", indexed: false },
    ],
  },

  {
    name: "MarketResolved",
    type: "event",
    inputs: [
      { name: "marketId", type: "uint256", indexed: true },
      { name: "winningOutcome", type: "uint256", indexed: false },
      { name: "resolvedByOracle", type: "bool", indexed: false },
    ],
  },

  {
    name: "VoteCast",
    type: "event",
    inputs: [
      { name: "marketId", type: "uint256", indexed: true },
      { name: "voter", type: "address", indexed: true },
      { name: "outcomeId", type: "uint256", indexed: false },
    ],
  },

  {
    name: "PrizeClaimed",
    type: "event",
    inputs: [
      { name: "marketId", type: "uint256", indexed: true },
      { name: "claimer", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
];
