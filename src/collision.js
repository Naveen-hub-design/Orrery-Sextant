/**
 * Geometric & angular collision utilities for Orrery Sextant.
 */

export function normalizeDeg(deg) {
  let a = deg % 360;
  if (a < 0) a += 360;
  return a;
}

export function shortestAngleDiffDeg(a, b) {
  let diff = normalizeDeg(a) - normalizeDeg(b);
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function distSq(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

export function circleIntersectsCircle(x1, y1, r1, x2, y2, r2) {
  const rSum = r1 + r2;
  return distSq(x1, y1, x2, y2) <= rSum * rSum;
}

export function circleIntersectsRect(cx, cy, r, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  return distSq(cx, cy, closestX, closestY) <= r * r;
}

export function pointInRect(px, py, rect, margin = 0) {
  return (
    px >= rect.x - margin &&
    px <= rect.x + rect.w + margin &&
    py >= rect.y - margin &&
    py <= rect.y + rect.h + margin
  );
}

export function isPointInAnyRect(px, py, rects, margin = 0) {
  for (let i = 0; i < rects.length; i++) {
    if (pointInRect(px, py, rects[i], margin)) return true;
  }
  return false;
}

/**
 * Resolves overlap between a circle (player) and an axis-aligned solid rectangle.
 * Returns adjusted { x, y, collided }.
 */
export function resolveCircleRect(cx, cy, r, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const d2 = dx * dx + dy * dy;

  if (d2 >= r * r) {
    return { x: cx, y: cy, collided: false };
  }

  if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    const push = r - d;
    return {
      x: cx + (dx / d) * push,
      y: cy + (dy / d) * push,
      collided: true,
    };
  }

  // Center is inside rect: push out via nearest edge
  const leftDist = cx - rect.x;
  const rightDist = rect.x + rect.w - cx;
  const topDist = cy - rect.y;
  const bottomDist = rect.y + rect.h - cy;
  const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);

  if (minDist === leftDist) return { x: rect.x - r, y: cy, collided: true };
  if (minDist === rightDist) return { x: rect.x + rect.w + r, y: cy, collided: true };
  if (minDist === topDist) return { x: cx, y: rect.y - r, collided: true };
  return { x: cx, y: rect.y + rect.h + r, collided: true };
}

/**
 * Closest point and shortest distance from point (px, py) to segment (x1, y1)-(x2, y2).
 */
export function pointToSegmentClosest(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) {
    return { x: x1, y: y1, dist: Math.sqrt(distSq(px, py, x1, y1)) };
  }
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  const projX = x1 + t * vx;
  const projY = y1 + t * vy;
  return { x: projX, y: projY, dist: Math.sqrt(distSq(px, py, projX, projY)) };
}

export function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  return pointToSegmentClosest(px, py, x1, y1, x2, y2).dist;
}

export function circleIntersectsCapsule(cx, cy, cr, x1, y1, x2, y2, capsuleRadius) {
  return pointToSegmentDist(cx, cy, x1, y1, x2, y2) <= cr + capsuleRadius;
}
