import { useEffect, useState, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import { CardImage, type Card } from "./Card";
import { supabase } from "./supabase";
import { getStats, recordGame, type Stats } from "./stats";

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

type Game = {
  id: string;
  player: Card[];
  computer: Card[];
  playerCard: Card | null;
  computerCard: Card | null;
  pot: Card[];
  round: number;
  war: boolean;
  result: "win" | "loss" | "draw" | null;
  message: string;
};

function createGame(): Game {
  const deck = shuffle(createDeck());

  return {
    id: crypto.randomUUID(),
    player: deck.slice(0, 3),
    computer: deck.slice(3, 6),
    playerCard: null,
    computerCard: null,
    pot: [],
    round: 0,
    war: false,
    result: null,
    message: "Let's play!",
  };
}

function playRound(game: Game): Game {
  if (game.result !== null) return game;

  const player = [...game.player];
  const computer = [...game.computer];
  const pot = [...game.pot];

  const required = game.war ? 4 : 1;

  if (player.length < required || computer.length < required) {
    const result =
      player.length < required && computer.length < required
        ? "draw"
        : player.length < required
          ? "loss"
          : "win";

    return {
      ...game,
      result,
      war: false,
      message:
        result === "win"
          ? "You win the game!"
          : result === "loss"
            ? "Computer wins the game!"
            : "It's a draw!",
    };
  }

  if (game.war) {
    pot.push(...player.splice(0, 3));
    pot.push(...computer.splice(0, 3));
  }

  const p = player.shift()!;
  const c = computer.shift()!;

  pot.push(p, c);

  const pv = cardValue(p);
  const cv = cardValue(c);

  let message: string;

  if (pv > cv) {
    player.push(...shuffle(pot));
    message = "You win the round!";
  } else if (cv > pv) {
    computer.push(...shuffle(pot));
    message = "Computer wins the round!";
  } else {
    message = "WAR!";
  }

  const war = pv === cv;

  const result = war
    ? null
    : player.length === 0
      ? "loss"
      : computer.length === 0
        ? "win"
        : null;

  if (result === "win") message = "You win the game!";
  if (result === "loss") message = "Computer wins the game!";

  return {
    ...game,
    player,
    computer,
    playerCard: p,
    computerCard: c,
    pot: war ? pot : [],
    round: game.round + 1,
    war,
    result,
    message,
  };
}

function War({ session }: { session: Session }) {
  const [game, setGame] = useState<Game>(createGame);
  const [stats, setStats] = useState<Stats>({
    plays: 0,
    wins: 0,
  });

  const [autoPlay, setAutoPlay] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [retry, setRetry] = useState(0);

  const gameRef = useRef(game);
  const user = session.user;

  function newGame() {
    const next = createGame();
    gameRef.current = next;
    setGame(next);
    setAutoPlay(false);
    setSaved(false);
    setError("");
  }

  function nextRound() {
    const next = playRound(gameRef.current);
    gameRef.current = next;
    setGame(next);
  }

  // Load the user's previous statistics.
  useEffect(() => {
    getStats(user.id)
      .then(setStats)
      .catch((e) => setError(e.message));
  }, [user.id]);

  // Automatically play a round every 150 milliseconds.
  useEffect(() => {
    if (!autoPlay || game.result !== null) return;

    const id = setInterval(nextRound, 150);

    return () => clearInterval(id);
  }, [autoPlay, game.result]);

  // Record the result when the game ends.
  useEffect(() => {
    if (game.result === null) return;

    let active = true;

    recordGame(user.id, game.result === "win", game.round, game.id)
      .then(() => getStats(user.id))
      .then((updatedStats) => {
        if (!active) return;

        setStats(updatedStats);
        setSaved(true);
        setError("");
      })
      .catch((e) => {
        if (active) setError(e.message);
      });

    return () => {
      active = false;
    };
  }, [game.result, game.id, game.round, user.id, retry]);

  const username =
    user.user_metadata.user_name ??
    user.user_metadata.preferred_username ??
    user.email ??
    "Player";

  const winRate = stats.plays === 0 ? 0 : (stats.wins / stats.plays) * 100;

  const faceDown: Card = {
    rank: "A",
    suit: "S",
  };

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 15,
        padding: 20,
      }}
    >
      <h1>War</h1>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        {user.user_metadata.avatar_url && (
          <img
            src={user.user_metadata.avatar_url}
            width={40}
            alt="GitHub avatar"
            style={{ borderRadius: "50%" }}
          />
        )}

        <strong>{username}</strong>

        <button
          disabled={game.result !== null && !saved}
          onClick={async () => {
            const { error } = await supabase.auth.signOut();
            if (error) setError(error.message);
          }}
        >
          Logout
        </button>
      </div>

      <div style={{ display: "flex", gap: 30 }}>
        <div>Plays: {stats.plays}</div>
        <div>Wins: {stats.wins}</div>
        <div>Win Rate: {winRate.toFixed(1)}%</div>
      </div>

      <hr style={{ width: "100%" }} />

      <div>Round: {game.round}</div>

      <div
        style={{
          display: "flex",
          gap: 60,
          textAlign: "center",
        }}
      >
        <div>
          <h2>Player</h2>
          <p>Cards: {game.player.length}</p>

          <CardImage
            card={game.playerCard ?? faceDown}
            isFaceDown={game.playerCard === null}
            width={150}
          />
        </div>

        <div>
          <h2>Computer</h2>
          <p>Cards: {game.computer.length}</p>

          <CardImage
            card={game.computerCard ?? faceDown}
            isFaceDown={game.computerCard === null}
            width={150}
          />
        </div>
      </div>

      <h2>{game.message}</h2>

      <div>Cards at stake: {game.pot.length}</div>

      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={newGame} disabled={game.result !== null && !saved}>
          New Game
        </button>

        <button onClick={nextRound} disabled={game.result !== null || autoPlay}>
          {game.war ? "Go to War!" : "Play Round"}
        </button>

        <button
          onClick={() => setAutoPlay((a) => !a)}
          disabled={game.result !== null}
        >
          {autoPlay && game.result === null ? "Stop" : "Auto Play"}
        </button>
      </div>

      {game.result !== null && (
        <p>{saved ? "Result saved!" : "Result not yet saved"}</p>
      )}

      {error && (
        <div style={{ color: "red" }}>
          <p>{error}</p>
          {game.result !== null && !saved && (
            <button onClick={() => setRetry((r) => r + 1)}>Retry Save</button>
          )}
        </div>
      )}
    </main>
  );
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function login() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: window.location.origin + import.meta.env.BASE_URL,
      },
    });

    if (error) setError(error.message);
  }

  if (loading) return <p>Loading...</p>;

  if (!session) {
    return (
      <main style={{ textAlign: "center", padding: 40 }}>
        <h1>War</h1>
        <p>Sign in to play and track your statistics.</p>

        <button onClick={login}>Sign in with GitHub</button>

        {error && <p>{error}</p>}
      </main>
    );
  }

  return <War key={session.user.id} session={session} />;
}

export default App;
