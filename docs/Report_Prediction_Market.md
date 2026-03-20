# Report di Progetto: Piattaforma di Prediction Market

**Corso:** SUPSI — Blockchain Engineering 2026

**Durata stimata:** 6 settimane

**Stack Tecnologico:** Solidity, Hardhat, React/Vite, TailwindCSS, Ethers.js, Node.js

**Scadenza Finale:** Giovedì 23 Aprile 2026, ore 23:59

---

## Introduzione e Obiettivi

Il progetto prevede lo sviluppo completo di una piattaforma decentralizzata (DApp) per un Prediction Market. Il ciclo di vita dello sviluppo è suddiviso in cinque fasi principali che coprono l'intero stack, dalla progettazione architetturale fino al deploy su testnet e alla consegna della documentazione, con un'enfasi particolare sulla presentazione finale.

---

## Fasi di Sviluppo

### Fase 1: Setup & Architettura (11 Marzo – 17 Marzo 2026)

Questa fase iniziale è dedicata alla preparazione delle fondamenta del progetto. Inizia con l'inizializzazione della repository su GitLab, definendo la struttura dei branch e il file `.gitignore`. Successivamente, i lavori si sdoppiano: da un lato la configurazione dell'ambiente blockchain (Hardhat, OpenZeppelin e variabili d'ambiente) e dall'altro il setup del frontend moderno basato su React, Vite, TailwindCSS ed Ethers.js. Contestualmente, verranno redatti i diagrammi architetturali nella cartella `docs/`.

> 📌 **Milestone (17/03/2026):** Ambiente di sviluppo pronto e architettura di sistema formalmente definita.

### Fase 2: Smart Contracts Core (16 Marzo – 1 Aprile 2026)

Il cuore logico della DApp. In questa fase verranno scritti e iterati il contratto principale `PredictionMarket.sol` e il contratto accessorio `ShareToken.sol` (ERC-20, uno per ogni outcome). Lo sviluppo seguirà un ordine logico e sequenziale:

- Strutture dati, mapping ed eventi; contratto `ShareToken.sol` (ERC-20 per ogni outcome, deployato alla creazione del mercato).
- `createMarket()`: per la creazione di nuovi mercati con opzioni, scadenze e indirizzo Chainlink feed opzionale.
- `buyShares()`: per la logica di acquisto quote tramite ETH, con mint dei token ERC-20 corrispondenti.
- `resolveMarket()`: risoluzione ibrida (voting on-chain + Chainlink Data Feed oracle) e `claimPrize()`: distribuzione automatica dei premi con burn dei token vincitori.
- Implementazione di funzioni di lettura (getters) per estrapolare le probabilità implicite.

La fase si conclude con la stesura e l'esecuzione di test completi tramite Hardhat e Chai.

> 📌 **Milestone (01/04/2026):** Smart contracts completati, testati in ogni loro funzione e pronti per l'integrazione.

### Fase 3: Frontend & Web3 (1 Aprile – 13 Aprile 2026)

L'interfaccia utente prende vita integrandosi con i contratti sviluppati. I primi giorni saranno spesi per implementare la connessione al wallet MetaMask tramite Ethers.js e gestire il contesto (Context) dell'applicazione. Successivamente verranno sviluppate le viste principali:

- La **Dashboard** con griglie a card per i mercati attivi, volumi e probabilità.
- La pagina di **Creazione Mercato**, dotata di form e validazioni.
- La pagina di **Dettaglio Mercato**, da cui gli utenti potranno inviare le transazioni di acquisto shares e monitorare le proprie posizioni.
- La sezione per il **"claim"** dei premi a mercato risolto.

Gli ultimi due giorni sono dedicati alla rifinitura estetica (responsive design, dark mode, animazioni).

> 📌 **Milestone (13/04/2026):** Frontend completo, interattivo e integrato con successo con la blockchain locale.

### Fase 4: Deploy & Bonus (13 Aprile – 18 Aprile 2026)

Il sistema passa dall'ambiente locale alla testnet Sepolia, includendo la fondamentale verifica dei contratti su Etherscan. Se le fasi precedenti si sono concluse stabilmente e nei tempi previsti, in questa finestra temporale si svilupperanno le feature Bonus opzionali, come l'integrazione di un Automated Market Maker (AMM) per il pricing dinamico. Si eseguiranno infine i test End-to-End generali e le operazioni di bug fixing.

> 📌 **Milestone (18/04/2026):** Deploy completato su Sepolia e sistema giudicato stabile per l'uso.

### Fase 5: Documentazione & Consegna (19 Aprile – 23 Aprile 2026)

L'ultima fase non prevede nuovo sviluppo, ma si concentra sulla finalizzazione della documentazione e la preparazione alla difesa del progetto. Il `README.md` verrà perfezionato con istruzioni chiare per setup, test e deploy, integrato con gli screenshot della DApp e i diagrammi aggiornati.

Particolare attenzione verrà data alla preparazione della presentazione (che ha un peso del **60%** sul voto), predisponendo una demo live fluida e preparando argomentazioni sull'analisi tra sistemi centralizzati e decentralizzati.

> 📌 **Milestone (23/04/2026):** Tag della versione `v1.0.0`, push finale sul branch main e **CONSEGNA FINALE**.

---

## ⚠️ Note Strategiche e Requisiti

- **Valutazione:** La presentazione incide per il 60% del voto finale. La demo live deve essere impeccabile e preparata nei minimi dettagli.
- **Documentazione Continua:** Sebbene la Fase 5 sia dedicata alla finalizzazione, il README e i commenti al codice devono essere scritti iterativamente durante tutto il ciclo di vita del progetto.
- **Gestione delle Priorità:** Le feature avanzate (come l'ottimizzazione gas dell'AMM) sono strettamente opzionali. L'integrazione di Chainlink per la risoluzione dei mercati fa parte del design core (non opzionale): ogni mercato può essere configurato con un Chainlink Data Feed per la risoluzione ibrida (voting + oracle). Vanno affrontate le feature bonus solo e unicamente se le funzionalità "core" si dimostrano completamente stabili e prive di bug critici.
