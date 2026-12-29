'use client';

import { Axis3d, X } from 'lucide-react';

import { PcaGroupByDropdown } from '@/components/data-explorer/pca-group-by-dropdown';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { chartColourPalettes } from '@/config/chart-config';
import { PC_OPTIONS, type PcAxis, usePreferences } from '@/context/preferences-context';

const PALETTE_NAMES = Array.from(chartColourPalettes.keys());
const NO_Z_AXIS = 'None (2D)';

/** Controls for how the plot is drawn, plus the current plot selection. */
export function PcaPlotToolbar({
  groupBy,
  setGroupBy,
  selectedCount,
  onClearSelection,
}: {
  groupBy: string;
  setGroupBy: (value: string) => void | Promise<unknown>;
  selectedCount: number;
  onClearSelection: () => void;
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2.5">
      <PcaGroupByDropdown groupBy={groupBy} setGroupBy={setGroupBy} />
      <PaletteSelect />
      <AxesPopover />
      {selectedCount > 0 && (
        <Button
          variant="secondary"
          size="sm"
          className="ml-auto tabular-nums"
          onClick={onClearSelection}
          aria-label={`Clear plot selection of ${selectedCount} points`}
        >
          {selectedCount.toLocaleString('en-AU')} {selectedCount === 1 ? 'point' : 'points'} selected
          <X className="ml-1 h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

function PaletteSelect() {
  const { palette, setPalette } = usePreferences();

  return (
    <Select value={palette} onValueChange={(value) => value && setPalette(value)}>
      <SelectTrigger size="sm" aria-label="Plot colour palette">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="w-auto">
        {PALETTE_NAMES.map((name) => (
          <SelectItem key={name} value={name}>
            <span className="flex gap-0.5" aria-hidden="true">
              {chartColourPalettes.get(name)?.slice(0, 5).map((colour) => (
                <span key={colour} className="size-2.5 rounded-full" style={{ backgroundColor: colour }} />
              ))}
            </span>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function AxesPopover() {
  const { pcAxes, setPcAxes, squarePlot, setSquarePlot } = usePreferences();

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm">
            <Axis3d className="mr-1 h-4 w-4" />
            {[pcAxes.x, pcAxes.y, pcAxes.z].filter(Boolean).join(' × ')}
          </Button>
        }
      />
      <PopoverContent align="start" className="w-64">
        <div className="grid gap-3">
          <AxisSelect label="X axis" value={pcAxes.x} onChange={(x) => setPcAxes((prev) => ({ ...prev, x }))} />
          <AxisSelect label="Y axis" value={pcAxes.y} onChange={(y) => setPcAxes((prev) => ({ ...prev, y }))} />
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium">Z axis</span>
            <Select
              value={pcAxes.z ?? NO_Z_AXIS}
              onValueChange={(value) =>
                setPcAxes((prev) => ({ ...prev, z: PC_OPTIONS.find((pc) => pc === value) ?? null }))
              }
            >
              <SelectTrigger size="sm" className="w-32" aria-label="Z axis">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_Z_AXIS}>{NO_Z_AXIS}</SelectItem>
                {PC_OPTIONS.map((pc) => (
                  <SelectItem key={pc} value={pc}>{pc}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="square-plot" className="text-sm font-medium">Lock aspect ratio to 1:1</label>
            <Switch id="square-plot" checked={squarePlot} onCheckedChange={setSquarePlot} />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AxisSelect({ label, value, onChange }: {
  label: string;
  value: PcAxis;
  onChange: (value: PcAxis) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-medium">{label}</span>
      <Select value={value} onValueChange={(next) => next && onChange(next)}>
        <SelectTrigger size="sm" className="w-32" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PC_OPTIONS.map((pc) => (
            <SelectItem key={pc} value={pc}>{pc}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
