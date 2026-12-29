import { PC_OPTIONS, type PcAxes, type PcAxis } from '@/lib/local-storage-store';

/** Colour groups in the sample data. */
const GROUP_COUNT = 8;
const POINTS_PER_GROUP = 12;
const COS_30 = 0.866;

export interface SamplePoint {
  group: number;
  /** One score per entry in `PC_OPTIONS`. Later PCs spread less, as in a real PCA. */
  scores: number[];
}

export interface PreviewPoint {
  group: number;
  /** Position from -1 (left/top) to 1 (right/bottom). */
  x: number;
  y: number;
}

/** Small seeded generator (mulberry32), so the server and browser draw the same points. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createSamplePoints(): SamplePoint[] {
  const random = seededRandom(7);
  // Averaging uniform values clusters the points around their group's centre.
  const jitter = () => (random() + random() + random()) / 1.5 - 1;

  return Array.from({ length: GROUP_COUNT }, (_, group) => {
    const centre = PC_OPTIONS.map(() => random() * 2 - 1);
    return Array.from({ length: POINTS_PER_GROUP }, () => ({
      group,
      scores: centre.map((value, pc) => (value + jitter() * 0.35) / (1 + pc * 0.5)),
    }));
  }).flat();
}

export const SAMPLE_POINTS = createSamplePoints();

/**
 * Places the sample points for the chosen axes. Each axis is stretched to fill the preview, unless
 * `equalScale` keeps them all in the same units. With a Z axis it's a 3D view seen from a corner.
 */
export function projectSamplePoints(axes: PcAxes, equalScale: boolean): PreviewPoint[] {
  const allScores = (pc: PcAxis) => SAMPLE_POINTS.map((point) => point.scores[PC_OPTIONS.indexOf(pc)]);
  const halfRange = (values: number[]) => (Math.max(...values) - Math.min(...values)) / 2;
  const used = [axes.x, axes.y, ...(axes.z ? [axes.z] : [])];
  const sharedHalfRange = Math.max(...used.map((pc) => halfRange(allScores(pc))));

  /** Every point's position along one axis, centred and scaled to within -1 to 1. */
  const positions = (pc: PcAxis) => {
    const values = allScores(pc);
    const middle = (Math.max(...values) + Math.min(...values)) / 2;
    const scale = equalScale ? sharedHalfRange : halfRange(values);
    return values.map((value) => (value - middle) / scale);
  };
  const xs = positions(axes.x);
  const ys = positions(axes.y);
  const zs = axes.z && positions(axes.z);

  return SAMPLE_POINTS.map(({ group }, index) => ({
    group,
    ...(zs ? projectIsometric(xs[index], ys[index], zs[index]) : { x: xs[index], y: -ys[index] }),
  }));
}

/** Flattens a 3D position (each value -1 to 1) to a 2D one, also within -1 to 1. */
export function projectIsometric(x: number, y: number, z: number): { x: number; y: number } {
  return { x: ((y - x) * COS_30) / 2, y: ((x + y) / 2 - z) / 2 };
}
