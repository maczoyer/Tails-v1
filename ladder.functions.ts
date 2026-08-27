import { createServerFn } from "@tanstack/react-start";
import { publicSlateClient } from "./picks.server";

export type OfficialLadder = {
  level: number;
  bankroll: number;
  highestLevel: number;
  note: string;
};

// The official Tails ladder run. Publicly readable so free visitors watch the
// bot climb in real time — writes stay locked to the backend service role.
export const getOfficialLadder = createServerFn({ method: "GET" }).handler(
  async (): Promise<OfficialLadder> => {
    const sb = publicSlateClient();
    const { data } = await sb
      .from("global_challenge_state")
      .select("level, bankroll, highest_level, note")
      .order("created_at", { ascending: true })
      .limit(1);
    const row = data?.[0];
    return {
      level: row?.level ?? 1,
      bankroll: Number(row?.bankroll ?? 20),
      highestLevel: row?.highest_level ?? 1,
      note: row?.note ?? "",
    };
  },
);
