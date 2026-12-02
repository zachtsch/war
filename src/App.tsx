import { useState } from "react";
import { CardImage, type Card } from "./Card";

const ranks: Card["rank"][] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "T",
  "J",
  "Q",
  "K",
  "A",
];

const suits: Card["suit"][] = ["C", "D", "H", "S"];

//make 52 cards
function createDeck(): Card[] {
  return suits.flatMap((suit) => ranks.map((rank) => ({ rank, suit })));
}

function shuffle(deck: Card[]): Card[] {
  const cards = [...deck];

  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  return cards;
}

function cardValue(card: Card): number {
  return ranks.indexOf(card.rank);
}

function App() {
  const [playerDeck, setPlayerDeck] = useState<Card[]>([]);
  const [computerDeck, setComputerDeck] = useState<Card[]>([]);

  const [playerCard, setPlayerCard] = useState<Card | null>(null);
  const [computerCard, setComputerCard] = useState<Card | null>(null);

  const [pot, setPot] = useState<Card[]>([]);
  const [war, setWar] = useState(false);
  const [message, setMessage] = useState("Start a new game!");
  const [round, setRound] = useState(0);

  function newGame() {
    const deck = shuffle(createDeck());

    setPlayerDeck(deck.slice(0, 3));
    setComputerDeck(deck.slice(3, 6));

    setPlayerCard(null);
    setComputerCard(null);
    setPot([]);
    setWar(false);
    setRound(0);
    setMessage("Let's play!");
  }

  function playRound() {
    const player = [...playerDeck];
    const computer = [...computerDeck];
    const pile = [...pot];

    const required = war ? 4 : 1;

    if (player.length < required || computer.length < required) {
      if (player.length < required && computer.length < required) {
        setMessage("It's a draw!");
      } else if (player.length < required) {
        setMessage("Computer wins the game!");
        setComputerDeck([...computer, ...player, ...pile]);
        setPlayerDeck([]);
      } else {
        setMessage("You win the game!");
        setPlayerDeck([...player, ...computer, ...pile]);
        setComputerDeck([]);
      }

      setPot([]);
      setWar(false);
      return;
    }

    // During war, each player places three cards face down.
    if (war) {
      pile.push(...player.splice(0, 3));
      pile.push(...computer.splice(0, 3));
    }

    const p = player.shift()!;
    const c = computer.shift()!;

    pile.push(p, c);

    setPlayerCard(p);
    setComputerCard(c);
    setRound((r) => r + 1);

    if (cardValue(p) > cardValue(c)) {
      player.push(...shuffle(pile));
      setMessage("You win the round!");
      setPot([]);
      setWar(false);
    } else if (cardValue(c) > cardValue(p)) {
      computer.push(...shuffle(pile));
      setMessage("Computer wins the round!");
      setPot([]);
      setWar(false);
    } else {
      setMessage("WAR! Play again to break the tie!");
      setPot(pile);
      setWar(true);
    }

    setPlayerDeck(player);
    setComputerDeck(computer);

    if (cardValue(p) !== cardValue(c)) {
      if (player.length === 0) {
        setMessage("Computer wins the game!");
      } else if (computer.length === 0) {
        setMessage("You win the game!");
      }
    }
  }

  const gameOver =
    !war &&
    (playerDeck.length === 0 ||
      computerDeck.length === 0 ||
      message === "It's a draw!");

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        gap: 20,
      }}
    >
      <h1>War</h1>

      <div>Round: {round}</div>

      <div
        style={{
          display: "flex",
          gap: 60,
          textAlign: "center",
        }}
      >
        <div>
          <h2>Player</h2>
          <p>Cards: {playerDeck.length}</p>

          {playerCard ? (
            <CardImage card={playerCard} width={150} />
          ) : (
            <CardImage card={{ rank: "A", suit: "S" }} isFaceDown width={150} />
          )}
        </div>

        <div>
          <h2>Computer</h2>
          <p>Cards: {computerDeck.length}</p>

          {computerCard ? (
            <CardImage card={computerCard} width={150} />
          ) : (
            <CardImage card={{ rank: "A", suit: "S" }} isFaceDown width={150} />
          )}
        </div>
      </div>

      <h2>{message}</h2>

      <p>Cards at stake: {pot.length}</p>

      <div style={{ display: "flex", gap: 15 }}>
        <button onClick={newGame}>New Game</button>

        <button onClick={playRound} disabled={gameOver}>
          {war ? "Go to War!" : "Play Round"}
        </button>
      </div>
    </main>
  );
}

export default App;
