import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useQueryClient } from "@tanstack/react-query";

/** Listens for the Rust watcher's "stats-updated" event and invalidates all stats queries. */
export function useStatsUpdated() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unlisten = listen("stats-updated", () => {
      queryClient.invalidateQueries({ queryKey: ["quickStats"] });
      queryClient.invalidateQueries({ queryKey: ["dailyStats"] });
      queryClient.invalidateQueries({ queryKey: ["cacheEfficiency"] });
      queryClient.invalidateQueries({ queryKey: ["quotaInfo"] });
      queryClient.invalidateQueries({ queryKey: ["modelUsage"] });
      queryClient.invalidateQueries({ queryKey: ["weeklyHeatmap"] });
      queryClient.invalidateQueries({ queryKey: ["sessionOverview"] });
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, [queryClient]);
}
