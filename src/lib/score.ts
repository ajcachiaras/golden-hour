import type { HourlyPoint } from './weather';

export interface Factor {
  key: string;
  label: string;
  score: number; // 0-1
  weight: number;
  note: string;
}

export interface SunsetScore {
  score: number; // 0-100
  grade: string;
  summary: string;
  factors: Factor[];
}

/** Piecewise-linear interpolation through control points sorted by x. */
function lerpCurve(x: number, points: [number, number][]): number {
  if (x <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (x >= last[0]) return last[1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return last[1];
}

const GRADES: [number, string][] = [
  [85, 'Spectacular'],
  [65, 'Great'],
  [45, 'Decent'],
  [25, 'Meh'],
  [0, 'Skip it'],
];

function gradeFor(score: number): string {
  return GRADES.find(([min]) => score >= min)?.[1] ?? 'Skip it';
}

export function scoreSunset(w: HourlyPoint): SunsetScore {
  const highCloud = lerpCurve(w.cloudHigh, [
    [0, 0.35],
    [30, 0.95],
    [55, 1.0],
    [75, 0.7],
    [100, 0.2],
  ]);

  const midCloud = lerpCurve(w.cloudMid, [
    [0, 0.6],
    [20, 1.0],
    [50, 0.6],
    [100, 0.1],
  ]);

  const lowCloud = lerpCurve(w.cloudLow, [
    [0, 1.0],
    [20, 0.75],
    [45, 0.3],
    [70, 0.1],
    [100, 0.02],
  ]);

  const humidity = lerpCurve(w.humidity, [
    [30, 1.0],
    [55, 0.8],
    [75, 0.45],
    [100, 0.15],
  ]);

  const visibility = lerpCurve(w.visibilityKm, [
    [2, 0.15],
    [8, 0.55],
    [16, 0.85],
    [24, 1.0],
  ]);

  const aodValue = w.aod ?? 0.1;
  const aerosol = lerpCurve(aodValue, [
    [0, 0.55],
    [0.15, 1.0],
    [0.3, 0.75],
    [0.6, 0.35],
    [1.0, 0.1],
  ]);

  const factors: Factor[] = [
    {
      key: 'highCloud',
      label: 'High clouds',
      score: highCloud,
      weight: 0.3,
      note: describeCloud(w.cloudHigh, 'high'),
    },
    {
      key: 'lowCloud',
      label: 'Low clouds (horizon)',
      score: lowCloud,
      weight: 0.3,
      note: describeLowCloud(w.cloudLow),
    },
    {
      key: 'midCloud',
      label: 'Mid clouds',
      score: midCloud,
      weight: 0.15,
      note: describeCloud(w.cloudMid, 'mid'),
    },
    {
      key: 'humidity',
      label: 'Humidity / haze',
      score: humidity,
      weight: 0.1,
      note: `${Math.round(w.humidity)}% relative humidity`,
    },
    {
      key: 'aerosol',
      label: 'Atmospheric particles',
      score: aerosol,
      weight: 0.1,
      note:
        w.aod == null
          ? 'No aerosol data available'
          : `Aerosol optical depth ${aodValue.toFixed(2)}`,
    },
    {
      key: 'visibility',
      label: 'Visibility',
      score: visibility,
      weight: 0.05,
      note: `${Math.round(w.visibilityKm)} km visibility`,
    },
  ];

  let raw = factors.reduce((sum, f) => sum + f.score * f.weight, 0);

  // Rain at sunset almost always ruins it, regardless of cloud composition.
  const precipPenalty = lerpCurve(w.precipProbability, [
    [0, 1.0],
    [30, 0.9],
    [60, 0.55],
    [100, 0.25],
  ]);
  raw *= precipPenalty;

  const score = Math.round(Math.max(0, Math.min(1, raw)) * 100);

  return {
    score,
    grade: gradeFor(score),
    summary: buildSummary(score, w),
    factors,
  };
}

function describeCloud(pct: number, level: 'high' | 'mid'): string {
  const label = level === 'high' ? 'High' : 'Mid-level';
  if (pct < 15) return `${label} clouds mostly absent (${Math.round(pct)}%)`;
  if (pct < 60) return `${label} clouds cover ${Math.round(pct)}% — good canvas for color`;
  return `${label} clouds heavy (${Math.round(pct)}%) — may mute the sky`;
}

function describeLowCloud(pct: number): string {
  if (pct < 15) return `Clear near the horizon (${Math.round(pct)}%) — sun can reach the clouds above`;
  if (pct < 45) return `Some low cloud (${Math.round(pct)}%) — could partly block the horizon`;
  return `Heavy low cloud (${Math.round(pct)}%) — likely blocks the sun before sunset`;
}

function buildSummary(score: number, w: HourlyPoint): string {
  if (w.precipProbability >= 60) {
    return 'Rain is likely right around sunset, which usually washes out the color.';
  }
  if (score >= 85) {
    return 'Ideal mix of high clouds and a clear horizon — expect vivid, wide color across the sky.';
  }
  if (score >= 65) {
    return 'Good conditions for color, with a decent chance of clouds lighting up.';
  }
  if (score >= 45) {
    return 'A middling sunset — some color is possible but nothing dramatic.';
  }
  if (score >= 25) {
    return 'Sky conditions are working against a colorful sunset tonight.';
  }
  return 'Conditions point to a flat, muted sunset — probably not worth the trip outside.';
}
