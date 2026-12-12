// Point coordinates use the glyph data's 1024-unit, y-up coordinate space.
// The optional third value is pressure, not part of the stroke geometry check.
export type Line = { points: number[][]; width: number };

export function smooth(pts: number[][]) {
  let path = 'M' + pts[0][0] + ' ' + pts[0][1];
  if (pts.length === 1) return path + 'l0.01 0';
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i],
      q = pts[i + 1];
    path += 'Q' + p[0] + ' ' + p[1] + ' ' + (p[0] + q[0]) / 2 + ' ' + (p[1] + q[1]) / 2;
  }
  const end = pts.at(-1)!;
  return path + 'L' + end[0] + ' ' + end[1];
}

// Round the ends and draw a pressure-sensitive ribbon around the captured path.
export function outline({ points, width }: Line) {
  const left: number[][] = [],
    right: number[][] = [];
  let pressure = points[0][2] ?? 0.5;
  for (let i = 0; i < points.length; i++) {
    const [x, y, p] = points[i];
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(i + 1, points.length - 1)];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const length = Math.hypot(dx, dy);
    pressure += 0.42 * ((p ?? 0.5) - pressure);
    const radius = width * (0.24 + 0.55 * pressure);
    const vx = length ? (-dy / length) * radius : 0,
      vy = length ? (dx / length) * radius : radius;
    left.push([x + vx, y + vy]);
    right.push([x - vx, y - vy]);
  }
  // A dot is a legitimate brush mark even if the pen didn't travel.
  if (points.length === 1) {
    const [x, y] = points[0],
      r = width * 0.53;
    return (
      'M' +
      (x - r) +
      ' ' +
      y +
      'a' +
      r +
      ' ' +
      r +
      ' 0 1 0 ' +
      2 * r +
      ' 0a' +
      r +
      ' ' +
      r +
      ' 0 1 0 ' +
      -2 * r +
      ' 0Z'
    );
  }
  const join = (a: number[], b: number[]) => {
    const r = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
    return 'A' + r + ' ' + r + ' 0 0 0 ' + b[0] + ' ' + b[1];
  };
  right.reverse();
  return (
    smooth(left) +
    join(left.at(-1)!, right[0]) +
    smooth(right).replace('M', 'L') +
    join(right.at(-1)!, left[0]) +
    'Z'
  );
}
export const span = (pts: number[][]) =>
  pts.slice(1).reduce((len, p, i) => len + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// Interpolate between pointer samples so even a two-point stroke draws smoothly.
export function partialPath(points: number[][], progress: number) {
  if (progress >= 1 || points.length < 2) return points;
  let remaining = span(points) * Math.max(0, progress);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length && remaining < length) {
      const t = remaining / length;
      const head = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        (a[2] ?? 0.5) + ((b[2] ?? 0.5) - (a[2] ?? 0.5)) * t,
      ];
      return [...points.slice(0, i), head];
    }
    remaining -= length;
  }
  return points;
}
