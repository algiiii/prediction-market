# molteni-algisi

Progetto Blockchain — smart contract Solidity con Hardhat 3 e frontend React + Vite + Tailwind CSS.

## Requisiti

- [Node.js](https://nodejs.org/) v20 o superiore (testato con v25)
- npm v10 o superiore

---

## Struttura del progetto

```
molteni-algisi/
├── blockchain/   # Smart contract Solidity + Hardhat 3
└── frontend/     # React + Vite + Tailwind CSS
```

---

## Setup blockchain

```bash
cd blockchain
npm install
```

### Compilare i contratti

```bash
npx hardhat compile
```

### Eseguire i test

```bash
npx hardhat test
```

oppure separatamente:

```bash
npx hardhat test solidity   # test Solidity (Foundry-style)
npx hardhat test mocha      # test TypeScript con ethers.js
```

### Deploy su rete locale simulata

```bash
npx hardhat ignition deploy ignition/modules/Counter.ts
```

### Deploy su Sepolia (testnet)

Imposta la chiave privata del tuo account (deve avere ETH su Sepolia):

```bash
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

Poi esegui il deploy:

```bash
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```

> Se preferisci usare un file `.env`, crea `blockchain/.env` con:
> ```
> SEPOLIA_RPC_URL=https://...
> SEPOLIA_PRIVATE_KEY=0x...
> ```
> Il file `.env` è escluso dal repo (`.gitignore`), non committarlo mai.

---

## Setup frontend

```bash
cd frontend
npm install
npm run dev
```

Il server di sviluppo parte su `http://localhost:5173`.

### Altri comandi utili

```bash
npm run build    # build di produzione in frontend/dist/
npm run preview  # anteprima della build di produzione
npm run lint     # controllo ESLint
```

---

## Note importanti

- Le cartelle `node_modules/` sono escluse dal repo: esegui `npm install` sia in `blockchain/` che in `frontend/` dopo ogni clone o pull che aggiunge nuove dipendenze.
- Gli artefatti compilati (`blockchain/artifacts/`, `blockchain/cache/`) sono esclusi: esegui `npx hardhat compile` se non sono presenti.
- Non committare mai file `.env` o chiavi private.
