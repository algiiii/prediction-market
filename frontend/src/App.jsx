import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useContract, callStub } from "./useContract.js";
import {
  Box,
  Flex,
  Grid,
  VStack,
  Center,
  Heading,
  Text,
  Button,
  Input,
  Badge,
  Alert,
  AlertRoot,
  AlertIndicator,
  AlertTitle,
  ProgressRoot,
  ProgressTrack,
  ProgressRange,
  NativeSelectRoot,
  NativeSelectField,
  NativeSelectIndicator,
} from "@chakra-ui/react";

// Trunca un indirizzo Ethereum: mostra i primi 6 e gli ultimi 4 caratteri.
// Esempio: 0x1234...5678
function truncateAddress(addr) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

// Converte un timestamp Unix (secondi) in una stringa data leggibile.
function formatDeadline(timestamp) {
  if (!timestamp) return "—";
  return new Date(Number(timestamp) * 1000).toLocaleString("it-IT");
}

// Determina lo stato del mercato: Risolto / Scaduto / Attivo.
function marketStatus(market) {
  if (market.resolved) return "Risolto";
  if (Number(market.deadline) * 1000 < Date.now()) return "Scaduto";
  return "Attivo";
}

// Restituisce il colorScheme Chakra per il badge di stato.
function statusColorScheme(status) {
  if (status === "Risolto") return "green";
  if (status === "Scaduto") return "red";
  return "blue";
}

// Componente per i messaggi inline di feedback (successo / errore / avviso).
function Message({ type, text }) {
  if (!text) return null;
  const statusMap = { success: "success", error: "error", warn: "warning" };
  const status = statusMap[type] ?? "warning";
  return (
    <Alert.Root status={status} mt={2} borderRadius="md" fontSize="sm">
      <Alert.Indicator />
      <Alert.Title>{text}</Alert.Title>
    </Alert.Root>
  );
}

// -------------------------------------------------------------------------
// Componente principale
// -------------------------------------------------------------------------
export default function App() {
  const { address, connect, contract, readContract, isConnected, error: walletError } = useContract();

  // Lista dei mercati caricati dal contratto.
  const [markets, setMarkets] = useState([]);
  const [loadingMarkets, setLoadingMarkets] = useState(false);

  // Mercato attualmente selezionato per il pannello dettaglio.
  const [selectedMarketId, setSelectedMarketId] = useState(null);
  const [selectedMarket, setSelectedMarket] = useState(null);
  const [marketPrices, setMarketPrices] = useState([]);

  // Stato del form "Crea mercato".
  const [createForm, setCreateForm] = useState({
    question: "",
    options: "",
    deadline: "",
    eth: "0.01",
  });
  const [createMsg, setCreateMsg] = useState(null); // { type, text }

  // Stato per le azioni sul mercato selezionato.
  const [buyForm, setBuyForm] = useState({ outcome: 0, eth: "0.01" });
  const [voteForm, setVoteForm] = useState({ outcome: 0 });
  const [actionMsg, setActionMsg] = useState(null); // { type, text }
  const [actionLoading, setActionLoading] = useState(false);

  // -------------------------------------------------------------------------
  // Caricamento mercati
  // -------------------------------------------------------------------------
  const loadMarkets = useCallback(async () => {
    // Serve almeno un provider (read-only) per leggere i dati.
    if (!readContract) return;

    setLoadingMarkets(true);
    try {
      const nextId = await readContract.nextMarketId();
      const count = Number(nextId);
      const results = [];
      for (let i = 0; i < count; i++) {
        try {
          const info = await readContract.getMarketInfo(i);
          results.push({
            id: i,
            question: info[0],
            options: info[1],
            shareTokens: info[2],
            deadline: info[3],
            totalPool: info[4],
            resolved: info[5],
            winningOutcome: info[6],
            creator: info[7],
            b: info[8],
            chainlinkFeed: info[9],
          });
        } catch {
          // Salta mercati non leggibili (es. ID non ancora esistente).
        }
      }
      setMarkets(results);
    } catch (err) {
      console.error("Errore nel caricamento dei mercati:", err);
    } finally {
      setLoadingMarkets(false);
    }
  }, [readContract]);

  // Ricarica i mercati ogni volta che il wallet viene connesso.
  useEffect(() => {
    if (readContract) {
      loadMarkets();
    }
  }, [readContract, loadMarkets]);

  // -------------------------------------------------------------------------
  // Caricamento dettaglio mercato selezionato
  // -------------------------------------------------------------------------
  const loadMarketDetail = useCallback(async (id) => {
    if (!readContract) return;
    try {
      const info = await readContract.getMarketInfo(id);
      const market = {
        id,
        question: info[0],
        options: info[1],
        shareTokens: info[2],
        deadline: info[3],
        totalPool: info[4],
        resolved: info[5],
        winningOutcome: info[6],
        creator: info[7],
        b: info[8],
        chainlinkFeed: info[9],
      };
      setSelectedMarket(market);

      // Recupera i prezzi in scala 1e18 e convertili in percentuale.
      const rawPrices = await readContract.getMarketPrices(id);
      const percentages = rawPrices.map((p) => (Number(p) / 1e16).toFixed(1));
      setMarketPrices(percentages);
    } catch (err) {
      console.error("Errore nel caricamento del dettaglio mercato:", err);
    }
  }, [readContract]);

  const selectMarket = useCallback((id) => {
    setSelectedMarketId(id);
    setActionMsg(null);
    setBuyForm({ outcome: 0, eth: "0.01" });
    setVoteForm({ outcome: 0 });
    loadMarketDetail(id);
  }, [loadMarketDetail]);

  // -------------------------------------------------------------------------
  // Creazione mercato
  // -------------------------------------------------------------------------
  async function handleCreateMarket(e) {
    e.preventDefault();
    setCreateMsg(null);

    if (!isConnected) {
      setCreateMsg({ type: "warn", text: "Connetti prima il tuo wallet." });
      return;
    }

    const options = createForm.options
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);

    if (options.length < 2) {
      setCreateMsg({ type: "error", text: "Inserisci almeno 2 opzioni separate da virgola." });
      return;
    }

    const deadlineTs = Math.floor(new Date(createForm.deadline).getTime() / 1000);
    if (isNaN(deadlineTs) || deadlineTs <= Math.floor(Date.now() / 1000)) {
      setCreateMsg({ type: "error", text: "La scadenza deve essere nel futuro." });
      return;
    }

    try {
      const tx = await contract.createMarket(
        createForm.question,
        options,
        deadlineTs,
        ethers.ZeroAddress,  // chainlinkFeed = address(0)
        [],                  // priceThresholds vuoto
        { value: ethers.parseEther(createForm.eth) }
      );
      const receipt = await tx.wait();

      // Estrae il marketId dall'evento MarketCreated emesso nella transazione.
      let marketId = "?";
      if (receipt && receipt.logs) {
        for (const log of receipt.logs) {
          try {
            const parsed = contract.interface.parseLog(log);
            if (parsed && parsed.name === "MarketCreated") {
              marketId = parsed.args.marketId.toString();
              break;
            }
          } catch {
            // Log non parsabile, ignora.
          }
        }
      }

      setCreateMsg({ type: "success", text: `Mercato creato con successo! ID: ${marketId}` });
      setCreateForm({ question: "", options: "", deadline: "", eth: "0.01" });
      await loadMarkets();
    } catch (err) {
      const msg = err?.reason ?? err?.message ?? String(err);
      setCreateMsg({ type: "error", text: `Errore: ${msg}` });
    }
  }

  // -------------------------------------------------------------------------
  // Azioni sul mercato selezionato (con callStub)
  // -------------------------------------------------------------------------
  function showStubResult(result, successText) {
    if (result.notImplemented) {
      setActionMsg({ type: "warn", text: "Funzione non ancora implementata (stub)" });
    } else if (result.ok) {
      setActionMsg({ type: "success", text: successText });
      // Ricarica i dati del mercato dopo un'azione riuscita.
      loadMarketDetail(selectedMarketId);
      loadMarkets();
    } else {
      setActionMsg({ type: "error", text: `Errore: ${result.error}` });
    }
  }

  async function handleBuyShares(e) {
    e.preventDefault();
    if (!isConnected) { setActionMsg({ type: "warn", text: "Connetti prima il tuo wallet." }); return; }
    setActionLoading(true);
    setActionMsg(null);
    const result = await callStub(() =>
      contract.buyShares(selectedMarketId, buyForm.outcome, {
        value: ethers.parseEther(buyForm.eth),
      })
    );
    setActionLoading(false);
    showStubResult(result, "Quote acquistate con successo!");
  }

  async function handleVote(e) {
    e.preventDefault();
    if (!isConnected) { setActionMsg({ type: "warn", text: "Connetti prima il tuo wallet." }); return; }
    setActionLoading(true);
    setActionMsg(null);
    const result = await callStub(() =>
      contract.vote(selectedMarketId, voteForm.outcome)
    );
    setActionLoading(false);
    showStubResult(result, "Voto registrato con successo!");
  }

  async function handleResolve() {
    if (!isConnected) { setActionMsg({ type: "warn", text: "Connetti prima il tuo wallet." }); return; }
    setActionLoading(true);
    setActionMsg(null);
    const result = await callStub(() =>
      contract.resolveMarket(selectedMarketId)
    );
    setActionLoading(false);
    showStubResult(result, "Mercato risolto con successo!");
  }

  async function handleClaim() {
    if (!isConnected) { setActionMsg({ type: "warn", text: "Connetti prima il tuo wallet." }); return; }
    setActionLoading(true);
    setActionMsg(null);
    const result = await callStub(() =>
      contract.claimPrize(selectedMarketId)
    );
    setActionLoading(false);
    showStubResult(result, "Premio riscosso con successo!");
  }

  async function handleRefund() {
    if (!isConnected) { setActionMsg({ type: "warn", text: "Connetti prima il tuo wallet." }); return; }
    setActionLoading(true);
    setActionMsg(null);
    const result = await callStub(() =>
      contract.refundMarket(selectedMarketId)
    );
    setActionLoading(false);
    showStubResult(result, "Rimborso eseguito con successo!");
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <Box minH="100vh" bg="gray.50" display="flex" flexDir="column">

      {/* 1. Header */}
      <Flex
        as="header"
        bg="white"
        borderBottomWidth="1px"
        borderColor="gray.200"
        px={6}
        py={4}
        align="center"
        justify="space-between"
      >
        <Heading size="md" color="gray.900">Prediction Market</Heading>
        <Box>
          {isConnected ? (
            <Badge
              colorPalette="green"
              px={3}
              py={1}
              borderRadius="full"
              fontFamily="mono"
              fontSize="sm"
            >
              {truncateAddress(address)}
            </Badge>
          ) : (
            <Button colorPalette="blue" size="sm" onClick={connect}>
              Connetti Wallet
            </Button>
          )}
        </Box>
      </Flex>

      {/* Errori wallet */}
      {walletError && (
        <Alert.Root status="error" mx={6} mt={4} borderRadius="md">
          <Alert.Indicator />
          <Alert.Title>{walletError}</Alert.Title>
        </Alert.Root>
      )}

      {/* Layout principale a griglia */}
      <Grid
        templateColumns={{ base: "1fr", lg: "1fr 2fr" }}
        gap={6}
        p={6}
        flex="1"
      >

        {/* Colonna sinistra: form creazione + lista mercati */}
        <VStack gap={6} align="stretch">

          {/* 2. Form creazione mercato */}
          <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="xl" p={5}>
            <Heading size="sm" color="gray.800" mb={4}>Crea Mercato</Heading>
            <form onSubmit={handleCreateMarket}>
              <VStack gap={3} align="stretch">

                <Box>
                  <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={1}>Domanda</Text>
                  <Input
                    size="sm"
                    required
                    placeholder="Es. Il prezzo di ETH supera 5000 USD?"
                    value={createForm.question}
                    onChange={(e) => setCreateForm((f) => ({ ...f, question: e.target.value }))}
                  />
                </Box>

                <Box>
                  <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={1}>
                    Opzioni <Text as="span" color="gray.400">(separate da virgola)</Text>
                  </Text>
                  <Input
                    size="sm"
                    required
                    placeholder="Si, No"
                    value={createForm.options}
                    onChange={(e) => setCreateForm((f) => ({ ...f, options: e.target.value }))}
                  />
                </Box>

                <Box>
                  <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={1}>Scadenza</Text>
                  <Input
                    size="sm"
                    type="datetime-local"
                    required
                    value={createForm.deadline}
                    onChange={(e) => setCreateForm((f) => ({ ...f, deadline: e.target.value }))}
                  />
                </Box>

                <Box>
                  <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={1}>ETH iniziale</Text>
                  <Input
                    size="sm"
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={createForm.eth}
                    onChange={(e) => setCreateForm((f) => ({ ...f, eth: e.target.value }))}
                  />
                </Box>

                <Button type="submit" colorPalette="blue" size="sm" width="full">
                  Crea Mercato
                </Button>

                {createMsg && <Message type={createMsg.type} text={createMsg.text} />}
              </VStack>
            </form>
          </Box>

          {/* 3. Lista mercati */}
          <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="xl" p={5}>
            <Flex align="center" justify="space-between" mb={4}>
              <Heading size="sm" color="gray.800">Mercati</Heading>
              <Button
                variant="ghost"
                size="xs"
                colorPalette="blue"
                onClick={loadMarkets}
                disabled={!readContract || loadingMarkets}
              >
                {loadingMarkets ? "Caricamento..." : "Aggiorna"}
              </Button>
            </Flex>

            {!readContract && (
              <Text fontSize="sm" color="gray.500" textAlign="center" py={4}>
                Connetti il wallet per vedere i mercati.
              </Text>
            )}

            {readContract && markets.length === 0 && !loadingMarkets && (
              <Text fontSize="sm" color="gray.500" textAlign="center" py={4}>
                Nessun mercato disponibile.
              </Text>
            )}

            <VStack gap={2} align="stretch">
              {markets.map((m) => {
                const status = marketStatus(m);
                const isSelected = selectedMarketId === m.id;
                return (
                  <Box
                    key={m.id}
                    as="button"
                    onClick={() => selectMarket(m.id)}
                    width="full"
                    textAlign="left"
                    borderWidth="1px"
                    borderRadius="lg"
                    px={3}
                    py={3}
                    fontSize="sm"
                    cursor="pointer"
                    bg={isSelected ? "blue.50" : "white"}
                    borderColor={isSelected ? "blue.400" : "gray.200"}
                    _hover={{ borderColor: isSelected ? "blue.400" : "gray.300" }}
                    transition="all 0.15s"
                  >
                    <Flex align="flex-start" justify="space-between" gap={2}>
                      <Text fontWeight="medium" color="gray.800" lineHeight="short">
                        #{m.id} {m.question}
                      </Text>
                      <Badge colorPalette={statusColorScheme(status)} flexShrink={0} fontSize="xs">
                        {status}
                      </Badge>
                    </Flex>
                    <Flex mt={1} gap={3} fontSize="xs" color="gray.500">
                      <Text>Pool: {ethers.formatEther(m.totalPool)} ETH</Text>
                      <Text>Scade: {formatDeadline(m.deadline)}</Text>
                    </Flex>
                  </Box>
                );
              })}
            </VStack>
          </Box>
        </VStack>

        {/* Colonna destra: dettaglio mercato */}
        <Box>
          {!selectedMarket ? (
            <Center
              bg="white"
              borderWidth="1px"
              borderColor="gray.200"
              borderRadius="xl"
              p={10}
              h="full"
              minH="200px"
            >
              <Text color="gray.400" fontSize="sm">
                Seleziona un mercato dalla lista per vedere i dettagli.
              </Text>
            </Center>
          ) : (
            <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="xl" p={6}>
              <VStack gap={6} align="stretch">

                {/* 4. Intestazione dettaglio */}
                <Box>
                  <Flex align="flex-start" justify="space-between" gap={3}>
                    <Heading size="md" color="gray.900" lineHeight="short">
                      {selectedMarket.question}
                    </Heading>
                    <Badge
                      colorPalette={statusColorScheme(marketStatus(selectedMarket))}
                      flexShrink={0}
                      px={2}
                      py={1}
                      borderRadius="full"
                      fontSize="xs"
                    >
                      {marketStatus(selectedMarket)}
                    </Badge>
                  </Flex>

                  <Grid templateColumns="auto 1fr" gap={2} mt={3} fontSize="sm" color="gray.600">
                    <Text color="gray.400">Creatore</Text>
                    <Text fontFamily="mono">{truncateAddress(selectedMarket.creator)}</Text>
                    <Text color="gray.400">Scadenza</Text>
                    <Text>{formatDeadline(selectedMarket.deadline)}</Text>
                    <Text color="gray.400">Pool totale</Text>
                    <Text>{ethers.formatEther(selectedMarket.totalPool)} ETH</Text>
                  </Grid>
                </Box>

                {/* Probabilita' degli esiti */}
                <Box>
                  <Heading size="xs" color="gray.700" mb={3}>Probabilita&apos; degli esiti</Heading>
                  <VStack gap={2} align="stretch">
                    {selectedMarket.options.map((opt, i) => (
                      <Box key={i}>
                        <Flex justify="space-between" fontSize="sm" mb={1}>
                          <Text color="gray.700">{opt}</Text>
                          <Text fontWeight="medium" color="gray.900">
                            {marketPrices[i] !== undefined ? `${marketPrices[i]}%` : "—"}
                          </Text>
                        </Flex>
                        <ProgressRoot
                          value={marketPrices[i] ? Number(marketPrices[i]) : 0}
                          size="sm"
                          colorPalette="blue"
                          borderRadius="full"
                        >
                          <ProgressTrack borderRadius="full">
                            <ProgressRange />
                          </ProgressTrack>
                        </ProgressRoot>
                      </Box>
                    ))}
                  </VStack>
                </Box>

                {/* 5. Azioni */}
                <Box>
                  <Heading size="xs" color="gray.700" mb={3}>Azioni</Heading>

                  {/* Griglia azioni principali */}
                  <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={4}>

                    {/* Acquista quote */}
                    <Box borderWidth="1px" borderColor="gray.200" borderRadius="lg" p={4}>
                      <Heading size="xs" color="gray.800" mb={3}>Acquista Quote</Heading>
                      <form onSubmit={handleBuyShares}>
                        <VStack gap={2} align="stretch">
                          <NativeSelectRoot size="sm">
                            <NativeSelectField
                              value={buyForm.outcome}
                              onChange={(e) => setBuyForm((f) => ({ ...f, outcome: Number(e.target.value) }))}
                            >
                              {selectedMarket.options.map((opt, i) => (
                                <option key={i} value={i}>{opt}</option>
                              ))}
                            </NativeSelectField>
                            <NativeSelectIndicator />
                          </NativeSelectRoot>
                          <Input
                            size="sm"
                            type="number"
                            min="0.001"
                            step="0.001"
                            value={buyForm.eth}
                            onChange={(e) => setBuyForm((f) => ({ ...f, eth: e.target.value }))}
                            placeholder="ETH da spendere"
                          />
                          <Button
                            type="submit"
                            colorPalette="blue"
                            size="sm"
                            width="full"
                            disabled={actionLoading}
                          >
                            Acquista
                          </Button>
                        </VStack>
                      </form>
                    </Box>

                    {/* Vota */}
                    <Box borderWidth="1px" borderColor="gray.200" borderRadius="lg" p={4}>
                      <Heading size="xs" color="gray.800" mb={3}>Vota Esito</Heading>
                      <form onSubmit={handleVote}>
                        <VStack gap={2} align="stretch">
                          <NativeSelectRoot size="sm">
                            <NativeSelectField
                              value={voteForm.outcome}
                              onChange={(e) => setVoteForm({ outcome: Number(e.target.value) })}
                            >
                              {selectedMarket.options.map((opt, i) => (
                                <option key={i} value={i}>{opt}</option>
                              ))}
                            </NativeSelectField>
                            <NativeSelectIndicator />
                          </NativeSelectRoot>
                          <Button
                            type="submit"
                            colorPalette="purple"
                            size="sm"
                            width="full"
                            disabled={actionLoading}
                          >
                            Vota
                          </Button>
                        </VStack>
                      </form>
                    </Box>

                    {/* Risolvi mercato */}
                    <Box borderWidth="1px" borderColor="gray.200" borderRadius="lg" p={4}>
                      <Heading size="xs" color="gray.800" mb={3}>Risolvi Mercato</Heading>
                      <Text fontSize="xs" color="gray.500" mb={3}>
                        Risolve il mercato calcolando l&apos;esito vincente tramite voti o oracolo.
                      </Text>
                      <Button
                        colorPalette="orange"
                        size="sm"
                        width="full"
                        disabled={actionLoading}
                        onClick={handleResolve}
                      >
                        Risolvi
                      </Button>
                    </Box>

                    {/* Riscuoti premio */}
                    <Box borderWidth="1px" borderColor="gray.200" borderRadius="lg" p={4}>
                      <Heading size="xs" color="gray.800" mb={3}>Riscuoti Premio</Heading>
                      <Text fontSize="xs" color="gray.500" mb={3}>
                        Brucia i token vincenti e incassa la quota ETH proporzionale.
                      </Text>
                      <Button
                        colorPalette="green"
                        size="sm"
                        width="full"
                        disabled={actionLoading}
                        onClick={handleClaim}
                      >
                        Riscuoti
                      </Button>
                    </Box>
                  </Grid>

                  {/* Rimborso (azione secondaria) */}
                  <Flex
                    align="center"
                    justify="space-between"
                    borderWidth="1px"
                    borderColor="gray.200"
                    borderRadius="lg"
                    p={3}
                    mt={3}
                  >
                    <Box>
                      <Text fontSize="sm" fontWeight="medium" color="gray.700">Rimborso Mercato</Text>
                      <Text fontSize="xs" color="gray.400">
                        Disponibile se il mercato non e&apos; risolto entro 7 giorni dalla scadenza.
                      </Text>
                    </Box>
                    <Button
                      colorPalette="gray"
                      size="sm"
                      flexShrink={0}
                      disabled={actionLoading}
                      onClick={handleRefund}
                    >
                      Rimborsa
                    </Button>
                  </Flex>

                  {/* Messaggi feedback azioni */}
                  {actionMsg && <Message type={actionMsg.type} text={actionMsg.text} />}
                </Box>
              </VStack>
            </Box>
          )}
        </Box>
      </Grid>
    </Box>
  );
}
