import { useState, useCallback } from "react";
import { ethers } from "ethers";
import { ABI } from "./abi.js";

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

// useContract — hook React per la connessione al wallet e all'interazione col contratto.
//
// Esporta:
//   address      — indirizzo wallet connesso (null se non connesso)
//   connect      — funzione per richiedere la connessione a MetaMask
//   contract     — istanza Contract con signer (per le transazioni write)
//   readContract — istanza Contract read-only con provider (per le chiamate view)
//   isConnected  — boolean true se il wallet e' connesso
//   error        — eventuale messaggio di errore
export function useContract() {
  const [state, setState] = useState({
    provider: null,
    signer: null,
    contract: null,
    readContract: null,
    address: null,
    error: null,
  });

  const connect = useCallback(async () => {
    // Controlla che MetaMask (o un provider EIP-1193 compatibile) sia presente.
    if (!window.ethereum) {
      setState((s) => ({ ...s, error: "MetaMask non trovato. Installa l'estensione MetaMask." }));
      return;
    }

    try {
      // Richiede l'accesso agli account dell'utente tramite MetaMask.
      await window.ethereum.request({ method: "eth_requestAccounts" });

      // BrowserProvider e' il wrapper ethers v6 per window.ethereum.
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      // Istanza con signer: usata per le transazioni (createMarket, buyShares, ecc.)
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      // Istanza read-only con provider: usata per le chiamate view (getMarketInfo, ecc.)
      const readContract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

      setState({ provider, signer, contract, readContract, address, error: null });
    } catch (err) {
      setState((s) => ({
        ...s,
        error: err.message ?? "Connessione fallita",
      }));
    }
  }, []);

  return {
    address: state.address,
    connect,
    contract: state.contract,
    readContract: state.readContract,
    isConnected: Boolean(state.address),
    error: state.error,
  };
}

// callStub — wrapper per le chiamate a funzioni stub del contratto.
//
// Gestisce tre casi:
//   1. Successo: ritorna { ok: true, result }
//   2. Funzione stub (revert "Not implemented"): ritorna { ok: false, notImplemented: true }
//   3. Altro errore: ritorna { ok: false, error: messaggio }
export async function callStub(fn) {
  try {
    const result = await fn();
    return { ok: true, result };
  } catch (err) {
    const msg = err?.reason ?? err?.message ?? String(err);
    if (msg.toLowerCase().includes("not implemented")) {
      return { ok: false, notImplemented: true };
    }
    return { ok: false, error: msg };
  }
}
