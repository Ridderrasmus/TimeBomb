import type { Team } from "../types/game";

const TEAM_GOAL: Record<Team, string> = {
  Sherlock: "Find every defuser before the bomb goes off.",
  Moriarty: "Stop them finding every defuser. Set off the bomb.",
};

/** Both teams look the same on purpose: a colour would give a player away across the table. */
export function RoleCard({ team }: { team: Team }) {
  return (
    <span className="role-card">
      <strong>{team}</strong>
      <span>{TEAM_GOAL[team]}</span>
    </span>
  );
}
