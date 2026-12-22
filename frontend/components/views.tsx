"use client";
import { RegressionView } from "./regression-view";
import { OverviewView } from "./overview-view";
import { ExperimentsView } from "./experiments-view";
import { CatalogView } from "./catalog-view";
import { Leaderboard } from "./analytics-view";
import { SettingsView, Docs } from "./settings-view";
import type { ViewProps } from "./view-ui";

export function WorkspaceView({ section, onCreate, onEdit }: ViewProps) {
  if (section === "overview") return <OverviewView onCreate={onCreate} />;
  if (section === "experiments" || section === "traces")
    return <ExperimentsView traces={section === "traces"} onCreate={onCreate} />;
  if (section === "agents" || section === "datasets" || section === "benchmarks")
    return <CatalogView section={section} onCreate={onCreate} onEdit={onEdit} />;
  if (section === "regression") return <RegressionView />;
  if (section === "leaderboard") return <Leaderboard />;
  if (section === "settings") return <SettingsView />;
  return <Docs />;
}
