// Small vector toolkit for building poses. Units are centimetres, Y is up.

export type V3 = readonly [number, number, number];

export const DEG = Math.PI / 180;

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mix = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** The point `distance` away from `origin` in direction `dir` (dir need not be unit length). */
export const reach = (origin: V3, dir: V3, distance: number): V3 =>
  add(origin, mul(norm(dir), distance));

/** The part of `v` that is perpendicular to `axis`, as a unit vector. */
export const across = (v: V3, axis: V3): V3 => {
  const a = norm(axis);
  return norm(sub(v, mul(a, dot(v, a))));
};

/**
 * Middle joint of a two-bone limb whose ends are pinned at `from` and `to`.
 * The joint bends toward `pole`.
 */
export const bend = (from: V3, to: V3, l1: number, l2: number, pole: V3): V3 => {
  const span = sub(to, from);
  const d = Math.min(len(span), l1 + l2 - 0.01);
  const u = norm(span);
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return add(add(from, mul(u, k)), mul(across(pole, u), h));
};
