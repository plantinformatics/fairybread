'use client';

import { RadioGroup } from "@base-ui/react/radio-group";
import { RotateCcwIcon } from "lucide-react";
import { RefreshDataCache } from "@/components/refresh-data-cache";
import { OptionTile } from "@/components/settings/option-tile";
import { PlotPreview } from "@/components/settings/plot-preview";
import { SettingRow, SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { chartColourPalettes } from "@/config/chart-config";
import { PC_OPTIONS, type PcAxes, type PcAxis, usePreferences } from "@/context/preferences-context";
import { type Theme, useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";

const PALETTES = Array.from(chartColourPalettes);
const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];
const AXES = ['x', 'y', 'z'] as const;
const NO_Z_AXIS = '__none__';

export default function SettingsPage() {
  const {
    palette,
    setPalette,
    pcAxes,
    setPcAxes,
    resizablePlot,
    setResizablePlot,
    squarePlot,
    setSquarePlot,
    isDefault,
    resetPreferences,
  } = usePreferences();
  const { theme, setTheme } = useTheme();

  const handleReset = () => {
    resetPreferences();
    setTheme('system');
  };

  return (
    <div className="mr-auto w-full max-w-5xl px-6 py-8">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Changes apply straight away and are saved in this browser.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleReset} disabled={isDefault && theme === 'system'}>
          <RotateCcwIcon data-icon="inline-start" />
          Reset to defaults
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_18rem] items-start gap-6">
        <div className="flex flex-col gap-8">
          <SettingsSection title="Appearance">
            <SettingRow label="Theme" description="System follows your device's light or dark setting." labelId="theme-label">
              <RadioGroup
                aria-labelledby="theme-label"
                value={theme}
                onValueChange={(value) => setTheme(value as Theme)}
                className="grid grid-cols-3 gap-3"
              >
                {THEMES.map(({ value, label }) => (
                  <OptionTile key={value} value={value} label={label}>
                    <span className="flex h-20">
                      {value !== 'dark' && <ThemeSketch />}
                      {value !== 'light' && <ThemeSketch dark />}
                    </span>
                  </OptionTile>
                ))}
              </RadioGroup>
            </SettingRow>

            <SettingRow
              label="Plot colour palette"
              description="Colours the groups on the plot and in the table."
              labelId="palette-label"
            >
              <RadioGroup
                aria-labelledby="palette-label"
                value={palette}
                onValueChange={(value) => setPalette(value as string)}
                className="grid grid-cols-3 gap-3"
              >
                {PALETTES.map(([name, colours]) => (
                  <OptionTile key={name} value={name} label={name}>
                    <span className="grid grid-cols-8 gap-1 p-3">
                      {colours.map((colour) => (
                        <span key={colour} className="aspect-square rounded-sm" style={{ backgroundColor: colour }} />
                      ))}
                    </span>
                  </OptionTile>
                ))}
              </RadioGroup>
            </SettingRow>
          </SettingsSection>

          <SettingsSection title="Plot">
            <SettingRow label="Axes" description="Principal components to plot. Add a Z axis for a 3D plot.">
              <div className="grid grid-cols-3 gap-4">
                {AXES.map((axis) => (
                  <AxisSelect key={axis} axis={axis} pcAxes={pcAxes} setPcAxes={setPcAxes} />
                ))}
              </div>
            </SettingRow>

            <SettingRow
              label="Resizable height"
              description="Adds a handle below the plot that you can drag to resize it."
              labelFor="resizable-plot"
              control={<Switch id="resizable-plot" checked={resizablePlot} onCheckedChange={setResizablePlot} />}
            />

            <SettingRow
              label="Lock aspect ratio to 1:1"
              description="Draws every axis to the same scale, so distances are comparable."
              labelFor="square-plot"
              control={<Switch id="square-plot" checked={squarePlot} onCheckedChange={setSquarePlot} />}
            />
          </SettingsSection>

          <RefreshDataCache />
        </div>

        <aside className="sticky top-6 mt-9 rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3 text-sm">
            <h2 className="font-medium">Preview</h2>
            <span className="text-muted-foreground">{palette} palette, {pcAxes.z ? '3D' : '2D'}</span>
          </div>
          <div className="p-3">
            <PlotPreview palette={palette} pcAxes={pcAxes} squarePlot={squarePlot} />
          </div>
          <p className="border-t px-4 py-3 text-xs text-muted-foreground">Sample points, not real accessions.</p>
        </aside>
      </div>
    </div>
  );
}

/** Picks the component for one axis. Components on the other axes can't be chosen. */
function AxisSelect({
  axis,
  pcAxes,
  setPcAxes,
}: {
  axis: keyof PcAxes;
  pcAxes: PcAxes;
  setPcAxes: (update: (prev: PcAxes) => PcAxes) => void;
}) {
  const id = `${axis}-axis`;
  const usedElsewhere = AXES.filter((other) => other !== axis).map((other) => pcAxes[other]);

  const handleChange = (value: string | null) => {
    if (!value) return;
    setPcAxes((prev) => ({ ...prev, [axis]: value === NO_Z_AXIS ? null : (value as PcAxis) }));
  };

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {axis.toUpperCase()} axis
      </label>
      <Select value={pcAxes[axis] ?? NO_Z_AXIS} onValueChange={handleChange}>
        <SelectTrigger id={id} className="w-full" size="sm">
          <SelectValue>{(value: string) => (value === NO_Z_AXIS ? 'None (2D)' : value)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {axis === 'z' && <SelectItem value={NO_Z_AXIS}>None (2D)</SelectItem>}
          {PC_OPTIONS.map((pc) => (
            <SelectItem key={pc} value={pc} disabled={usedElsewhere.includes(pc)}>
              {pc}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Tiny drawing of the app. Fixed colours, as it shows a theme other than the current one. */
function ThemeSketch({ dark = false }: { dark?: boolean }) {
  const bar = dark ? 'bg-neutral-700' : 'bg-neutral-300';

  return (
    <span className={cn('flex flex-1 gap-2 p-2.5', dark ? 'bg-neutral-950' : 'bg-white')}>
      <span className={cn('w-3 rounded-sm', bar)} />
      <span className="flex flex-1 flex-col gap-1.5">
        <span className={cn('h-1.5 w-2/3 rounded-full', bar)} />
        <span className={cn('h-1.5 rounded-full', bar)} />
        <span className={cn('h-1.5 w-4/5 rounded-full', bar)} />
        <span className="mt-auto h-2.5 w-7 rounded-sm bg-primary" />
      </span>
    </span>
  );
}
