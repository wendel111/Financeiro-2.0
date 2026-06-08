const CARDS_KEY = "fincontrol_credit_cards";

let cards = loadCards();

export function getCards() {
    return cards;
}

export function saveCard(card) {
    cards.push(card);
    saveCards();
}

export function removeCard(id) {
    cards = cards.filter(card => card.id !== id);
    saveCards();
}

function saveCards() {
    localStorage.setItem(
        CARDS_KEY,
        JSON.stringify(cards)
    );
}

function loadCards() {
    const data = localStorage.getItem(CARDS_KEY);

    return data ? JSON.parse(data) : [];
}