/**
 * How established an article is, read from its version.
 *
 * Versions follow a modified semantic versioning:
 *   0.0.x  sprout     early notes, still changing
 *   0.x.y  sapling    taking shape
 *   x.y.z  evergreen  established, kept up to date
 *
 * Missing parts count as zero, so "1.0" is 1.0.0 and "0.10" is 0.10.0.
 */
export type Stage = 'sprout' | 'sapling' | 'evergreen';

export interface Growth {
  stage: Stage;
  version: string;
  major: number;
  minor: number;
  patch: number;
  /** How far along its stage the article is: the count that sets the stage (patch, minor or major). */
  rings: number;
  /** 0 just entered the stage, approaching 1 the longer it stays there. */
  certainty: number;
}

export const stageLabels: Record<Stage, { name: string; reads: string }> = {
  sprout: { name: 'sprout', reads: 'early notes, still changing' },
  sapling: { name: 'sapling', reads: 'taking shape' },
  evergreen: { name: 'evergreen', reads: 'established, kept up to date' },
};

/** The grove palette: a light, middle and deep tone for each stage, deepening as it grows. */
export const stageColors: Record<Stage, { hi: string; mid: string; lo: string }> = {
  sprout: { hi: '#efffc2', mid: '#a8dc4f', lo: '#4f8f22' },
  sapling: { hi: '#c4f7e2', mid: '#36bd95', lo: '#146b57' },
  evergreen: { hi: '#8fd9a4', mid: '#1f6e42', lo: '#0a3320' },
};

/** What a reader is told about a stage: "sapling, version 0.10: taking shape". */
export function describeGrowth(growth: Growth): string {
  return `${growth.stage}, version ${growth.version}: ${stageLabels[growth.stage].reads}`;
}

export function getGrowth(version: string | undefined): Growth | undefined {
  if (!version) return undefined;
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  const stage: Stage = major > 0 ? 'evergreen' : minor > 0 ? 'sapling' : 'sprout';
  const rings = stage === 'evergreen' ? major : stage === 'sapling' ? minor : patch;
  return { stage, version, major, minor, patch, rings, certainty: 1 - 1 / (1 + rings / 4) };
}
