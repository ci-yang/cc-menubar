import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSettings, useSaveSettings } from "@/hooks/useDashboard";
import type { PlanType, SettingsConfig } from "@/types/dashboard";

const PLAN_OPTIONS: { value: PlanType; label: string; price: string }[] = [
  { value: "max", label: "Max", price: "$200/mo" },
  { value: "pro", label: "Pro", price: "$20/mo" },
  { value: "api", label: "API", price: "Pay-as-you-go" },
];

const PRICING_DATA = [
  { model: "Opus", input: 5.0, output: 25.0, cacheRead: 0.5, cacheWrite: 6.25 },
  { model: "Sonnet", input: 3.0, output: 15.0, cacheRead: 0.3, cacheWrite: 3.75 },
  { model: "Haiku", input: 1.0, output: 5.0, cacheRead: 0.1, cacheWrite: 1.25 },
];

export function SettingsPage() {
  const { data: settings, isLoading } = useSettings();
  const { mutate: save } = useSaveSettings();

  const [plan, setPlan] = useState<PlanType>("pro");
  const [startDate, setStartDate] = useState("");
  const [networkingEnabled, setNetworkingEnabled] = useState(false);
  const [apiKey, setApiKey] = useState("");

  // Sync local state from server data
  useEffect(() => {
    if (settings) {
      setPlan(settings.plan);
      setStartDate(settings.startDate ?? "");
      setNetworkingEnabled(settings.networkingEnabled);
    }
  }, [settings]);

  const persistSettings = (overrides: Partial<SettingsConfig>) => {
    save({
      plan,
      startDate: startDate || null,
      networkingEnabled,
      ...overrides,
    });
  };

  const handlePlanChange = (value: string) => {
    const newPlan = value as PlanType;
    setPlan(newPlan);
    persistSettings({ plan: newPlan });
  };

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setStartDate(value);
    persistSettings({ startDate: value || null });
  };

  const handleNetworkingChange = (checked: boolean) => {
    setNetworkingEnabled(checked);
    persistSettings({ networkingEnabled: checked });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Subscription Plan */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Subscription Plan
          </CardTitle>
          <CardDescription>
            Select your Claude subscription tier
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <RadioGroup value={plan} onValueChange={handlePlanChange}>
            {PLAN_OPTIONS.map((opt) => (
              <div key={opt.value} className="flex items-center gap-3">
                <RadioGroupItem
                  value={opt.value}
                  id={`plan-${opt.value}`}
                />
                <Label
                  htmlFor={`plan-${opt.value}`}
                  className="flex items-center gap-2"
                >
                  <span className="font-medium">{opt.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {opt.price}
                  </span>
                </Label>
              </div>
            ))}
          </RadioGroup>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="start-date"
              className="text-xs text-muted-foreground"
            >
              Billing Start Date
            </Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={handleStartDateChange}
              className="w-48"
            />
          </div>
        </CardContent>
      </Card>

      {/* Networking */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Networking</CardTitle>
          <CardDescription>
            Enable network access for real-time quota checks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Switch
              id="networking"
              checked={networkingEnabled}
              onCheckedChange={handleNetworkingChange}
            />
            <Label htmlFor="networking">
              {networkingEnabled ? "Online" : "Offline"}
            </Label>
          </div>
        </CardContent>
      </Card>

      {/* API Key */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">API Key</CardTitle>
          <CardDescription>
            Used for real-time quota API checks (requires networking)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Input
            type="password"
            placeholder="sk-ant-..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="font-mono text-xs"
            disabled={!networkingEnabled}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Keychain storage coming soon. Key is not persisted yet.
          </p>
        </CardContent>
      </Card>

      {/* Pricing Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Pricing Table</CardTitle>
          <CardDescription>
            Current API rates (USD per 1M tokens)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Model</TableHead>
                <TableHead className="text-right">Input</TableHead>
                <TableHead className="text-right">Output</TableHead>
                <TableHead className="text-right">Cache Read</TableHead>
                <TableHead className="text-right">Cache Write</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {PRICING_DATA.map((row) => (
                <TableRow key={row.model}>
                  <TableCell className="font-medium">{row.model}</TableCell>
                  <TableCell className="text-right">
                    ${row.input.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    ${row.output.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    ${row.cacheRead.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    ${row.cacheWrite.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
