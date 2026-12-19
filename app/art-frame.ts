import type { Artwork } from './data/artworks.ts';

export type Point = { x: number; y: number };
export type Camera = Point & { scale: number };
export type Area = { width: number; height: number };

export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

// Use CSS pixels for the camera. A short axis stays centered even while
// the longer one is being panned, and no drag can lose the painting.
export function framing(work: Artwork, box: Area) {
  const fit = Math.min(box.width / work.width, box.height / work.height);
  // Keep controls stable across orientation changes. Their own height
  // must not feed back into the decision to display the navigation strip.
  const panorama = work.width / work.height >= 2.3;
  // Limit the first view of a long scroll on a tall screen. Scaling a 200px
  // high image to fill a portrait tablet would only show a few blurry marks.
  const readingHeight = Math.min(box.height, box.width * 0.67, work.height);
  const start = panorama ? Math.max(readingHeight / work.height, fit * 1.32) : fit;
  const max = Math.max(fit * 5, start * 2.5);
  const limit = (offset: number, excess: number) => (excess > 0 ? clamp(offset, -excess, 0) : -excess / 2);
  const contain = ({ scale, x, y }: Camera): Camera => {
    scale = clamp(scale, fit, max);
    return {
      scale,
      x: limit(x, work.width * scale - box.width),
      y: limit(y, work.height * scale - box.height),
    };
  };
  return { fit, max, start, panorama, contain };
}

// Keep the same point on the paper under the center of the viewport.
// For scrolls preserve magnification relative to the reading height. At
// the overview scale the entire length must still fit after a rotation.
export function reframe(work: Artwork, camera: Camera, before: Area, after: Area) {
  const a = framing(work, before),
    b = framing(work, after);
  const atFit = Math.abs(camera.scale - a.fit) < 1e-6;
  const scale = atFit ? b.fit : clamp((camera.scale * b.start) / a.start, b.fit, b.max);
  const ratio = scale / camera.scale;
  return b.contain({
    scale,
    x: after.width / 2 - (before.width / 2 - camera.x) * ratio,
    y: after.height / 2 - (before.height / 2 - camera.y) * ratio,
  });
}
