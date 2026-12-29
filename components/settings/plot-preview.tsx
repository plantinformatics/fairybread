import { chartColourPalettes } from '@/config/chart-config';
import type { PcAxes } from '@/context/preferences-context';
import { projectIsometric, projectSamplePoints } from '@/lib/plot-preview';

const SIZE = 240;
const CENTRE = SIZE / 2;
const PLOT_RADIUS = 92;

const toPixels = (value: number) => Number((CENTRE + value * PLOT_RADIUS).toFixed(1));

/** Ends of the X, Y and Z axis lines in the 3D view, which all start at the back corner. */
const AXIS_ORIGIN_3D = projectIsometric(-1, -1, -1);
const AXIS_ENDS_3D = {
  x: projectIsometric(1, -1, -1),
  y: projectIsometric(-1, 1, -1),
  z: projectIsometric(-1, -1, 1),
};

/** Sample scatter plot showing the effect of the plot settings. The points are made up. */
export function PlotPreview({ palette, pcAxes, squarePlot }: { palette: string; pcAxes: PcAxes; squarePlot: boolean }) {
  const colours = chartColourPalettes.get(palette) ?? [];
  const points = projectSamplePoints(pcAxes, squarePlot);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="w-full"
      role="img"
      aria-label={`Sample plot of ${[pcAxes.x, pcAxes.y, pcAxes.z].filter(Boolean).join(', ')} using the ${palette} palette`}
    >
      {pcAxes.z ? <Axes3D pcAxes={pcAxes} /> : <Axes2D pcAxes={pcAxes} />}
      {points.map((point, index) => (
        <circle
          key={index}
          cx={toPixels(point.x)}
          cy={toPixels(point.y)}
          r={3.5}
          fill={colours[point.group]}
          fillOpacity={0.85}
        />
      ))}
    </svg>
  );
}

function Axes2D({ pcAxes }: { pcAxes: PcAxes }) {
  return (
    <>
      <g className="stroke-border">
        {[-1, -0.5, 0, 0.5, 1].map((step) => (
          <g key={step}>
            <line x1={toPixels(step)} x2={toPixels(step)} y1={toPixels(-1)} y2={toPixels(1)} />
            <line x1={toPixels(-1)} x2={toPixels(1)} y1={toPixels(step)} y2={toPixels(step)} />
          </g>
        ))}
      </g>
      <g className="fill-muted-foreground text-[11px]" textAnchor="middle">
        <text x={CENTRE} y={SIZE - 8}>{pcAxes.x}</text>
        <text transform={`translate(14 ${CENTRE}) rotate(-90)`}>{pcAxes.y}</text>
      </g>
    </>
  );
}

function Axes3D({ pcAxes }: { pcAxes: PcAxes }) {
  return (['x', 'y', 'z'] as const).map((axis) => {
    const end = AXIS_ENDS_3D[axis];
    return (
      <g key={axis}>
        <line
          x1={toPixels(AXIS_ORIGIN_3D.x)}
          y1={toPixels(AXIS_ORIGIN_3D.y)}
          x2={toPixels(end.x)}
          y2={toPixels(end.y)}
          className="stroke-muted-foreground/50"
        />
        <text
          x={toPixels(end.x)}
          y={toPixels(end.y) + (axis === 'z' ? -6 : 14)}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          {pcAxes[axis]}
        </text>
      </g>
    );
  });
}
