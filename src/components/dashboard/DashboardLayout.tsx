import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { QuickStatsRow } from "@/components/dashboard/QuickStatsRow";
import { TokenTrend } from "@/components/dashboard/TokenTrend";
import { ModelDistribution } from "@/components/dashboard/ModelDistribution";
import { CostTracker } from "@/components/dashboard/CostTracker";
import { WeeklyActivityHeatmap } from "@/components/dashboard/WeeklyActivityHeatmap";
import { DailyTrend } from "@/components/dashboard/DailyTrend";
import { CacheEfficiency } from "@/components/dashboard/CacheEfficiency";
import { SessionStats } from "@/components/dashboard/SessionStats";
import { MaxValueGauge } from "@/components/dashboard/MaxValueGauge";
import { QuotaDashboard } from "@/components/dashboard/QuotaDashboard";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "activity", label: "Activity" },
  { value: "quota", label: "Quota" },
  { value: "settings", label: "Settings" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

interface DashboardLayoutProps {
  defaultTab?: TabValue;
}

export function DashboardLayout({
  defaultTab = "overview",
}: DashboardLayoutProps) {
  return (
    <Tabs defaultValue={defaultTab} className="flex h-screen flex-col gap-0">
      <TabsList
        variant="line"
        className={cn(
          "h-12 w-full shrink-0 justify-start gap-0 border-b border-border px-6",
        )}
      >
        {TABS.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className="h-10 px-4 text-sm font-medium"
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="overview" className="flex-1 overflow-y-auto p-5">
        <div className="flex flex-col gap-4">
          <QuickStatsRow />
          <TokenTrend />
          <div className="grid grid-cols-2 gap-4">
            <ModelDistribution />
            <CostTracker />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="activity" className="flex-1 overflow-y-auto p-5">
        <div className="flex flex-col gap-4">
          <WeeklyActivityHeatmap />
          <DailyTrend />
          <div className="grid grid-cols-2 gap-4">
            <CacheEfficiency />
            <SessionStats />
          </div>
        </div>
      </TabsContent>

      <TabsContent value="quota" className="flex-1 overflow-y-auto p-5">
        <div className="grid grid-cols-2 gap-4">
          <MaxValueGauge />
          <QuotaDashboard />
        </div>
      </TabsContent>

      <TabsContent value="settings" className="flex-1 overflow-y-auto p-5">
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground">Settings coming soon</p>
        </div>
      </TabsContent>
    </Tabs>
  );
}
