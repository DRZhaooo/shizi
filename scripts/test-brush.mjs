import assert from 'node:assert/strict';
import test from 'node:test';
import { outline, smooth, span } from '../app/brush.ts';

test('压感增大笔宽，未提供压力时按中等力度落笔', () => {
  const line = (p) =>
    outline({
      points: [
        [0, 0, p],
        [100, 0, p],
      ],
      width: 25,
    });
  const radius = (p) => Number(/^M0 ([^L]+)/.exec(line(p))[1]);
  assert.ok(radius(0) > 0 && radius(0) < radius(0.5) && radius(0.5) < radius(1));
  assert.equal(
    outline({
      points: [
        [0, 0],
        [100, 0],
      ],
      width: 25,
    }),
    line(0.5),
  );
});

test('笔迹回放只按平面距离计时，压力不改变中心线和长度', () => {
  const points = [
    [0, 0, 1],
    [3, 4, 0],
    [3, 4, 1],
    [3, -8, 0.25],
  ];
  assert.equal(span(points), 17);
  assert.equal(span(points.slice(0, 1)), 0);
  assert.equal(smooth(points), smooth(points.map(([x, y]) => [x, y])));
});

test('轻点、原地抬笔、急转和超出画格的轨迹在每一帧都能生成有限的闭合路径', () => {
  const strokes = [
    [[0, 0, 0]],
    [
      [4, 3],
      [4, 3],
      [4, 3, 1],
    ],
    [
      [2, 3],
      [2, 4, 1],
      [2, 3, 0],
    ],
    [
      [-1200, -1050, 0],
      [-84, 984, 1],
      [1108, -208, 0],
      [3000, 4000, 1],
    ],
  ];
  for (const points of strokes) {
    const original = structuredClone(points);
    for (let i = 1; i <= points.length; i++) {
      const path = outline({ points: points.slice(0, i), width: 38 });
      assert.match(path, /^M.*[aA].*Z$/);
      assert.doesNotMatch(path, /NaN|Infinity|undefined/);
    }
    assert.deepEqual(points, original);
  }
});

test('回放沿线段长度插值，中间点和压感平滑变化', async () => {
  const { partialPath } = await import('../app/brush.ts');
  const points = [
    [0, 0, 0.25],
    [8, 0, 0.75],
    [8, 8, 0.75],
  ];
  assert.deepEqual(partialPath(points, 0.25).at(-1), [4, 0, 0.5]);
  assert.deepEqual(partialPath(points, 0.75).at(-1), [8, 4, 0.75]);
  assert.deepEqual(partialPath(points, 1), points);
});
