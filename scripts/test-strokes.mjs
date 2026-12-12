import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { checkStroke } from '../app/stroke-check.ts';
import { characters } from '../app/data/characters.ts';
import { lessons } from '../app/data/lessons.ts';

const require = createRequire(import.meta.url);
const strokes = (char) => require(`hanzi-writer-data/${char}.json`).medians;
const glyphs = new Set([...characters, ...lessons.flatMap((group) => group.items)].map((item) => item.char));

test('常用字与课程字的原笔迹、偏移、反向和相邻错序', () => {
  for (const char of glyphs) {
    const paths = strokes(char);
    paths.forEach((p, i) => {
      const label = `${char} 第 ${i + 1} 笔`;
      assert.equal(checkStroke(p, paths, i), 'ok', label);
      assert.equal(
        checkStroke(
          p.map(([x, y]) => [x + 38, y - 26]),
          paths,
          i,
        ),
        'ok',
        label,
      );
      assert.equal(checkStroke([...p].reverse(), paths, i), 'direction', label);
      if (paths[i + 1]) assert.equal(checkStroke(paths[i + 1], paths, i), 'order', label);
    });
  }
});

test('允许短点轻触、重复采样和轻微抖动，但不能用点代替长笔', () => {
  const paths = strokes('永');
  assert.equal(checkStroke([[480, 780]], paths, 0), 'ok');
  assert.equal(
    checkStroke(
      [
        [453, 805],
        [453, 805],
        [450, 808],
        [459, 807],
        [533, 747],
      ],
      paths,
      0,
    ),
    'ok',
  );
  assert.equal(checkStroke([[514, 392]], paths, 1), 'shape');
  assert.equal(checkStroke([], paths, 0), 'shape');
  assert.equal(
    checkStroke(
      [
        [30, 15],
        [122, -50],
      ],
      paths,
      0,
    ),
    'position',
  );
});

test('丢帧时保留拐角即可，不能以直线代替转折', () => {
  const paths = strokes('永');
  assert.equal(
    checkStroke(
      [
        [320, 580],
        [499, 595],
        [499, 28],
        [412, 83],
      ],
      paths,
      1,
    ),
    'ok',
  );
  assert.equal(
    checkStroke(
      [
        [310, 570],
        [352, 81],
      ],
      paths,
      1,
    ),
    'shape',
  );
  const day = strokes('日');
  assert.equal(
    checkStroke(
      [
        [326, 661],
        [699, 660],
        [698, 85],
      ],
      day,
      1,
    ),
    'ok',
  );
  assert.equal(
    checkStroke(
      [
        [326, 661],
        [698, 85],
      ],
      day,
      1,
    ),
    'shape',
  );
});
