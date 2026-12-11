// Small 2D vector helpers shared by the physics, the layout and the renderer. Plain functions on
// {x, y} objects keep the hot loop free of allocation-heavy classes.

export function len(x, y) {
  return Math.hypot(x, y);
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Closest point on segment AB to point P, with its parameter t in [0, 1]. */
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = clamp(t, 0, 1);
  return { x: ax + dx * t, y: ay + dy * t, t };
}

/** Does segment P0P1 cross segment AB? Used for gates, spinners and ramp mouths. */
export function segmentsCross(p0x, p0y, p1x, p1y, ax, ay, bx, by) {
  const d1 = (bx - ax) * (p0y - ay) - (by - ay) * (p0x - ax);
  const d2 = (bx - ax) * (p1y - ay) - (by - ay) * (p1x - ax);
  if ((d1 > 0) === (d2 > 0)) return false;
  const d3 = (p1x - p0x) * (ay - p0y) - (p1y - p0y) * (ax - p0x);
  const d4 = (p1x - p0x) * (by - p0y) - (p1y - p0y) * (bx - p0x);
  return (d3 > 0) !== (d4 > 0);
}

/** Points along a circular arc, for walls built as chains of short segments. */
export function arcPoints(cx, cy, r, a0, a1, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

/** Points along a cubic Bezier, used for ramp tracks and habitrails. */
export function bezierPoints(p0, p1, p2, p3, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    pts.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return pts;
}

/** Cumulative arc length of a polyline, so a ball can travel along it at a set speed. */
export function polylineLengths(pts) {
  const acc = [0];
  for (let i = 1; i < pts.length; i += 1) acc.push(acc[i - 1] + len(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return acc;
}

/** The point and direction at distance s along a polyline with cumulative lengths acc. */
export function pointAlong(pts, acc, s) {
  const total = acc[acc.length - 1];
  const d = clamp(s, 0, total);
  let i = 1;
  while (i < acc.length - 1 && acc[i] < d) i += 1;
  const seg = acc[i] - acc[i - 1] || 1;
  const t = (d - acc[i - 1]) / seg;
  const a = pts[i - 1];
  const b = pts[i];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = len(dx, dy) || 1;
  return { x: a.x + dx * t, y: a.y + dy * t, dx: dx / l, dy: dy / l };
}
