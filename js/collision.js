/**
 * QuickChef(G0115) — 2D Sprite AABB Collision & Station Interaction Zone Engine
 * Pure spatial geometry helpers with zero rendering side effects.
 */

export const DEFAULT_INTERACT_PADDING = 26;
const CORNER_SLIDE_THRESHOLD = 10;

export function rectsOverlap(a, b) {
  if (!a || !b) return false;
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function expandRect(rect, padding = 0) {
  if (!rect) return null;
  return {
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

export function getEntityCenter(entity) {
  return {
    x: entity.x + (entity.width || 0) * 0.5,
    y: entity.y + (entity.height || 0) * 0.5,
  };
}

export function distanceBetweenPoints(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Shortest Euclidean distance from point (px, py) to rectangle boundary (0 if inside).
 */
export function distancePointToRect(px, py, rect) {
  if (!rect) return Infinity;
  const nearestX = Math.max(rect.x, Math.min(px, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(py, rect.y + rect.height));
  return Math.hypot(px - nearestX, py - nearestY);
}

export function circleRectOverlap(circle, rect) {
  if (!circle || !rect) return false;
  const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Builds the 2D proximity/interaction AABB hitbox surrounding a station.
 */
export function getStationInteractionZone(station, fallbackPadding = DEFAULT_INTERACT_PADDING) {
  if (!station) return null;
  const pad = station.interactionPadding ?? fallbackPadding;
  return expandRect(station, pad);
}

/**
 * Checks whether an entity overlaps a station's interaction hitbox or radius.
 */
export function withinProximityRadius(entityA, entityB, radius = 84) {
  if (!entityA || !entityB) return false;
  if (entityB.width && entityB.height) {
    const zone = getStationInteractionZone(entityB, DEFAULT_INTERACT_PADDING);
    if (rectsOverlap(entityA, zone)) return true;
  }
  const centerA = getEntityCenter(entityA);
  const centerB = getEntityCenter(entityB);
  return distanceBetweenPoints(centerA.x, centerA.y, centerB.x, centerB.y) <= radius;
}

function clampToBounds(rect, bounds) {
  if (!bounds) return;
  rect.x = Math.max(bounds.x, Math.min(bounds.x + bounds.width - rect.width, rect.x));
  rect.y = Math.max(bounds.y, Math.min(bounds.y + bounds.height - rect.height, rect.y));
}

function canOccupy(candidateRect, solidRects, bounds) {
  if (bounds) {
    if (
      candidateRect.x < bounds.x ||
      candidateRect.x + candidateRect.width > bounds.x + bounds.width ||
      candidateRect.y < bounds.y ||
      candidateRect.y + candidateRect.height > bounds.y + bounds.height
    ) {
      return false;
    }
  }
  return !solidRects.some((s) => s && s.solid !== false && rectsOverlap(candidateRect, s));
}

function resolveSingleStepAABB(entity, dx, dy, solidRects = [], bounds = null) {
  let nextX = entity.x + dx;
  let nextY = entity.y;

  const probeX = { x: nextX, y: nextY, width: entity.width, height: entity.height };
  clampToBounds(probeX, bounds);
  nextX = probeX.x;

  let blockedXSolid = null;
  for (const solid of solidRects) {
    if (!solid || solid.solid === false) continue;
    if (rectsOverlap(probeX, solid)) {
      blockedXSolid = solid;
      if (dx > 0) {
        nextX = solid.x - entity.width;
      } else if (dx < 0) {
        nextX = solid.x + solid.width;
      } else {
        const pushLeft = (probeX.x + probeX.width) - solid.x;
        const pushRight = (solid.x + solid.width) - probeX.x;
        nextX = pushLeft < pushRight ? solid.x - entity.width : solid.x + solid.width;
      }
      probeX.x = nextX;
    }
  }

  // Gentle corner slide when grazing <= 10px of a station corner on pure horizontal input
  if (blockedXSolid && dy === 0 && dx !== 0) {
    const overlapTop = (probeX.y + entity.height) - blockedXSolid.y;
    const overlapBottom = (blockedXSolid.y + blockedXSolid.height) - probeX.y;
    const stepMag = Math.abs(dx);
    if (overlapTop > 0 && overlapTop <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapTop, stepMag);
      const slid = { x: entity.x + dx, y: nextY - nudge, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    } else if (overlapBottom > 0 && overlapBottom <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapBottom, stepMag);
      const slid = { x: entity.x + dx, y: nextY + nudge, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    }
  }

  nextY += dy;
  const probeY = { x: nextX, y: nextY, width: entity.width, height: entity.height };
  clampToBounds(probeY, bounds);
  nextY = probeY.y;

  let blockedYSolid = null;
  for (const solid of solidRects) {
    if (!solid || solid.solid === false) continue;
    if (rectsOverlap(probeY, solid)) {
      blockedYSolid = solid;
      if (dy > 0) {
        nextY = solid.y - entity.height;
      } else if (dy < 0) {
        nextY = solid.y + solid.height;
      } else {
        const pushUp = (probeY.y + probeY.height) - solid.y;
        const pushDown = (solid.y + solid.height) - probeY.y;
        nextY = pushUp < pushDown ? solid.y - entity.height : solid.y + solid.height;
      }
      probeY.y = nextY;
    }
  }

  // Gentle corner slide when grazing <= 10px of a station corner on pure vertical input
  if (blockedYSolid && dx === 0 && dy !== 0) {
    const overlapLeft = (probeY.x + entity.width) - blockedYSolid.x;
    const overlapRight = (blockedYSolid.x + blockedYSolid.width) - probeY.x;
    const stepMag = Math.abs(dy);
    if (overlapLeft > 0 && overlapLeft <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapLeft, stepMag);
      const slid = { x: nextX - nudge, y: entity.y + dy, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    } else if (overlapRight > 0 && overlapRight <= CORNER_SLIDE_THRESHOLD) {
      const nudge = Math.min(overlapRight, stepMag);
      const slid = { x: nextX + nudge, y: entity.y + dy, width: entity.width, height: entity.height };
      if (canOccupy(slid, solidRects, bounds)) {
        nextX = slid.x;
        nextY = slid.y;
      }
    }
  }

  const finalBox = { x: nextX, y: nextY, width: entity.width, height: entity.height };
  clampToBounds(finalBox, bounds);
  entity.x = finalBox.x;
  entity.y = finalBox.y;
  return { x: entity.x, y: entity.y };
}

/**
 * Axis-separated AABB movement resolution with sub-stepping so the chef collides
 * cleanly with kitchen counters and arena boundaries without clipping or getting stuck.
 */
export function resolveAABBMovement(entity, dx, dy, solidRects = [], bounds = null) {
  if (!entity) return { x: 0, y: 0 };
  const safeDx = Number.isFinite(dx) ? dx : 0;
  const safeDy = Number.isFinite(dy) ? dy : 0;
  const maxStep = Math.max(8, Math.min(entity.width || 44, entity.height || 44) * 0.35);
  const travel = Math.max(Math.abs(safeDx), Math.abs(safeDy));
  const substeps = Math.max(1, Math.ceil(travel / maxStep));
  const stepX = safeDx / substeps;
  const stepY = safeDy / substeps;

  for (let i = 0; i < substeps; i += 1) {
    resolveSingleStepAABB(entity, stepX, stepY, solidRects, bounds);
  }

  return { x: entity.x, y: entity.y };
}

/**
 * Finds a station hit by world coordinates (x, y) within an optional padding margin.
 */
export function findStationAtPoint(worldX, worldY, stations = [], padding = 10) {
  if (!Array.isArray(stations)) return null;
  for (const station of stations) {
    if (
      worldX >= station.x - padding &&
      worldX <= station.x + station.width + padding &&
      worldY >= station.y - padding &&
      worldY <= station.y + station.height + padding
    ) {
      return station;
    }
  }
  return null;
}

/**
 * Computes the nearest unobstructed standing center point adjacent to a station
 * so click-to-station navigation brings the chef cleanly within interaction range.
 */
export function computeStationApproachPoint(player, station, solidStations = [], bounds = null) {
  if (!player || !station) return null;
  const pw = player.width;
  const ph = player.height;
  const sx = station.x + station.width * 0.5;
  const sy = station.y + station.height * 0.5;
  const gap = 10;

  const candidates = [
    { x: sx, y: station.y + station.height + ph * 0.5 + gap }, // below
    { x: sx, y: station.y - ph * 0.5 - gap }, // above
    { x: station.x - pw * 0.5 - gap, y: sy }, // left
    { x: station.x + station.width + pw * 0.5 + gap, y: sy }, // right
  ];

  const pCenter = getEntityCenter(player);
  let bestPoint = null;
  let bestDist = Infinity;

  for (const pt of candidates) {
    const testRect = {
      x: pt.x - pw * 0.5,
      y: pt.y - ph * 0.5,
      width: pw,
      height: ph,
    };

    if (!canOccupy(testRect, solidStations, bounds)) continue;

    let d = distanceBetweenPoints(pCenter.x, pCenter.y, pt.x, pt.y);
    if (!isSegmentUnblocked(pCenter.x, pCenter.y, pt.x, pt.y, solidStations, bounds, pw * 0.5, ph * 0.5)) {
      const pathPts = findShortestPath(pCenter, pt, solidStations, bounds, pw, ph);
      let pathLen = 0;
      let prev = pCenter;
      for (const wp of pathPts) {
        pathLen += distanceBetweenPoints(prev.x, prev.y, wp.x, wp.y);
        prev = wp;
      }
      if (pathLen > 0) d = pathLen;
    }
    if (d < bestDist) {
      bestDist = d;
      bestPoint = pt;
    }
  }

  return bestPoint;
}

export function isSegmentUnblocked(ax, ay, bx, by, solidStations = [], bounds = null, halfW = 22, halfH = 22) {
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(dist / 10));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = ax + (bx - ax) * t;
    const py = ay + (by - ay) * t;
    const box = {
      x: px - halfW,
      y: py - halfH,
      width: halfW * 2,
      height: halfH * 2,
    };
    if (!canOccupy(box, solidStations, bounds)) {
      return false;
    }
  }
  return true;
}

/**
 * Finds the shortest obstacle-free 2D path around kitchen counters using
 * an 8-directional grid A* search with string-pulled diagonal path smoothing.
 */
export function findShortestPath(
  startPt,
  goalPt,
  solidStations = [],
  bounds = null,
  entityWidth = 44,
  entityHeight = 44
) {
  if (!startPt || !goalPt) return [];
  const halfW = (entityWidth || 44) * 0.5;
  const halfH = (entityHeight || 44) * 0.5;

  const clampPt = (pt) => {
    if (!bounds) return { x: pt.x, y: pt.y };
    return {
      x: Math.max(bounds.x + halfW + 1, Math.min(bounds.x + bounds.width - halfW - 1, pt.x)),
      y: Math.max(bounds.y + halfH + 1, Math.min(bounds.y + bounds.height - halfH - 1, pt.y)),
    };
  };

  const start = clampPt(startPt);
  const rawGoal = clampPt(goalPt);

  if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
    return [rawGoal];
  }

  // Fast direct straight-line check when unobstructed
  if (
    canOccupy(
      { x: rawGoal.x - halfW, y: rawGoal.y - halfH, width: halfW * 2, height: halfH * 2 },
      solidStations,
      bounds
    ) &&
    isSegmentUnblocked(start.x, start.y, rawGoal.x, rawGoal.y, solidStations, bounds, halfW, halfH)
  ) {
    return [rawGoal];
  }

  const cellSize = 20;
  const cols = Math.max(4, Math.floor(bounds.width / cellSize));
  const rows = Math.max(4, Math.floor(bounds.height / cellSize));
  const walkable = new Uint8Array(cols * rows);

  const cellCenter = (c, r) => ({
    x: bounds.x + (c + 0.5) * cellSize,
    y: bounds.y + (r + 0.5) * cellSize,
  });

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const ctr = cellCenter(c, r);
      const box = {
        x: ctr.x - halfW,
        y: ctr.y - halfH,
        width: halfW * 2,
        height: halfH * 2,
      };
      walkable[r * cols + c] = canOccupy(box, solidStations, bounds) ? 1 : 0;
    }
  }

  const toCell = (pt) => ({
    c: Math.max(0, Math.min(cols - 1, Math.floor((pt.x - bounds.x) / cellSize))),
    r: Math.max(0, Math.min(rows - 1, Math.floor((pt.y - bounds.y) / cellSize))),
  });

  const findNearestWalkable = (cell, refPt) => {
    if (walkable[cell.r * cols + cell.c]) return cell;
    let best = null;
    let bestD2 = Infinity;
    for (let rad = 1; rad <= 7; rad += 1) {
      for (let dr = -rad; dr <= rad; dr += 1) {
        for (let dc = -rad; dc <= rad; dc += 1) {
          const nc = cell.c + dc;
          const nr = cell.r + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          if (!walkable[nr * cols + nc]) continue;
          const ctr = cellCenter(nc, nr);
          const d2 = (ctr.x - refPt.x) ** 2 + (ctr.y - refPt.y) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = { c: nc, r: nr };
          }
        }
      }
      if (best) return best;
    }
    return cell;
  };

  const sCell = findNearestWalkable(toCell(start), start);
  const gCell = findNearestWalkable(toCell(rawGoal), rawGoal);
  const startIsExactClear = canOccupy(
    { x: start.x - halfW, y: start.y - halfH, width: halfW * 2, height: halfH * 2 },
    solidStations,
    bounds
  );
  const effectiveStart = startIsExactClear ? start : cellCenter(sCell.c, sCell.r);
  const goalIsExactClear = canOccupy(
    { x: rawGoal.x - halfW, y: rawGoal.y - halfH, width: halfW * 2, height: halfH * 2 },
    solidStations,
    bounds
  );
  const finalGoal = goalIsExactClear ? rawGoal : cellCenter(gCell.c, gCell.r);

  if (sCell.c === gCell.c && sCell.r === gCell.r) {
    return [finalGoal];
  }

  const total = cols * rows;
  const gScore = new Float64Array(total).fill(Infinity);
  const fScore = new Float64Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const startIdx = sCell.r * cols + sCell.c;
  const goalIdx = gCell.r * cols + gCell.c;

  const octile = (c1, r1, c2, r2) => {
    const dx = Math.abs(c1 - c2);
    const dy = Math.abs(r1 - r2);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };

  gScore[startIdx] = 0;
  fScore[startIdx] = octile(sCell.c, sCell.r, gCell.c, gCell.r);
  const open = [startIdx];
  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

  let found = false;
  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i += 1) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const currIdx = open.splice(bestPos, 1)[0];
    if (currIdx === goalIdx) {
      found = true;
      break;
    }
    closed[currIdx] = 1;
    const cc = currIdx % cols;
    const cr = (currIdx - cc) / cols;

    for (const [dc, dr, stepCost] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (closed[nIdx] || !walkable[nIdx]) continue;
      // Disallow diagonal squeezing across blocked orthogonal corners
      if (dc !== 0 && dr !== 0) {
        if (!walkable[cr * cols + nc] || !walkable[nr * cols + cc]) continue;
      }

      const tentativeG = gScore[currIdx] + stepCost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = currIdx;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + octile(nc, nr, gCell.c, gCell.r);
        if (!open.includes(nIdx)) {
          open.push(nIdx);
        }
      }
    }
  }

  if (!found) {
    return [finalGoal];
  }

  const rawPoints = [];
  let trace = goalIdx;
  while (trace !== -1 && trace !== startIdx) {
    const tc = trace % cols;
    const tr = (trace - tc) / cols;
    rawPoints.push(cellCenter(tc, tr));
    trace = cameFrom[trace];
  }
  rawPoints.reverse();
  if (rawPoints.length > 0) {
    rawPoints[rawPoints.length - 1] = finalGoal;
  } else {
    rawPoints.push(finalGoal);
  }

  // Greedy string-pulling smoother for short clean diagonal segments
  const smoothed = [];
  let anchor = effectiveStart;
  let i = 0;
  while (i < rawPoints.length) {
    let farthest = i;
    for (let j = rawPoints.length - 1; j > i; j -= 1) {
      if (isSegmentUnblocked(anchor.x, anchor.y, rawPoints[j].x, rawPoints[j].y, solidStations, bounds, halfW, halfH)) {
        farthest = j;
        break;
      }
    }
    smoothed.push(rawPoints[farthest]);
    anchor = rawPoints[farthest];
    i = farthest + 1;
  }

  return smoothed.length > 0 ? smoothed : [finalGoal];
}

/**
 * Finds the nearest interactable station whose 2D proximity hitbox overlaps the player,
 * ranking by edge distance with a subtle facing-alignment tie-breaker.
 */
export function findNearestInteractable(player, stations = [], fallbackPadding = DEFAULT_INTERACT_PADDING) {
  if (!player || !Array.isArray(stations)) return null;
  const playerCenter = getEntityCenter(player);
  const fx = player.facingX ?? 0;
  const fy = player.facingY ?? 1;
  // Support callers passing a large radius (e.g. 80) by mapping to edge padding cleanly
  const effectivePadding = fallbackPadding > 45 ? DEFAULT_INTERACT_PADDING : fallbackPadding;

  let best = null;
  let bestScore = Infinity;

  for (const station of stations) {
    const zone = getStationInteractionZone(station, effectivePadding);
    if (!rectsOverlap(player, zone)) continue;

    const edgeDist = distancePointToRect(playerCenter.x, playerCenter.y, station);
    const center = getEntityCenter(station);
    const toStationX = center.x - playerCenter.x;
    const toStationY = center.y - playerCenter.y;
    const len = Math.hypot(toStationX, toStationY) || 1;
    const facingDot = (toStationX / len) * fx + (toStationY / len) * fy;

    const score = edgeDist - facingDot * 8;
    if (score < bestScore) {
      best = station;
      bestScore = score;
    }
  }

  return best;
}

/**
 * Checks whether the player sprite overlaps any currently ACTIVE arena hazards.
 */
export function checkHazardCollisions(player, hazards = []) {
  if (!player || !Array.isArray(hazards)) return [];
  const hits = [];

  for (const hazard of hazards) {
    if (!hazard || hazard.phase !== 'ACTIVE') continue;
    if (typeof hazard.radius === 'number') {
      const circle = { x: hazard.x, y: hazard.y, radius: hazard.radius };
      if (circleRectOverlap(circle, player)) {
        hits.push(hazard);
      }
    } else if (rectsOverlap(player, hazard)) {
      hits.push(hazard);
    }
  }

  return hits;
}
