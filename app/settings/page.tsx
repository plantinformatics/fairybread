'use client';

import { Switch } from "@/components/ui/switch";
import { RefreshDataCache } from "@/components/refresh-data-cache";
import { usePreferences } from "@/context/preferences-context";

export default function SettingsPage() {
  const { resizablePlot, setResizablePlot } = usePreferences();

  return (
    <div className="mr-auto w-full max-w-3xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Plot colours and axes are above the plot in the Data Explorer.
      </p>

      <div className="mt-6 flex items-start justify-between gap-4 rounded-xl border p-5">
        <div>
          <label htmlFor="resizable-plot" className="block text-sm font-medium">
            Resizable plot height
          </label>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag the bottom edge of the plot to change its height. Double-click it to reset.
          </p>
        </div>
        <Switch id="resizable-plot" checked={resizablePlot} onCheckedChange={setResizablePlot} />
      </div>

      <RefreshDataCache />
    </div>
  );
}
