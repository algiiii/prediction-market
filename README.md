# molteni-algisi

Prediction market su Ethereum — gli utenti possono creare mercati di previsione, acquistare token ERC-20 che rappresentano quote sugli esiti, e ricevere automaticamente le vincite alla risoluzione. Il pricing dinamico utilizza LMSR (Logarithmic Market Scoring Rule). La risoluzione avviene tramite meccanismo ibrido: votazione on-chain + oracle Chainlink.

Costruito con Solidity, Hardhat 3, React + Vite + Tailwind CSS.

## Requisiti

- [Node.js](https://nodejs.org/) v22 LTS (pinnato via `.nvmrc` — Hardhat non supporta ufficialmente v25)
- npm v10 o superiore

---

## Struttura del progetto

```
molteni-algisi/
├── blockchain/   # Smart contract Solidity + Hardhat 3
├── docs/         # Documentazione architetturale
└── frontend/     # React + Vite + Tailwind CSS
```

---

## Setup iniziale — versione Node.js

Prima di qualsiasi comando Hardhat o npm, esegui dalla root del repo:

```bash
nvm use   # legge .nvmrc, seleziona Node.js v22
```

Questo comando deve essere eseguito ogni volta che apri un nuovo terminale alla root del repo, prima di operare su `blockchain/` o `frontend/`.

### In caso `nvm` non fosse installato (Caso MacOS)
```bash
brew install nvm
mkdir -p ~/.nvm

# Modifica il file zshrc (configurazione terminale)
nano ~/.zshrc

# Incolla queste righe
export NVM_DIR="$HOME/.nvm"
[ -s "/usr/local/opt/nvm/nvm.sh" ] && \. "/usr/local/opt/nvm/nvm.sh"
[ -s "/usr/local/opt/nvm/etc/bash_completion.d/nvm" ] && \. "/usr/local/opt/nvm/etc/bash_completion.d/nvm"

# Esci e ricarica la configurazione
source ~/.zshrc
```

Per verificare che ora sia presente:
```bash
nvm --version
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

Equivalentemente, da `blockchain/`:

```bash
npm test   # delega a npx hardhat test
```

> **Tip Hardhat 3:** i runner di test possono essere eseguiti separatamente con:
> ```bash
> npx hardhat test solidity   # test Solidity (Foundry-style)
> npx hardhat test mocha      # test TypeScript con ethers.js
> ```

### Deploy su rete locale simulata

I moduli di deploy verranno aggiunti nella Phase 2 quando i contratti del prediction market saranno pronti.

### Deploy su Sepolia (testnet)

Imposta la chiave privata del tuo account (deve avere ETH su Sepolia):

```bash
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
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

## Documentazione architetturale

La documentazione di architettura si trova nella cartella `docs/`:

---

## Note importanti

- Le cartelle `node_modules/` sono escluse dal repo: esegui `npm install` sia in `blockchain/` che in `frontend/` dopo ogni clone o pull che aggiunge nuove dipendenze.
- Gli artefatti compilati (`blockchain/artifacts/`, `blockchain/cache/`) sono esclusi: esegui `npx hardhat compile` se non sono presenti.
- Non committare mai file `.env` o chiavi private.
