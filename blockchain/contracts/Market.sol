// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

contract MarketContract {
    /* un mercato è diviso in 3 parti:
        - apertura con relativa domanda e poll iniziale
        - tempo per gli altri utenti di rispondere alla domanda comprando token
        - votazione chiusa e viene data la risposta
    */

    enum MarketState {
        Open,
        Active,
        Closed
    }

    struct Market {
        // ID unico autoincrementale
        uint id;
        // Indirizzo di chi inserisce il mercato
        address opener;
        // Prediction su cui scommettere
        string question;
        // Stato attuale del mercato
        MarketState currentState;
        // Opzioni possibili per la prediction (si, no...)
        string[] options;
        // mapping che rappresenta indirizzo_utente --> cosa ha votato
        mapping(address => uint) votes;
        // dato l'indice di opzione --> quanti voti ha ricevuto
        mapping(uint => uint) optionVotes;
        uint winningOption;
        bool resolved;
    }

    // Identificatore univoco per mercato
    uint private uid;
    // Mapping per trovare con l'id (sopra) un mercato
    mapping(uint => Market) public markets;

    function createMarket(string memory _question, string[] memory _options) public {
        require(_options.length >= 2, "2 or more options are required");

        // Incremento l'ID incrementale
        uid++;

        // Setto i cambi della struct appena creata
        Market storage m = markets[uid];
        m.id = uid;
        m.opener = msg.sender;
        m.question = _question;

        // FIXME: da valutare se tenere lo stato aperto ma NON attivo. In caso openMarket andrebbe cancellata
        m.currentState = MarketState.Open;

        // Per caricare l'array devo scorrerlo tutto e caricare a 1 a 1
        for (uint i = 0; i < _options.length; i++) {
            m.options.push(_options[i]);
        }
    }

    function openMarket(uint _id) public {
        // Vado a prendere il mercato in questione dal mapping
        Market storage m = markets[_id];

        require(msg.sender == m.opener, "Only the owner of the market can open it");
        require(m.currentState == MarketState.Open, "Market already active");

        // Attivo il mercato
        m.currentState = MarketState.Active;
    }
}
