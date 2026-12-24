"use client";

import { useMemo } from "react";
import { ContinueHero } from "@/components/dashboard/ContinueHero";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { LibraryShelf } from "@/components/dashboard/LibraryShelf";
import { PriorityWishlist } from "@/components/dashboard/PriorityWishlist";
import { StatsStrip } from "@/components/dashboard/StatsStrip";
import { TimelineRail } from "@/components/timeline/TimelineRail";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useLibraryImport } from "@/hooks/useLibraryImport";
import { usePsnLibrary } from "@/hooks/usePsnLibrary";
import { fromSteam, hoursOutsideLibraries } from "@/lib/library";
import { recommendGames } from "@/lib/recommendations";
import { toHours } from "@/lib/steam";

export default function DashboardPage() {
  const data = useDashboardData();
  const psn = usePsnLibrary();
  const importer = useLibraryImport(data.reload);

  const steam = useMemo(() => data.steamLibrary.map(fromSteam), [data.steamLibrary]);
  const library = useMemo(() => [...steam, ...psn.games], [steam, psn.games]);
  const suggestions = useMemo(() => recommendGames(data.games, library), [data.games, library]);

  if (data.loading) return <DashboardSkeleton />;

  return (
    <div className="flex flex-col gap-12">
      <ContinueHero game={data.line.playing[0]} suggestions={suggestions} onAdd={importer.add} busyKey={importer.busyKey} />

      <TimelineRail line={data.line} />

      <StatsStrip
        completed={data.completedCount}
        playing={data.line.playing.length}
        localHours={hoursOutsideLibraries(data.games, library)}
        steamHours={data.steamHours}
        psnHours={toHours(psn.games.reduce((total, game) => total + game.minutes, 0))}
        hasPsn={psn.games.length > 0}
        hasSteam={data.steamLibrary.length > 0}
        spentUsd={data.spentUsd}
        steamGames={data.steamLibrary.length}
      />

      <LibraryShelf
        steam={steam}
        psn={psn}
        collection={data.games}
        onAdd={importer.add}
        busyKey={importer.busyKey}
        error={importer.error}
      />

      <PriorityWishlist items={data.priorityWishlist} />
    </div>
  );
}
