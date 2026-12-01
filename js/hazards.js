/**
 * QuickChef(G0115) — Competing 2D Arena Hazard Pattern Engine
 * Implements telegraph warning -> active phase -> cooldown lifecycle and player impact checks.
 */

import { checkHazardCollisions } from './collision.js';

export const HAZARD_PHASES = Object.freeze({
  IDLE: 'IDLE',
  TELEGRAPH: 'TELEGRAPH',
  ACTIVE: 'ACTIVE',
  COOLDOWN: 'COOLDOWN',
});

export const HAZARD_TYPES = Object.freeze({
  STEAM_VENT: 'STEAM_VENT',
  SLIPPERY_FROST: 'SLIPPERY_FROST',
  HOT_PAN_FLARE: 'HOT_PAN_FLARE',
  GUST_DRAFT: 'GUST_DRAFT',
});

const HAZARD_DEFAULTS = Object.freeze({
  [HAZARD_TYPES.STEAM_VENT]: { radius: 46, effect: 'STUN', stunDuration: 0.75 },
  [HAZARD_TYPES.SLIPPERY_FROST]: { radius: 54, effect: 'SLIP', slipDuration: 1.2 },
  [HAZARD_TYPES.HOT_PAN_FLARE]: { radius: 50, effect: 'STUN', stunDuration: 0.9 },
  [HAZARD_TYPES.GUST_DRAFT]: { radius: 64, effect: 'PUSH', pushForce: 150 },
});

function createHazardSlot(pattern, index, floorBounds) {
  const meta = HAZARD_DEFAULTS[pattern.type] || HAZARD_DEFAULTS.STEAM_VENT;
  const padding = 95;
  const minX = floorBounds.x + padding;
  const maxX = floorBounds.x + floorBounds.width - padding;
  const minY = floorBounds.y + 70;
  const maxY = floorBounds.y + floorBounds.height - 70;

  return {
    id: `hz_${pattern.type}_${index}`,
    type: pattern.type,
    phase: HAZARD_PHASES.IDLE,
    x: minX + ((index + 1) / ((pattern.count || 1) + 1)) * (maxX - minX),
    y: (minY + maxY) * 0.5,
    radius: meta.radius,
    effect: meta.effect,
    interval: pattern.interval ?? 8.0,
    telegraphDuration: pattern.telegraph ?? 1.5,
    activeDuration: pattern.active ?? 2.4,
    cooldownDuration: 1.4,
    phaseTimer: (pattern.interval ?? 8.0) * (0.4 + index * 0.25),
    hasImpactedThisCycle: false,
    bounds: { minX, maxX, minY, maxY },
  };
}

function relocateHazard(hazard) {
  const { minX, maxX, minY, maxY } = hazard.bounds;
  hazard.x = minX + Math.random() * Math.max(10, maxX - minX);
  hazard.y = minY + Math.random() * Math.max(10, maxY - minY);
}

export function createHazardEngine(hazardPatterns = [], floorBounds) {
  let hazards = [];

  function reset(patterns = [], bounds = floorBounds) {
    hazards = [];
    if (!Array.isArray(patterns) || !bounds) return hazards;
    patterns.forEach((pattern) => {
      const count = Math.max(1, pattern.count || 1);
      for (let i = 0; i < count; i += 1) {
        hazards.push(createHazardSlot(pattern, i, bounds));
      }
    });
    return hazards;
  }

  reset(hazardPatterns, floorBounds);

  function update(dt, player) {
    const events = [];

    for (const hazard of hazards) {
      hazard.phaseTimer -= dt;

      if (hazard.phaseTimer <= 0) {
        if (hazard.phase === HAZARD_PHASES.IDLE) {
          relocateHazard(hazard);
          hazard.phase = HAZARD_PHASES.TELEGRAPH;
          hazard.phaseTimer = hazard.telegraphDuration;
          hazard.hasImpactedThisCycle = false;
          events.push({ kind: 'TELEGRAPH_START', hazard });
        } else if (hazard.phase === HAZARD_PHASES.TELEGRAPH) {
          hazard.phase = HAZARD_PHASES.ACTIVE;
          hazard.phaseTimer = hazard.activeDuration;
          events.push({ kind: 'ACTIVE_START', hazard });
        } else if (hazard.phase === HAZARD_PHASES.ACTIVE) {
          hazard.phase = HAZARD_PHASES.COOLDOWN;
          hazard.phaseTimer = hazard.cooldownDuration;
        } else {
          hazard.phase = HAZARD_PHASES.IDLE;
          hazard.phaseTimer = Math.max(2.0, hazard.interval - hazard.telegraphDuration);
        }
      }
    }

    if (player) {
      const hits = checkHazardCollisions(player, hazards);
      for (const hit of hits) {
        if (!hit.hasImpactedThisCycle) {
          hit.hasImpactedThisCycle = true;
          events.push({ kind: 'PLAYER_IMPACT', hazard: hit });
        }
      }
    }

    return events;
  }

  return {
    reset,
    update,
    getHazards: () => hazards,
    getActiveHazards: () => hazards.filter((h) => h.phase === HAZARD_PHASES.ACTIVE),
  };
}
