import type { PcAxes, PcAxis } from "@/context/preferences-context";

/** e.g. "PC1" or "PC1 (14.7%)" when PVE is available. */
export function pcAxisTitle(pc: PcAxis, pve?: number[] | null): string {
  if (!pve) return pc;

  const index = Number(pc.slice(2)) - 1;
  const proportion = pve[index];
  if (!Number.isFinite(proportion)) return pc;

  return `${pc} (${(proportion * 100).toFixed(1)}%)`;
}

export const rainbowColours = [
  "#E40303", // red
  "#FF8C00", // orange
  "#FFED00", // yellow
  "#008026", // green
  "#004DFF", // blue
  "#4B0082", // indigo
  "#750787", // violet
];

/** Wraps each character in a Plotly `<span>` so the text renders in rainbow. */
export function rainbowText(text: string): string {
  return [...text]
    .map((char, i) =>
      char === " "
        ? char
        : `<span style="color:${rainbowColours[i % rainbowColours.length]}">${char}</span>`,
    )
    .join("");
}

// Axes are drawn 10x Plotly's defaults (1px lines, 12px ticks, 14px titles).
const AXIS_SCALE = 10;

/** Oversized rainbow styling for one axis; `index` picks its rainbow colour. */
function rainbowAxisStyle(index: number, title: string) {
  const colour = rainbowColours[(index * 2) % rainbowColours.length];
  return {
    title: { text: rainbowText(title), font: { size: 14 * AXIS_SCALE } },
    tickfont: { size: 12 * AXIS_SCALE, color: colour },
    showline: true,
    linewidth: 1 * AXIS_SCALE,
    linecolor: colour,
    ticks: "outside" as const,
    ticklen: 5 * AXIS_SCALE,
    tickwidth: 1 * AXIS_SCALE,
    tickcolor: colour,
    zerolinewidth: 1 * AXIS_SCALE,
    zerolinecolor: colour,
    // Grow the plot margins to fit the giant tick labels and titles.
    automargin: true,
  };
}

export const chartLayout = {
    autosize: true,
    xaxis: {
      title: { text: "PC1" },
      showgrid: true,
      gridcolor: "#e5e7eb",
      zeroline: true,
      zerolinecolor: "#9ca3af",
    },
    yaxis: {
      title: { text: "PC2" },
      showgrid: true,
      gridcolor: "#e5e7eb",
      zeroline: true,
      zerolinecolor: "#9ca3af",
    },
    plot_bgcolor: "white",
    paper_bgcolor: "white",
    font: {
      family: "Inter, system-ui, sans-serif",
    },
    dragmode: "lasso" as const,
    selectdirection: "any" as const,
    colorway: "",
    modebar: {
      // vertical modebar button layout
      orientation: 'v' as const,
      margin: 10,
    },
    legend: {
      x: 1.01,
      y: 1,
      xanchor: "left" as const,
      bgcolor: "rgba(255,255,255,0.8)",
      bordercolor: "#e5e7eb",
      borderwidth: 1,
      // Keep legend marker icons a fixed size regardless of trace marker.size.
      // Without this, scatter3d traces render tiny legend dots when marker.size
      // is small (scatter2d legend icons are already fixed-size).
      itemsizing: "constant" as const,
    },
    height: 500,
    margin: {
      r: 265, // added so controls do not overlap with the legend
      l: 50, 
      t: 0, // remove top space for the title
      b: 50,
      pad: 4
    },
};

const chartThemeStyles = {
  dark: {
    axisColor: "#e5e7eb",
    gridColor: "#374151",
    zeroLineColor: "#6b7280",
    legendBgColor: "rgba(17,24,39,0.85)",
    legendBorderColor: "#4b5563",
    modebarBgColor: "rgba(17,24,39,0.8)",
    modebarActiveColor: "#93c5fd",
  },
  light: {
    axisColor: "#111827",
    gridColor: "#e5e7eb",
    zeroLineColor: "#9ca3af",
    legendBgColor: "rgba(255,255,255,0.8)",
    legendBorderColor: "#e5e7eb",
    modebarBgColor: "rgba(255,255,255,0.8)",
    modebarActiveColor: "#2563eb",
  },
} as const;

export function buildChartLayout(
  isDarkMode: boolean,
  palette: string,
  pcAxes: PcAxes,
  pve: number[] | null = null,
  // Lock axes to equal units (1 unit of PC x == 1 unit of PC y on screen).
  equalAxisScale = false,
) {
  const { height: _defaultHeight, ...baseLayout } = chartLayout;
  const theme = isDarkMode ? chartThemeStyles.dark : chartThemeStyles.light;

  const xaxis = {
    ...baseLayout.xaxis,
    color: theme.axisColor,
    gridcolor: theme.gridColor,
    ...rainbowAxisStyle(0, pcAxisTitle(pcAxes.x, pve)),
  };
  const yaxis = {
    ...baseLayout.yaxis,
    color: theme.axisColor,
    gridcolor: theme.gridColor,
    ...rainbowAxisStyle(1, pcAxisTitle(pcAxes.y, pve)),
    // Plotly widens whichever axis range is needed to keep units equal, so
    // the plot still fills the panel.
    ...(equalAxisScale && { scaleanchor: "x" as const, scaleratio: 1 }),
  };

  return {
    ...baseLayout,
    autosize: true,
    colorway: [...chartColourPalettes.get(palette) || []],
    plot_bgcolor: "rgba(0,0,0,0)",
    paper_bgcolor: "rgba(0,0,0,0)",
    font: {
      ...(baseLayout.font ?? {}),
      color: theme.axisColor,
    },
    xaxis,
    yaxis,
    // scatter3d traces (used when a Z axis is selected) read their axes from
    // `scene.*axis` rather than the top-level `xaxis`/`yaxis` above.
    ...(pcAxes.z && {
      scene: {
        // "data" keeps all three axes in equal units; "auto" is Plotly's default.
        aspectmode: equalAxisScale ? ("data" as const) : ("auto" as const),
        xaxis,
        yaxis,
        zaxis: {
          ...baseLayout.xaxis,
          color: theme.axisColor,
          gridcolor: theme.gridColor,
          ...rainbowAxisStyle(2, pcAxisTitle(pcAxes.z, pve)),
        },
      },
    }),
    legend: {
      ...baseLayout.legend,
      bgcolor: theme.legendBgColor,
      bordercolor: theme.legendBorderColor,
    },
    modebar: {
      ...baseLayout.modebar,
      color: theme.axisColor,
      bgcolor: theme.modebarBgColor,
      activecolor: theme.modebarActiveColor,
    },
    // Preserve legend visibility and pan/zoom while external state updates.
    uirevision: "pca-plot",
  };
}

// Config for the chart
export const chartConfig = {
    displayModeBar: true,
    scrollZoom: true,
    toImageButtonOptions: {
        format: "svg" as const,
    },
};

export const chartColourPalettes = new Map<string, string[]>([
  ["Vibrant", [
    "#E6194B",
    "#3CB44B",
    "#FFE119",
    "#0082C8",
    "#F58231",
    "#911EB4",
    "#46F0F0",
    "#F032E6",
    "#D2F53C",
    "#FABEBE",
    "#008080",
    "#E6BEFF",
    "#AA6E28",
    "#FFFAC8",
    "#800000",
    "#808000",
  ]],
  ["Forest",  [
    "#012D3A", // Dark deep teal-blue
    "#FFA600", // Vibrant orange
    "#005F46", // Dark deep green
    "#DAC500", // Golden yellow (lighter)
    "#005565", // Mid teal
    "#2D9146", // Bright green
    "#033F53", // Deep teal-blue
    "#007085", // Lighter mid teal
    "#006A68", // Green-teal
    "#008D8C", // Lighter green-teal
    "#007F5D", // Deep green
    "#5DB26B", // Lighter bright green
    "#72A025", // Chartreuse/lime
    "#53781C", // Darker chartreuse/lime
    "#B6A800", // Golden yellow
    "#D98E00", // Darker orange
  ]],
  ["Dark",    [
    "#1F77B4",
    "#FF7F0E",
    "#2CA02C",
    "#D62728",
    "#9467BD",
    "#8C564B",
    "#E377C2",
    "#7F7F7F",
    "#BCBD22",
    "#17BECF",
    "#393B79",
    "#637939",
    "#8C6D31",
    "#843C39",
    "#7B4173",
    "#5254A3",
  ]],
  ["Colorblind", [
    "#000000",
    "#0072B2",
    "#56B4E9",
    "#009E73",
    "#F0E442",
    "#E69F00",
    "#D55E00",
    "#CC79A7",
    "#332288",
    "#88CCEE",
    "#117733",
    "#999933",
    "#DDCC77",
    "#CC6677",
    "#882255",
    "#AA4499",
  ]],
  ["Tailwind", [
    "#2563EB", // Darker blue (cool, dark)
    "#FDE047", // Lighter yellow (warm, light)
    "#16A34A", // Darker green (cool, dark)
    "#FDBA74", // Lighter orange (warm, light)
    "#3B82F6", // Blue (cool, dark)
    "#FCA5A5", // Lighter red (warm, light)
    "#EAB308", // Yellow
    "#D97706", // Darker yellow
    "#22C55E", // Green
    "#86EFAC", // Lighter green
    "#EF4444", // Red
    "#DC2626", // Darker red
    "#F97316", // Orange
    "#EA580C", // Darker orange
    "#93C5FD", // Lighter blue
    "#64748B", // Neutral gray
  ]],
  ["Sunset", [
    "#003F5C", // Deep indigo (dark)
    "#FFA600", // Golden orange (bright)
    "#665191", // Violet (dark-mid)
    "#FF7C43", // Orange (bright)
    "#2F4B7C", // Dark blue (dark)
    "#D45087", // Raspberry (bright)
    "#002A3F", // Darker deep indigo
    "#4A6BA0", // Lighter dark blue
    "#8570B2", // Lighter violet
    "#A05195", // Magenta-purple
    "#BF7AB4", // Lighter magenta-purple
    "#B53D70", // Darker raspberry
    "#F95D6A", // Bright red-orange
    "#FA828C", // Lighter bright red-orange
    "#E0642F", // Darker orange
    "#FFBF40", // Lighter golden orange
  ]],
]);


