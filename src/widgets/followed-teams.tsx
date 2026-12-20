import { Action, ActionPanel, Color, Icon, launchCommand, LaunchType, Widget } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { Game } from "../api/espn";
import { loadTeamRows, TeamRow } from "../lib/summary";

const launch = (name: string) => () => launchCommand({ name, type: LaunchType.UserInitiated });

/** "KC 21–17 DEN" while live or final, "KC vs DEN" / "KC @ DEN" before. */
function title(game: Game, teamId: string): string {
  const us = game.away.team.id === teamId ? game.away : game.home;
  const them = us === game.home ? game.away : game.home;
  if (game.state === "pre")
    return `${us.team.abbreviation} ${us.homeAway === "home" ? "vs" : "@"} ${them.team.abbreviation}`;
  return `${us.team.abbreviation} ${us.score ?? "-"}–${them.score ?? "-"} ${them.team.abbreviation}`;
}

// Live games first, then soonest upcoming, then teams with nothing scheduled.
function rank(row: TeamRow): number {
  const g = row.detail?.nextGame;
  if (!g) return Number.MAX_SAFE_INTEGER;
  if (g.state === "in") return 0;
  return g.date.getTime();
}

export default function FollowedTeamsWidget() {
  const { data = [], isLoading } = useCachedPromise(loadTeamRows, [], { keepPreviousData: true });
  const rows = [...data].sort((a, b) => rank(a) - rank(b)).slice(0, 12);

  return (
    <Widget.List
      isLoading={isLoading}
      layout="tiles"
      actions={
        <ActionPanel>
          <Action title="Open My Teams" icon={Icon.Star} onAction={launch("my-teams")} />
          <Action title="Find Teams" icon={Icon.MagnifyingGlass} onAction={launch("find-teams")} />
        </ActionPanel>
      }
    >
      <Widget.EmptyState title="No teams followed" subtitle="Run Find Teams to follow one." />
      {rows.map(({ team, detail }) => {
        const g = detail?.nextGame;
        const url = g?.url ?? detail?.team.url;
        const icon = team.logo ? { source: team.logo, fallback: Icon.Trophy } : Icon.Trophy;
        const subtitle = !g
          ? "No game scheduled"
          : g.state === "in"
            ? { value: `LIVE · ${g.detail}`, color: Color.Red }
            : g.detail;
        return (
          <Widget.List.Item
            key={team.key}
            id={team.key}
            icon={icon}
            title={g ? title(g, team.teamId) : team.abbreviation}
            subtitle={subtitle}
            accessories={detail?.record ? [{ text: detail.record, tooltip: detail.standing }] : []}
            actions={
              <ActionPanel>
                {url ? (
                  <Action.OpenInBrowser title={g?.url ? "Open Game on ESPN" : "Open Team on ESPN"} url={url} />
                ) : (
                  <Action title="Open My Teams" icon={Icon.Star} onAction={launch("my-teams")} />
                )}
              </ActionPanel>
            }
          />
        );
      })}
    </Widget.List>
  );
}
