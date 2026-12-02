import { supabase } from "./supabase";

export type Stats = {
  plays: number;
  wins: number;
};

export async function getStats(userId: string): Promise<Stats> {
  const [plays, wins] = await Promise.all([
    supabase
      .from("games")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId),

    supabase
      .from("games")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("won", true),
  ]);

  if (plays.error) throw plays.error;
  if (wins.error) throw wins.error;

  return {
    plays: plays.count ?? 0,
    wins: wins.count ?? 0,
  };
}

export async function recordGame(
  userId: string,
  won: boolean,
  rounds: number,
  gameId: string,
) {
  const { error } = await supabase.from("games").insert({
    id: gameId,
    user_id: userId,
    won,
    rounds,
  });

  // A repeated game ID means this game was already recorded.
  if (error && error.code !== "23505") throw error;
}
