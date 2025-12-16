// ==========================
// BLACKJACK SCRIPT
// ==========================

// Spielvariablen
let dealerSum = 0;
let yourSum = 0;

let dealerAceCount = 0;
let yourAceCount = 0;

let hidden; // Versteckte Dealer-Karte
let deck;

let canHit = true; // Spieler darf ziehen

let chips = 100; // Start-Chips
let betAmount = 10; // Start-Einsatz

// ==========================
// BEIM LADEN DER SEITE
// ==========================
window.onload = function () {
    // --- Chips aus LocalStorage laden ---
    const savedChips = localStorage.getItem("chips");
    if (savedChips !== null) chips = parseInt(savedChips);
    if (chips <= 0) chips = 100;

    // --- Buttons initialisieren ---
    document.getElementById("hit").onclick = hit;
    document.getElementById("stay").onclick = stay;
    document.getElementById("double-down").onclick = doubleDown;
    document.getElementById("new-deal").onclick = startNewRound;

    document.getElementById("bet-input").addEventListener("input", function () {
        betAmount = getBet();
        updateChips(""); // Anzeige aktualisieren
    });

    // --- Start der ersten Runde ---
    startNewRound();

    // --- Hintergrundmusik vorbereiten ---
    const music = document.getElementById("bg-music");
    music.volume = 0.3;

    // Musik erst nach erster Nutzerinteraktion starten
    document.body.addEventListener("click", function playMusicOnce() {
        music.play().catch(err => console.log("Musik konnte nicht gestartet werden:", err));
        document.body.removeEventListener("click", playMusicOnce);
    });
};

// ==========================
// HILFSFUNKTIONEN
// ==========================

// Einsatz aus Inputfeld holen, validieren
function getBet() {
    let input = document.getElementById("bet-input");
    let value = parseInt(input.value);
    if (isNaN(value) || value < 5) value = 5;
    if (value > 100) value = 100;
    if (value > chips) value = chips;
    return value;
}

// Neues Spiel / neue Runde starten
function startNewRound() {
    betAmount = getBet();

    dealerSum = 0;
    yourSum = 0;
    dealerAceCount = 0;
    yourAceCount = 0;
    canHit = true;

    document.getElementById("dealer-cards").innerHTML =
        '<img id="hidden" src="./cards/BACK.png">';
    document.getElementById("your-cards").innerHTML = "";

    document.getElementById("dealer-sum").innerText = "";
    document.getElementById("your-sum").innerText = "";

    buildDeck();
    shuffleDeck();
    startGame();
    updateChips(""); // Ohne Gewinner
}

// Kartendeck erstellen
function buildDeck() {
    let values = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    let types = ["C", "D", "H", "S"];
    deck = [];
    for (let t of types) {
        for (let v of values) {
            deck.push(v + "-" + t);
        }
    }
}

// Kartendeck mischen
function shuffleDeck() {
    for (let i = 0; i < deck.length; i++) {
        let j = Math.floor(Math.random() * deck.length);
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}

// Spiel starten: Dealer versteckte Karte ziehen, Spieler zwei Karten
function startGame() {
    hidden = deck.pop();
    dealerSum = getValue(hidden);
    dealerAceCount = checkAce(hidden);

    dealAnimatedCards(2); // Spieler bekommt 2 Karten
}

// Karten animiert austeilen (korrigierte Version)
function dealAnimatedCards(num) {
    for (let i = 0; i < num; i++) {
        let card = deck.pop();
        let img = document.createElement("img");
        img.src = "./cards/" + card + ".png";
        img.style.transform = "translateY(-100px)";
        img.style.opacity = 0;
        document.getElementById("your-cards").append(img);

        // Animation mit leichter Verzögerung
        setTimeout(() => {
            img.style.transition = "all 0.5s ease";
            img.style.transform = "translateY(0)";
            img.style.opacity = 1;
        }, 50 + i * 150);

        yourSum += getValue(card);
        yourAceCount += checkAce(card);
    }

    // Summe direkt anzeigen
    document.getElementById("your-sum").innerText = yourSum;
}

// Spieler zieht Karte
function drawPlayerCard() {
    let card = deck.pop();
    let img = document.createElement("img");
    img.src = "./cards/" + card + ".png";
    img.style.transform = "translateY(-100px)";
    img.style.opacity = 0;
    document.getElementById("your-cards").append(img);

    setTimeout(() => {
        img.style.transition = "all 0.5s ease";
        img.style.transform = "translateY(0)";
        img.style.opacity = 1;
    }, 50);

    yourSum += getValue(card);
    yourAceCount += checkAce(card);
}

// Spieler klickt "Hit"
function hit() {
    if (!canHit) return;
    drawPlayerCard();
    yourSum = reduceAce(yourSum, yourAceCount);
    document.getElementById("your-sum").innerText = yourSum;
    if (yourSum > 21) canHit = false;
}

// Spieler klickt "Double Down"
function doubleDown() {
    if (!canHit || chips < betAmount) return;
    chips -= betAmount;
    betAmount *= 2;
    drawPlayerCard();
    yourSum = reduceAce(yourSum, yourAceCount);
    document.getElementById("your-sum").innerText = yourSum;
    canHit = false;
    stay();
}

// Spieler klickt "Stay"
function stay() {
    canHit = false;
    document.getElementById("hidden").src = "./cards/" + hidden + ".png";

    while (dealerSum < 17) {
        let card = deck.pop();
        let img = document.createElement("img");
        img.src = "./cards/" + card + ".png";
        img.style.transform = "translateY(-100px)";
        img.style.opacity = 0;
        document.getElementById("dealer-cards").append(img);
        setTimeout(() => {
            img.style.transition = "all 0.5s ease";
            img.style.transform = "translateY(0)";
            img.style.opacity = 1;
        }, 50);

        dealerSum += getValue(card);
        dealerAceCount += checkAce(card);
        dealerSum = reduceAce(dealerSum, dealerAceCount);
    }

    yourSum = reduceAce(yourSum, yourAceCount);

    let winner = "";

    if (yourSum > 21) {
        winner = "Dealer";
        chips -= betAmount;
    } else if (dealerSum > 21) {
        winner = "Spieler";
        chips += betAmount;
    } else if (yourSum > dealerSum) {
        winner = "Spieler";
        chips += betAmount;
    } else {
        winner = "Dealer";
        chips -= betAmount;
    }

    // Chips auf 0 prüfen → Reset
    if (chips <= 0) {
        chips = 100;
        alert("Du hast keine Chips mehr! Chips wurden auf 100 zurückgesetzt.");
    }

    localStorage.setItem("chips", chips);

    document.getElementById("dealer-sum").innerText = dealerSum;
    document.getElementById("your-sum").innerText = yourSum;

    updateChips(winner);
}

// Anzeige aktualisieren
function updateChips(winner) {
    let text = "";
    if (winner) text += winner + " gewinnt | ";
    text += `Chips: ${chips} | Einsatz: ${betAmount}`;
    document.getElementById("results").innerText = text;
}

// Kartenwert ermitteln
function getValue(card) {
    let value = card.split("-")[0];
    if (isNaN(value)) return value === "A" ? 11 : 10;
    return parseInt(value);
}

// Prüfen, ob Karte ein Ass ist
function checkAce(card) {
    return card[0] === "A" ? 1 : 0;
}

// Ass-Wert anpassen, falls Summe > 21
function reduceAce(sum, aceCount) {
    while (sum > 21 && aceCount > 0) {
        sum -= 10;
        aceCount--;
    }
    return sum;
}
