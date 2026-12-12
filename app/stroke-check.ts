type Point = number[];
type Result = 'ok' | 'direction' | 'position' | 'shape' | 'order';
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const steps = 16;

// Coordinates are in the 1024-unit glyph space. Discard tiny pen movements,
// then sample by distance so pen speed and event rate do not affect the score.
function trace(points: Point[]) {
  const path = [points[0]];
  const lengths = [0];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const d = distance(path[path.length - 1], points[i]);
    if (d === 0 || (d < 12 && i < points.length - 1)) continue;
    length += d;
    lengths.push(length);
    path.push(points[i]);
  }
  let segment = 1;
  const samples = Array.from({ length: steps + 1 }, (_, i) => {
    if (i === 0 || !length) return path[0];
    const at = (length * i) / steps;
    while (lengths[segment] < at) segment++;
    const a = path[segment - 1],
      b = path[segment];
    const t = (at - lengths[segment - 1]) / (lengths[segment] - lengths[segment - 1]);
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  });
  const center = [0, 1].map((axis) => samples.reduce((sum, p) => sum + p[axis], 0) / samples.length);
  const straightness = distance(samples[0], samples[steps]) / Math.max(length, 1);
  return { samples, center, length, straightness };
}

type Trace = ReturnType<typeof trace>;

function compare(pen: Trace, target: Trace) {
  const { samples, length } = target;
  const offset = distance(pen.center, target.center);
  const position =
    offset <= Math.min(132, 78 + length * 0.1) ||
    (distance(pen.samples[0], samples[0]) < 90 && distance(pen.samples[steps], samples[steps]) < 90);
  // A short falling dot can be tapped. A tap cannot stand in for a line.
  if (pen.length < 20) {
    const falling = samples[0][1] - samples[steps][1] > length * 0.25;
    return { position, shape: length < 165 && (falling || length < 20), score: offset };
  }

  // Compare the centered paths at equal scale, without rotating or reflecting.
  // The direction of a short dot naturally varies more than a long stroke.
  let sum = 0;
  for (let i = 0; i <= steps; i++) {
    for (let axis = 0; axis < 2; axis++) {
      const a = (pen.samples[i][axis] - pen.center[axis]) / pen.length;
      const b = (samples[i][axis] - target.center[axis]) / Math.max(length, 1);
      sum += (a - b) ** 2;
    }
  }
  const deviation = Math.sqrt(sum / samples.length);
  const sizeError = Math.abs(pen.length - length);
  // Endpoint distance relative to the path length detects a missing fold.
  const shape =
    deviation <= 0.115 + Math.min(0.115, 28 / length) &&
    Math.abs(pen.straightness - target.straightness) <= 0.24 + 12 / length &&
    pen.length >= length * 0.59 - 64 &&
    pen.length <= length * 1.5 + 50;
  return { position, shape, score: offset + sizeError * 0.35 + deviation * 240 };
}

export function checkStroke(points: Point[], medians: Point[][], index: number): Result {
  if (!points.length || !medians[index]?.length) return 'shape';
  const pen = trace(points);
  const target = trace(medians[index]);
  const match = compare(pen, target);
  if (match.score < 30 && match.shape && match.position) return 'ok';
  const reverse = !match.shape && compare({ ...pen, samples: [...pen.samples].reverse() }, target);
  const backwards = reverse && reverse.position && reverse.shape;
  const score = backwards ? reverse.score : match.score;

  // Nearby parallel strokes can both be plausible. Favor the current one
  // unless another stroke is a substantially closer fit.
  for (let i = 0; i < medians.length; i++) {
    if (i === index || !medians[i].length) continue;
    const other = compare(pen, trace(medians[i]));
    if (other.position && other.shape && other.score + 32 < score) return 'order';
  }
  if (backwards) return 'direction';
  if (!match.position) return 'position';
  return match.shape ? 'ok' : 'shape';
}
