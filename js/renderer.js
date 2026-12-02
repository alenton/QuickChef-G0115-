/**
 * QuickChef(G0115) — Multi-Layer 2D HTML5 Canvas Renderer
 * Layers:
 *  1. Alpine mountain backdrop & chalet timber frame
 *  2. Drifting mountain mist & soft snow particles
 *  3. Kitchen arena floor, counters, and stations
 *  4. Competing hazard telegraphs & active hazard visuals
 *  5. Customer queue, plated dishes, player chef sprite, and Head Chef badge
 *  6. Foreground FX & phase banners
 */

import { ARENA_CONFIG, STATION_TYPES, getHeldIngredients } from './entities.js';
import { getStationInteractionZone } from './collision.js';
import { HAZARD_PHASES, HAZARD_TYPES } from './hazards.js';
import { renderHeadChefSprite } from './headchef.js';
import { getLevelConfig } from './level.js';
import { getIngredientById, getRecipeById } from './recipes.js';

function drawRoundedRect(ctx, x, y, width, height, radius = 8) {
  const r = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const PANORAMIC_WINDOWS = Object.freeze([
  { x: 30, y: 12, width: 268, height: 148, mullions: [164] },
  { x: 324, y: 12, width: 632, height: 148, mullions: [534, 746] },
  { x: 982, y: 12, width: 268, height: 148, mullions: [1116] },
]);

const VISTA_TREES = Object.freeze([
  { x: 56, y: 158, h: 68, w: 28, kind: 'pine', phase: 0.2, shade: '#1b4738' },
  { x: 92, y: 158, h: 86, w: 34, kind: 'cedar', phase: 0.9, shade: '#245842' },
  { x: 138, y: 160, h: 58, w: 24, kind: 'pine', phase: 1.7, shade: '#173e31' },
  { x: 192, y: 158, h: 78, w: 31, kind: 'pine', phase: 2.3, shade: '#21503c' },
  { x: 242, y: 159, h: 64, w: 26, kind: 'cedar', phase: 3.1, shade: '#2a6248' },
  { x: 282, y: 160, h: 52, w: 22, kind: 'pine', phase: 0.6, shade: '#1b4738' },

  { x: 354, y: 159, h: 66, w: 28, kind: 'cedar', phase: 1.2, shade: '#21523d' },
  { x: 404, y: 158, h: 82, w: 33, kind: 'pine', phase: 2.1, shade: '#184032' },
  { x: 452, y: 160, h: 56, w: 24, kind: 'pine', phase: 2.9, shade: '#286047' },
  { x: 510, y: 159, h: 72, w: 29, kind: 'cedar', phase: 0.4, shade: '#1d4a39' },
  { x: 588, y: 160, h: 60, w: 25, kind: 'pine', phase: 1.5, shade: '#245842' },
  { x: 646, y: 158, h: 76, w: 32, kind: 'cedar', phase: 2.7, shade: '#1a4335' },
  { x: 716, y: 159, h: 62, w: 26, kind: 'pine', phase: 3.6, shade: '#2b664b' },
  { x: 784, y: 158, h: 80, w: 32, kind: 'pine', phase: 0.8, shade: '#1d4a39' },
  { x: 846, y: 160, h: 58, w: 24, kind: 'cedar', phase: 1.9, shade: '#265c45' },
  { x: 912, y: 158, h: 72, w: 30, kind: 'pine', phase: 2.5, shade: '#173e31' },

  { x: 1006, y: 159, h: 74, w: 30, kind: 'pine', phase: 0.5, shade: '#1f4f3c' },
  { x: 1054, y: 158, h: 88, w: 35, kind: 'cedar', phase: 1.6, shade: '#275d45' },
  { x: 1106, y: 160, h: 62, w: 26, kind: 'pine', phase: 2.4, shade: '#184032' },
  { x: 1158, y: 158, h: 78, w: 32, kind: 'cedar', phase: 3.3, shade: '#2b664b' },
  { x: 1212, y: 159, h: 68, w: 28, kind: 'pine', phase: 1.1, shade: '#1d4a39' },
]);

const MIST_BANDS = Object.freeze([
  { y: 74, rx: 230, ry: 22, speed: 12, offset: 0, fadeFreq: 0.24, fadePhase: 0.3, maxAlpha: 0.19 },
  { y: 100, rx: 270, ry: 26, speed: 18, offset: 410, fadeFreq: 0.31, fadePhase: 1.7, maxAlpha: 0.24 },
  { y: 126, rx: 250, ry: 24, speed: -14, offset: 820, fadeFreq: 0.21, fadePhase: 2.9, maxAlpha: 0.21 },
  { y: 146, rx: 310, ry: 22, speed: 22, offset: 220, fadeFreq: 0.28, fadePhase: 4.1, maxAlpha: 0.26 },
  { y: 112, rx: 210, ry: 20, speed: -19, offset: 1080, fadeFreq: 0.35, fadePhase: 0.9, maxAlpha: 0.17 },
]);

const MIST_MOTES = Object.freeze(
  Array.from({ length: 24 }, (_, idx) => ({
    x: (idx * 137) % 1280,
    y: idx < 10 ? 22 + (idx * 29) % 130 : 196 + ((idx - 10) * 67) % 440,
    radius: idx < 10 ? 1.8 + (idx % 3) * 0.7 : 2.2 + (idx % 4) * 0.9,
    driftX: (idx % 2 === 0 ? 1 : -1) * (8 + (idx % 5) * 3.2),
    riseY: 5 + (idx % 4) * 2.4,
    phase: idx * 0.78,
    alpha: idx < 10 ? 0.38 : 0.14 + (idx % 3) * 0.04,
    warm: idx >= 10 && idx % 3 === 0,
  }))
);

export function createRenderer(canvas) {
  const mainCtx = canvas.getContext('2d');
  let ctx = mainCtx;
  const width = ARENA_CONFIG.canvasWidth;
  const height = ARENA_CONFIG.canvasHeight;
  let scaleX = 1;
  let scaleY = 1;

  // Offscreen static-layer caches (created lazily in real browsers for fast 60fps blits)
  let skyCacheCanvas = null;
  let cachedSkyLevel = -1;
  let arenaFloorCacheCanvas = null;
  let cachedFloorKey = '';

  function canUseOffscreenCache() {
    return (
      typeof document !== 'undefined' &&
      typeof document.createElement === 'function' &&
      mainCtx &&
      typeof mainCtx.drawImage === 'function'
    );
  }

  function ensureStaticCaches(fb, levelNum = 1, levelTheme = null) {
    if (!canUseOffscreenCache()) return false;
    const safeFb = fb || ARENA_CONFIG.floorBounds;
    const safeLevel = levelNum || 1;
    const floorKey = `${safeFb.x},${safeFb.y},${safeFb.width},${safeFb.height},L${safeLevel}`;

    if (!skyCacheCanvas || cachedSkyLevel !== safeLevel) {
      const skyOff = document.createElement('canvas');
      skyOff.width = width;
      skyOff.height = height;
      const offCtx = skyOff.getContext('2d');
      if (!offCtx) return false;
      ctx = offCtx;
      try {
        renderMountainBackdrop(0, levelTheme);
      } finally {
        ctx = mainCtx;
      }
      skyCacheCanvas = skyOff;
      cachedSkyLevel = safeLevel;
    }

    if (!arenaFloorCacheCanvas || cachedFloorKey !== floorKey) {
      const floorOff = document.createElement('canvas');
      floorOff.width = width;
      floorOff.height = height;
      const offCtx = floorOff.getContext('2d');
      if (!offCtx) return false;
      ctx = offCtx;
      try {
        renderLodgeArchitecture(0);
        renderTimberAndStoneFloor(safeFb, levelTheme);
      } finally {
        ctx = mainCtx;
      }
      arenaFloorCacheCanvas = floorOff;
      cachedFloorKey = floorKey;
    }

    return true;
  }

  /**
   * Keeps the physical canvas buffer sharp across desktop DPIs while capping fill load
   * so rendering stays consistently lightweight and lag-free.
   */
  function resizeCanvas() {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') {
      scaleX = 1;
      scaleY = 1;
      return { width, height, dpr: 1 };
    }

    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { width: canvas.width || width, height: canvas.height || height, dpr: 1 };
    }

    const rawDpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const dpr = Math.max(1, Math.min(rawDpr, 1.5));
    const targetW = Math.min(1920, Math.max(width, Math.round(rect.width * dpr)));
    const targetH = Math.min(1080, Math.max(height, Math.round(rect.height * dpr)));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    scaleX = canvas.width / width;
    scaleY = canvas.height / height;
    return { width: canvas.width, height: canvas.height, dpr };
  }

  /**
   * Maps browser client coordinates (e.g. pointer clicks) into logical 1280x720 arena space.
   */
  function screenToWorld(clientX, clientY) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') {
      return { x: clientX, y: clientY };
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * width,
      y: ((clientY - rect.top) / rect.height) * height,
    };
  }

  function drawSwayingEvergreen(tree, elapsed) {
    const swayTop = Math.sin(elapsed * 1.45 + tree.phase) * 3.4;
    const swayMid = swayTop * 0.55;
    const swayLow = swayTop * 0.25;
    const baseY = tree.y;
    const x = tree.x;
    const h = tree.h;
    const w = tree.w;

    // Trunk
    ctx.fillStyle = '#2d1c14';
    ctx.fillRect(x - 2.5, baseY - h * 0.22, 5, h * 0.24);

    ctx.fillStyle = tree.shade;
    if (tree.kind === 'cedar') {
      // Broad, feathered alpine cedar tiers
      const tiers = [
        { yBot: baseY - h * 0.14, yTop: baseY - h * 0.48, halfW: w * 0.62, sway: swayLow },
        { yBot: baseY - h * 0.36, yTop: baseY - h * 0.72, halfW: w * 0.48, sway: swayMid },
        { yBot: baseY - h * 0.58, yTop: baseY - h, halfW: w * 0.34, sway: swayTop },
      ];
      for (const tier of tiers) {
        ctx.beginPath();
        ctx.moveTo(x + tier.sway, tier.yTop);
        ctx.quadraticCurveTo(x + tier.halfW * 0.65 + tier.sway * 0.5, tier.yBot - 6, x + tier.halfW, tier.yBot);
        ctx.quadraticCurveTo(x, tier.yBot + 4, x - tier.halfW, tier.yBot);
        ctx.quadraticCurveTo(x - tier.halfW * 0.65 + tier.sway * 0.5, tier.yBot - 6, x + tier.sway, tier.yTop);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Crisp layered alpine pine silhouette
      const tiers = [
        { yBot: baseY - h * 0.12, yTop: baseY - h * 0.46, halfW: w * 0.54, sway: swayLow },
        { yBot: baseY - h * 0.35, yTop: baseY - h * 0.73, halfW: w * 0.42, sway: swayMid },
        { yBot: baseY - h * 0.6, yTop: baseY - h, halfW: w * 0.3, sway: swayTop },
      ];
      for (const tier of tiers) {
        ctx.beginPath();
        ctx.moveTo(x + tier.sway, tier.yTop);
        ctx.lineTo(x + tier.halfW + tier.sway * 0.2, tier.yBot);
        ctx.lineTo(x - tier.halfW + tier.sway * 0.2, tier.yBot);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function renderExteriorGreenery(elapsed) {
    // Lush mountain shrubbery & fern bank outside the panoramic windows
    const mounds = [
      [58, 160, 44, 20, '#23593a'], [118, 161, 56, 22, '#2f7249'], [196, 160, 48, 19, '#3d8654'],
      [268, 161, 46, 18, '#286441'], [360, 160, 52, 22, '#2d6e46'], [438, 161, 56, 20, '#3a8252'],
      [518, 160, 48, 21, '#255d3c'], [604, 161, 60, 22, '#34784d'], [688, 160, 52, 19, '#438d59'],
      [768, 161, 54, 21, '#2b6a44'], [852, 160, 58, 20, '#387e50'], [928, 161, 44, 18, '#23593a'],
      [1018, 160, 50, 21, '#2e7047'], [1092, 161, 54, 22, '#3c8554'], [1174, 160, 52, 20, '#27613f'],
      [1238, 161, 44, 19, '#35794d'],
    ];

    for (const [mx, my, rx, ry, color] of mounds) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(mx, my, rx, ry, 0, Math.PI, 0);
      ctx.fill();
    }

    // Swaying alpine fern tufts & wildflower accents along exterior window ledge
    for (let i = 0; i < 18; i += 1) {
      const fx = 48 + i * 68;
      const sway = Math.sin(elapsed * 1.9 + i * 0.7) * 2.4;
      ctx.strokeStyle = i % 2 === 0 ? '#58a869' : '#439157';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, 160);
      ctx.quadraticCurveTo(fx - 6 + sway, 146, fx - 10 + sway, 140);
      ctx.moveTo(fx, 160);
      ctx.quadraticCurveTo(fx + 5 + sway, 145, fx + 9 + sway, 139);
      ctx.stroke();

      if (i % 3 === 0) {
        ctx.fillStyle = i % 2 === 0 ? '#f6d678' : '#ec8f7b';
        ctx.beginPath();
        ctx.arc(fx + sway * 0.5, 147, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function renderMountainBackdrop(elapsed, theme = null) {
    // Crisp modern sunlit golden-yellow morning sky warming toward alpine horizon (unique shade per level!)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 178);
    skyGrad.addColorStop(0, theme?.skyTop || '#92400e');
    skyGrad.addColorStop(0.38, theme?.skyMid || '#d97706');
    skyGrad.addColorStop(0.75, theme?.accent || '#facc15');
    skyGrad.addColorStop(1, theme?.skyHorizon || '#fef9c3');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, 182);

    // Lower interior warm dark-graphite studio wall backing
    ctx.fillStyle = '#181409';
    ctx.fillRect(0, 174, width, height - 174);

    // Soft morning sun & alpine atmospheric glow
    const sunGrad = ctx.createRadialGradient(1018, 56, 8, 1018, 56, 125);
    sunGrad.addColorStop(0, 'rgba(255, 246, 214, 0.92)');
    sunGrad.addColorStop(0.3, 'rgba(255, 224, 166, 0.45)');
    sunGrad.addColorStop(1, 'rgba(255, 224, 166, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(1018, 56, 125, 0, Math.PI * 2);
    ctx.fill();

    // Layer 1: Far alpine mountain ridge
    ctx.fillStyle = '#557b98';
    ctx.beginPath();
    ctx.moveTo(0, 168);
    ctx.lineTo(120, 62);
    ctx.lineTo(240, 118);
    ctx.lineTo(395, 38);
    ctx.lineTo(548, 112);
    ctx.lineTo(710, 44);
    ctx.lineTo(860, 114);
    ctx.lineTo(1045, 36);
    ctx.lineTo(1185, 105);
    ctx.lineTo(1280, 58);
    ctx.lineTo(1280, 175);
    ctx.lineTo(0, 175);
    ctx.closePath();
    ctx.fill();

    // Far snow caps
    ctx.fillStyle = '#e7f1f8';
    const farCaps = [
      [120, 62, 92, 87, 152, 90],
      [395, 38, 356, 72, 434, 75],
      [710, 44, 672, 76, 748, 78],
      [1045, 36, 1004, 70, 1084, 73],
    ];
    for (const [px, py, lx, ly, rx, ry] of farCaps) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx, ly);
      ctx.lineTo(px, py + 19);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
    }

    // Layer 2: Mid alpine mountain ridge
    ctx.fillStyle = '#335870';
    ctx.beginPath();
    ctx.moveTo(0, 172);
    ctx.lineTo(85, 108);
    ctx.lineTo(210, 74);
    ctx.lineTo(340, 134);
    ctx.lineTo(500, 70);
    ctx.lineTo(638, 132);
    ctx.lineTo(805, 68);
    ctx.lineTo(955, 128);
    ctx.lineTo(1120, 78);
    ctx.lineTo(1280, 122);
    ctx.lineTo(1280, 176);
    ctx.lineTo(0, 176);
    ctx.closePath();
    ctx.fill();

    // Mid ridge snow highlights
    ctx.fillStyle = 'rgba(235, 244, 252, 0.72)';
    const midCaps = [
      [210, 74, 178, 96, 236, 100],
      [500, 70, 466, 95, 530, 98],
      [805, 68, 772, 94, 836, 97],
      [1120, 78, 1088, 101, 1148, 104],
    ];
    for (const [px, py, lx, ly, rx, ry] of midCaps) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx, ly);
      ctx.lineTo(px + 2, py + 15);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
    }

    // Layer 3: Near forested foothills
    ctx.fillStyle = '#204248';
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.quadraticCurveTo(160, 120, 320, 146);
    ctx.quadraticCurveTo(490, 118, 650, 145);
    ctx.quadraticCurveTo(840, 116, 1020, 146);
    ctx.quadraticCurveTo(1160, 124, 1280, 148);
    ctx.lineTo(1280, 176);
    ctx.lineTo(0, 176);
    ctx.closePath();
    ctx.fill();

    // Swaying pine & cedar tree silhouettes along the vista slopes
    for (const tree of VISTA_TREES) {
      drawSwayingEvergreen(tree, elapsed);
    }

    // Lush alpine greenery along the window terrace
    renderExteriorGreenery(elapsed);
  }

  function renderMistLayer(elapsed) {
    ctx.save();
    // Clip drifting morning mist bands to the mountain vista outside the lodge windows
    ctx.beginPath();
    ctx.rect(0, 10, width, 152);
    ctx.clip();

    for (const band of MIST_BANDS) {
      const span = width + band.rx * 2;
      let driftX = (band.offset + elapsed * band.speed) % span;
      if (driftX < 0) driftX += span;
      driftX -= band.rx;

      // Smoothly fade mist bands in and out over time
      const fadeWave = 0.5 + 0.5 * Math.sin(elapsed * band.fadeFreq + band.fadePhase);
      const alpha = band.maxAlpha * (0.22 + 0.78 * fadeWave);

      const grad = ctx.createRadialGradient(driftX, band.y, 10, driftX, band.y, band.rx);
      grad.addColorStop(0, `rgba(238, 246, 252, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(222, 236, 246, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(222, 236, 246, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(driftX, band.y, band.rx, band.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle soft horizon mist veil pulsing gently at valley base
    const veilAlpha = 0.09 + 0.08 * (0.5 + 0.5 * Math.sin(elapsed * 0.32));
    const veilGrad = ctx.createLinearGradient(0, 114, 0, 162);
    veilGrad.addColorStop(0, 'rgba(232, 243, 250, 0)');
    veilGrad.addColorStop(0.55, `rgba(232, 243, 250, ${veilAlpha.toFixed(3)})`);
    veilGrad.addColorStop(1, 'rgba(232, 243, 250, 0)');
    ctx.fillStyle = veilGrad;
    ctx.fillRect(0, 114, width, 48);

    ctx.restore();
  }

  function renderFloatingMistMotes(elapsed = 0) {
    ctx.save();
    for (const mote of MIST_MOTES) {
      let mx = (mote.x + elapsed * mote.driftX) % width;
      if (mx < 0) mx += width;
      const shimmer = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + mote.phase);
      const bobY = mote.y + Math.sin(elapsed * (0.45 + mote.riseY * 0.04) + mote.phase) * 9;
      ctx.globalAlpha = mote.alpha * shimmer;
      ctx.fillStyle = mote.warm ? '#ffe5b0' : '#e6f5ff';
      ctx.beginPath();
      ctx.arc(mx, bobY, mote.radius * (0.85 + 0.2 * shimmer), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRisingDishSteam(cx, cy, elapsed = 0, scale = 1) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const cycle = ((elapsed * 0.85 + i * 0.33) % 1);
      const baseX = cx + (i - 1) * 9 * scale;
      const startY = cy - 6 * scale - cycle * 12 * scale;
      const sway = Math.sin(elapsed * 4.2 + i * 1.7) * 4 * scale;
      const alpha = 0.44 * Math.sin(cycle * Math.PI);
      if (alpha <= 0.02) continue;

      ctx.strokeStyle = `rgba(246, 251, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, 2.0 * scale);
      ctx.beginPath();
      ctx.moveTo(baseX, startY);
      ctx.quadraticCurveTo(
        baseX + sway,
        startY - 7 * scale,
        baseX - sway * 0.6,
        startY - 14 * scale
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderLodgeArchitecture(elapsed) {
    // Sleek charcoal-gold architectural header & window sill trim
    ctx.fillStyle = '#141108';
    ctx.fillRect(0, 0, width, 14);
    ctx.fillRect(0, 158, width, 20);

    // Matte dark-bronze structural pillars with warm metallic highlight
    const pillars = [
      [0, 30],
      [298, 26],
      [956, 26],
      [1250, 30],
    ];
    for (const [px, pw] of pillars) {
      ctx.fillStyle = '#1b170b';
      ctx.fillRect(px, 0, pw, 174);
      ctx.fillStyle = '#473d1c';
      ctx.fillRect(px + 3, 0, 3, 174);
    }

    // Panoramic window frames, anodized mullions & warm sunlight glass glint
    for (const win of PANORAMIC_WINDOWS) {
      ctx.save();
      const glassGrad = ctx.createLinearGradient(win.x, win.y, win.x + win.width * 0.6, win.y + win.height);
      glassGrad.addColorStop(0, 'rgba(254, 249, 195, 0.14)');
      glassGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
      glassGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(win.x, win.y, win.width, win.height);

      ctx.fillStyle = '#241f0f';
      for (const mx of win.mullions) {
        ctx.fillRect(mx - 3, win.y, 6, win.height);
        ctx.fillStyle = '#5c4e24';
        ctx.fillRect(mx - 1, win.y, 2, win.height);
        ctx.fillStyle = '#241f0f';
      }

      ctx.strokeStyle = '#4a3f1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.rect(win.x, win.y, win.width, win.height);
      ctx.stroke();
      ctx.restore();
    }

    // Architectural sill + luminous golden-yellow cove light strip
    ctx.fillStyle = '#26200f';
    ctx.fillRect(0, 158, width, 13);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 171, width, 2.5);

    // Side architectural stone planters with swaying botanical greenery
    const sideGreenery = [
      { x: 46, y: 215, phase: 0.4 },
      { x: 46, y: 560, phase: 1.8 },
      { x: 1234, y: 215, phase: 1.1 },
      { x: 1234, y: 560, phase: 2.6 },
    ];
    for (const planter of sideGreenery) {
      drawRoundedRect(ctx, planter.x - 22, planter.y + 8, 44, 24, 7);
      ctx.fillStyle = '#241f0f';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const sway = Math.sin(elapsed * 1.7 + planter.phase) * 2.2;
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(planter.x - 9 + sway, planter.y + 2, 13, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(planter.x + 9 + sway, planter.y + 3, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(planter.x + sway, planter.y - 4, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderTimberAndStoneFloor(fb, theme = null) {
    // Sleek dark-bronze studio frame & bright golden-yellow perimeter accent
    drawRoundedRect(ctx, fb.x - 16, fb.y - 16, fb.width + 32, fb.height + 32, 20);
    ctx.fillStyle = '#171308';
    ctx.fill();
    ctx.strokeStyle = theme?.accent || 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Illuminated golden corner brackets
    const corners = [
      [fb.x - 12, fb.y - 12],
      [fb.x + fb.width + 2, fb.y - 12],
      [fb.x - 12, fb.y + fb.height + 2],
      [fb.x + fb.width + 2, fb.y + fb.height + 2],
    ];
    ctx.fillStyle = theme?.accent || '#fde047';
    for (const [cx, cy] of corners) {
      drawRoundedRect(ctx, cx, cy, 10, 10, 3);
      ctx.fill();
    }

    // Clip all porcelain yellow-butter & sunlit cream tiles inside floor bounds
    ctx.save();
    drawRoundedRect(ctx, fb.x, fb.y, fb.width, fb.height, 12);
    ctx.clip();

    // Warm sunlit honey-butter outer ceramic tiles
    ctx.fillStyle = theme?.tileB || '#dec97c';
    ctx.fillRect(fb.x, fb.y, fb.width, fb.height);

    const tileOuterW = 92;
    const tileOuterH = 52;
    const outerA = theme?.tileA || '#e9d68e';
    const outerB = theme?.tileB || '#dfcb80';
    const outerC = theme?.tileC || '#f1df9a';
    for (let row = 0; row * tileOuterH < fb.height; row += 1) {
      const py = fb.y + row * tileOuterH;
      const rowOffset = (row % 2) * (tileOuterW * 0.5);
      for (let col = -1; col * tileOuterW < fb.width + tileOuterW; col += 1) {
        const px = fb.x + col * tileOuterW + rowOffset;
        const tone = Math.abs(row + col) % 3;
        ctx.fillStyle = tone === 0 ? outerA : tone === 1 ? outerB : outerC;
        ctx.fillRect(px + 1, py + 1, tileOuterW - 2, tileOuterH - 2);

        // Crisp subtle porcelain specular hairline
        ctx.strokeStyle = 'rgba(255, 253, 232, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 4);
        ctx.lineTo(px + tileOuterW - 10, py + 4);
        ctx.stroke();
      }
    }

    // Center sunlit lemon-cream terrazzo kitchen island zone
    const stoneInsetX = 88;
    const stoneInsetY = 58;
    const stoneX = fb.x + stoneInsetX;
    const stoneY = fb.y + stoneInsetY;
    const stoneW = fb.width - stoneInsetX * 2;
    const stoneH = fb.height - stoneInsetY * 2;

    drawRoundedRect(ctx, stoneX - 4, stoneY - 4, stoneW + 8, stoneH + 8, 14);
    ctx.fillStyle = '#ca8a04';
    ctx.fill();

    drawRoundedRect(ctx, stoneX, stoneY, stoneW, stoneH, 10);
    ctx.fillStyle = theme?.islandB || '#fef3c7';
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, stoneX, stoneY, stoneW, stoneH, 10);
    ctx.clip();

    const tileW = 68;
    const tileH = 56;
    const quartzPalette = [
      theme?.islandA || '#fef9c3',
      theme?.islandB || '#fef3c7',
      '#fde68a',
      '#fefce8',
    ];
    for (let r = 0; r * tileH < stoneH; r += 1) {
      const ty = stoneY + r * tileH;
      const stagger = (r % 2) * (tileW * 0.5);
      for (let c = -1; c * tileW < stoneW + tileW; c += 1) {
        const tx = stoneX + c * tileW + stagger;
        const idx = Math.abs(r * 5 + c * 3) % quartzPalette.length;
        drawRoundedRect(ctx, tx + 2, ty + 2, tileW - 4, tileH - 4, 6);
        ctx.fillStyle = quartzPalette[idx];
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx + 8, ty + 4);
        ctx.lineTo(tx + tileW - 10, ty + 4);
        ctx.stroke();
      }
    }

    // Warm sunlit golden overhead studio glow above the Prep & Plating islands
    const hearthGlow = ctx.createRadialGradient(
      fb.x + fb.width * 0.5,
      fb.y + fb.height * 0.48,
      20,
      fb.x + fb.width * 0.5,
      fb.y + fb.height * 0.48,
      260
    );
    hearthGlow.addColorStop(0, 'rgba(250, 204, 21, 0.2)');
    hearthGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = hearthGlow;
    ctx.fillRect(stoneX, stoneY, stoneW, stoneH);

    ctx.restore();
    ctx.restore();
  }

  function renderKitchenArena(floorBounds, stations = [], highlightedStationId = null, elapsed = 0, state = null, skipStaticLayers = false) {
    const fb = floorBounds || ARENA_CONFIG.floorBounds;

    if (!skipStaticLayers) {
      renderLodgeArchitecture(elapsed);
      renderTimberAndStoneFloor(fb);
    }

    const heldRecipeId = state?.player?.heldDish?.recipeId || null;
    const customers = state?.activeCustomers || [];

    // Render kitchen stations
    for (const station of stations) {
      let canServeHere = false;
      if (heldRecipeId && station.type === STATION_TYPES.SERVING_COUNTER) {
        const bayGuest = customers.find(
          (c) => c.slotIndex === station.slotIndex && c.state !== 'LEAVING'
        );
        canServeHere = Boolean(bayGuest && bayGuest.recipeId === heldRecipeId);
      }
      renderStation(station, station.id === highlightedStationId, canServeHere, elapsed);
    }
  }

  function drawBananaLeaf(cx, cy, leafW = 48, leafH = 26) {
    const hw = leafW * 0.5;
    const hh = leafH * 0.5;

    ctx.save();
    // Main banana leaf blade
    ctx.fillStyle = '#2d843f';
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy);
    ctx.quadraticCurveTo(cx - hw * 0.35, cy - hh * 1.15, cx + hw * 0.85, cy - hh * 0.45);
    ctx.quadraticCurveTo(cx + hw * 1.05, cy, cx + hw * 0.85, cy + hh * 0.45);
    ctx.quadraticCurveTo(cx - hw * 0.35, cy + hh * 1.15, cx - hw, cy);
    ctx.closePath();
    ctx.fill();

    // Sunlit upper leaf half
    ctx.fillStyle = '#4cb35b';
    ctx.beginPath();
    ctx.moveTo(cx - hw + 2, cy);
    ctx.quadraticCurveTo(cx - hw * 0.3, cy - hh * 1.02, cx + hw * 0.82, cy - hh * 0.36);
    ctx.lineTo(cx + hw * 0.9, cy);
    ctx.closePath();
    ctx.fill();

    // Central leaf midrib & delicate veins
    ctx.strokeStyle = '#9fe37d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - hw + 2, cy);
    ctx.lineTo(cx + hw * 0.9, cy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 240, 142, 0.55)';
    ctx.lineWidth = 1;
    for (let v = -2; v <= 2; v += 1) {
      const vx = cx + v * (hw * 0.3);
      ctx.beginPath();
      ctx.moveTo(vx, cy);
      ctx.lineTo(vx + 5, cy - hh * 0.58);
      ctx.moveTo(vx, cy);
      ctx.lineTo(vx + 5, cy + hh * 0.58);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBananaLeafDish(recipeId, cx, cy, scale = 1) {
    const recipe = getRecipeById(recipeId);
    const style = recipe?.dishStyle || 'dosa';

    ctx.save();
    drawBananaLeaf(cx, cy, 42 * scale, 24 * scale);

    if (style === 'kaapi') {
      // Brass Davara & Tumbler with frothy Madras Filter Kaapi
      ctx.fillStyle = '#d49535';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 3 * scale, 10 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      drawRoundedRect(ctx, cx - 6 * scale, cy - 9 * scale, 12 * scale, 12 * scale, 3 * scale);
      ctx.fillStyle = '#eab24b';
      ctx.fill();

      ctx.fillStyle = '#5c3119';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8 * scale, 5 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8f0dc';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8.5 * scale, 3.3 * scale, 1.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'idli' || style === 'thali') {
      // Fluffy Idlis + copper sambar katori + chutney dollop
      ctx.fillStyle = '#faf6ea';
      ctx.beginPath();
      ctx.arc(cx - 7 * scale, cy + 1 * scale, 5.2 * scale, 0, Math.PI * 2);
      ctx.arc(cx - 2 * scale, cy - 4 * scale, 5.2 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c95622';
      ctx.beginPath();
      ctx.arc(cx + 8 * scale, cy - 1 * scale, 4.8 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ebf3e0';
      ctx.beginPath();
      ctx.arc(cx + 5 * scale, cy + 5 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'upma' || style === 'kesari') {
      // Saffron Kesari / Rava Upma mound with ghee sheen
      ctx.fillStyle = recipe ? recipe.color : '#e8a232';
      ctx.beginPath();
      ctx.arc(cx - 2 * scale, cy, 8 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff3b8';
      ctx.beginPath();
      ctx.arc(cx - 4 * scale, cy - 2 * scale, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e6f0dc';
      ctx.beginPath();
      ctx.arc(cx + 9 * scale, cy + 2 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Golden folded Masala Dosa + chutney & sambar katoris
      ctx.fillStyle = recipe ? recipe.color : '#da9632';
      ctx.beginPath();
      ctx.moveTo(cx - 14 * scale, cy + 4 * scale);
      ctx.lineTo(cx + 2 * scale, cy - 8 * scale);
      ctx.lineTo(cx + 6 * scale, cy + 6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9e5d19';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#c95622';
      ctx.beginPath();
      ctx.arc(cx + 10 * scale, cy - 3 * scale, 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#eef5e4';
      ctx.beginPath();
      ctx.arc(cx + 10 * scale, cy + 4 * scale, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function renderStation(station, isHighlighted, canServeHere = false, elapsed = 0) {
    const wobbleX = station.invalidFlashTimer > 0
      ? Math.sin(station.invalidFlashTimer * 44) * 3.5
      : 0;
    const sx = station.x + wobbleX;
    const sy = station.y;
    const cx = sx + station.width * 0.5;
    const cy = sy + station.height * 0.5;
    let labelText = station.label;

    ctx.save();
    if (station.type === STATION_TYPES.INGREDIENT_BIN && station.activeInLevel === false) {
      ctx.globalAlpha = 0.72;
    }

    if (station.type === STATION_TYPES.SERVING_COUNTER) {
      // Sunlit Charcoal-Gold Service Pass with fresh emerald Banana Leaf tray
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 10);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 3, sy + 3, station.width - 6, station.height - 10, 7);
      ctx.fillStyle = '#292313';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Fresh green banana leaf mat on the modern service bay
      drawBananaLeaf(cx - 6, cy - 3, 66, 28);

      // Sleek golden service chime
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sx + station.width - 20, sy + 18, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(sx + station.width - 21.5, sy + 16, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (station.servedDish) {
        drawBananaLeafDish(station.servedDish.recipeId, cx - 6, cy - 3, 0.95);
        drawRisingDishSteam(cx - 6, cy - 8, elapsed, 0.95);
      }
    } else if (station.type === STATION_TYPES.INGREDIENT_BIN) {
      const ing = getIngredientById(station.ingredientId);
      const isCopper = (station.vesselType || ing?.vesselType) === 'copper';
      labelText = ing ? ing.shortLabel : station.label;

      // Sleek Modern Golden-Trim Culinary Ingredient Pod
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 12);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 3, sy + 3, station.width - 6, station.height - 12, 9);
      ctx.fillStyle = isCopper ? '#2b2412' : '#242010';
      ctx.fill();
      ctx.strokeStyle = isCopper ? 'rgba(250, 204, 21, 0.72)' : 'rgba(253, 224, 71, 0.52)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Illuminated recessed culinary dish ring
      ctx.fillStyle = '#120f06';
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isCopper ? '#facc15' : '#fde047';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Vibrant fresh ingredient sample inside pod
      ctx.fillStyle = ing ? ing.color : '#fef9c3';
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 13, 0, Math.PI * 2);
      ctx.fill();

      if (ing?.accent) {
        ctx.fillStyle = ing.accent;
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 8, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy - 3, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (station.type === STATION_TYPES.PREP_COUNTER) {
      // Sleek Sunlit Ivory-Quartz Prep Workstation with golden glow rail
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 12);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 4, sy + 4, station.width - 8, station.height - 14, 9);
      ctx.fillStyle = '#fef9c3';
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Clean architectural prep pad on cream-gold quartz deck
      drawRoundedRect(ctx, cx - 54, sy + 9, 108, 38, 7);
      ctx.fillStyle = '#fefce8';
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      if (station.platedDish) {
        drawBananaLeafDish(station.platedDish.recipeId, cx, sy + 28, 1.02);
        drawRisingDishSteam(cx, sy + 22, elapsed, 1.0);
        const dishRecipe = getRecipeById(station.platedDish.recipeId);
        if (dishRecipe) {
          labelText = dishRecipe.name;
        }
      } else if (Array.isArray(station.ingredients) && station.ingredients.length > 0) {
        const count = station.ingredients.length;
        const step = 32;
        const startIx = cx - ((count - 1) * step) * 0.5;
        station.ingredients.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          const ix = startIx + idx * step;
          const iy = sy + 26;
          ctx.fillStyle = '#171409';
          ctx.beginPath();
          ctx.arc(ix, iy, 11, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = ing ? ing.color : '#ffffff';
          ctx.beginPath();
          ctx.arc(ix, iy, 8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#171409';
          ctx.font = 'bold 8.5px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ing ? ing.shortLabel : ingId, ix, iy + 18);
        });
      }
    } else if (station.type === STATION_TYPES.PLATING_COUNTER) {
      // Sunlit Gold & Emerald Plating Counter with stacked Banana Leaves
      drawRoundedRect(ctx, sx, sy, station.width, station.height, 12);
      ctx.fillStyle = '#171409';
      ctx.fill();

      drawRoundedRect(ctx, sx + 4, sy + 4, station.width - 8, station.height - 14, 9);
      ctx.fillStyle = '#362e14';
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      drawBananaLeaf(cx - 5, cy - 6, 54, 22);
      drawBananaLeaf(cx + 4, cy - 3, 54, 22);

      if (station.platedDish) {
        drawBananaLeafDish(station.platedDish.recipeId, cx, cy - 4, 0.95);
        drawRisingDishSteam(cx, cy - 9, elapsed, 0.92);
      } else if (Array.isArray(station.ingredients) && station.ingredients.length > 0) {
        const count = station.ingredients.length;
        const step = 28;
        const startIx = cx - ((count - 1) * step) * 0.5;
        station.ingredients.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          const ix = startIx + idx * step;
          const iy = cy - 5;
          ctx.fillStyle = '#171409';
          ctx.beginPath();
          ctx.arc(ix, iy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ing ? ing.color : '#ffffff';
          ctx.beginPath();
          ctx.arc(ix, iy, 7.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    // Frost-chill lock overlay, invalid flash outline, or ready serve border
    if (station.chilledTimer > 0) {
      drawRoundedRect(ctx, sx - 3, sy - 3, station.width + 6, station.height + 6, 12);
      ctx.fillStyle = 'rgba(114, 214, 252, 0.32)';
      ctx.fill();
      ctx.strokeStyle = '#7ee4ff';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      drawRoundedRect(ctx, cx - 38, sy - 22, 76, 16, 5);
      ctx.fillStyle = 'rgba(15, 42, 62, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#7ee4ff';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#dff7ff';
      ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`FROST ${station.chilledTimer.toFixed(1)}s`, cx, sy - 10.5);
    } else if (station.invalidFlashTimer > 0) {
      drawRoundedRect(ctx, sx - 4, sy - 4, station.width + 8, station.height + 8, 12);
      ctx.fillStyle = 'rgba(235, 110, 82, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#f07154';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (station.platedDish) {
      drawRoundedRect(ctx, sx - 2, sy - 2, station.width + 4, station.height + 4, 11);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (canServeHere) {
      drawRoundedRect(ctx, sx - 2, sy - 2, station.width + 4, station.height + 4, 11);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    if (isHighlighted && !(station.chilledTimer > 0)) {
      const zone = getStationInteractionZone(station);
      if (zone) {
        drawRoundedRect(ctx, zone.x, zone.y, zone.width, zone.height, 14);
        ctx.fillStyle = canServeHere
          ? 'rgba(74, 222, 128, 0.16)'
          : 'rgba(250, 204, 21, 0.14)';
        ctx.fill();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = canServeHere
          ? 'rgba(74, 222, 128, 0.85)'
          : 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      drawRoundedRect(ctx, sx - 3, sy - 3, station.width + 6, station.height + 6, 11);
      ctx.strokeStyle = canServeHere ? '#4ade80' : '#facc15';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      const promptText = canServeHere
        ? 'Serve! [E]'
        : station.platedDish
          ? 'Take Dish [E]'
          : station.matchedRecipeId
            ? 'Plate! [E]'
            : 'Space / E';
      const pillW = Math.max(68, promptText.length * 6.5 + 14);
      const isGreenPrompt = canServeHere || station.matchedRecipeId || station.platedDish;

      drawRoundedRect(ctx, cx - pillW * 0.5, sy - 21, pillW, 16, 6);
      ctx.fillStyle = 'rgba(23, 20, 9, 0.94)';
      ctx.fill();
      ctx.strokeStyle = isGreenPrompt ? '#4ade80' : '#facc15';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = isGreenPrompt ? '#86efac' : '#fef08a';
      ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(promptText, cx, sy - 10);
    }

    // Crisp high-contrast modern pill label on every station
    ctx.globalAlpha = 1;
    const labelW = Math.min(station.width - 8, Math.max(54, labelText.length * 6.4 + 14));
    drawRoundedRect(ctx, cx - labelW * 0.5, sy + station.height - 15, labelW, 14, 5);
    ctx.fillStyle = 'rgba(23, 20, 9, 0.92)';
    ctx.fill();

    ctx.fillStyle = '#fefce8';
    ctx.font = 'bold 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, cx, sy + station.height - 4.5);
    ctx.restore();
  }

  function drawWindArrow(ctx, x, y, dx, dy, size = 8) {
    const px = -dy;
    const py = dx;
    ctx.beginPath();
    ctx.moveTo(x - dx * size + px * size * 0.75, y - dy * size + py * size * 0.75);
    ctx.lineTo(x + dx * size, y + dy * size);
    ctx.lineTo(x - dx * size - px * size * 0.75, y - dy * size - py * size * 0.75);
    ctx.stroke();
  }

  function renderHazardsAndTelegraphs(hazards = [], elapsed = 0) {
    for (const hazard of hazards) {
      if (!hazard || hazard.phase === HAZARD_PHASES.IDLE) {
        continue;
      }

      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 12);
      const isCorridor =
        hazard.shape === 'CORRIDOR' || hazard.type === HAZARD_TYPES.GUST_DRAFT;
      const isTile = !isCorridor && hazard.shape === 'TILE';
      const isRectShape = isCorridor || isTile || typeof hazard.radius !== 'number';
      const remainingText = `${Math.max(0, hazard.remaining ?? hazard.phaseTimer ?? 0).toFixed(1)}s`;
      const cx = isRectShape ? hazard.cx ?? hazard.x + hazard.width * 0.5 : hazard.x;
      const cy = isRectShape ? hazard.cy ?? hazard.y + hazard.height * 0.5 : hazard.y;

      const isFrost = hazard.type === HAZARD_TYPES.SLIPPERY_FROST;
      const isSteam = hazard.type === HAZARD_TYPES.STEAM_VENT;
      const isGust = hazard.type === HAZARD_TYPES.GUST_DRAFT;

      if (hazard.phase === HAZARD_PHASES.TELEGRAPH) {
        const warnFill = isFrost
          ? `rgba(116, 214, 250, ${0.14 + 0.12 * pulse})`
          : isGust
            ? `rgba(143, 210, 245, ${0.14 + 0.12 * pulse})`
            : `rgba(245, 194, 75, ${0.18 + 0.14 * pulse})`;
        const warnStroke = isFrost ? '#8ae6ff' : isGust ? '#9ce0ff' : '#ffd24c';

        if (isCorridor) {
          if (hazard.isMoving) {
            ctx.strokeStyle = 'rgba(156, 224, 255, 0.45)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(hazard.startCx, hazard.startCy);
            ctx.lineTo(hazard.endCx, hazard.endCy);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = 'rgba(156, 224, 255, 0.55)';
            ctx.beginPath();
            ctx.arc(hazard.endCx, hazard.endCy, 7, 0, Math.PI * 2);
            ctx.fill();
          }

          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 14);
          ctx.fillStyle = warnFill;
          ctx.fill();
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = warnStroke;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.setLineDash([]);

          // Preview wind direction chevrons scaled inside corridor bounds
          const chevronSpreadX = hazard.pushY ? Math.min(16, hazard.width * 0.22) : Math.min(46, hazard.width * 0.24);
          const chevronSpreadY = hazard.pushX ? Math.min(14, hazard.height * 0.2) : Math.min(36, hazard.height * 0.22);
          ctx.strokeStyle = warnStroke;
          ctx.lineWidth = 2.2;
          for (let i = -1; i <= 1; i += 1) {
            drawWindArrow(
              ctx,
              cx + (hazard.pushX || 0) * i * chevronSpreadX + (hazard.pushY ? i * chevronSpreadX : 0),
              cy + (hazard.pushY || 0) * i * chevronSpreadY + (hazard.pushX ? i * chevronSpreadY : 0),
              hazard.pushX || 1,
              hazard.pushY || 0,
              7
            );
          }
        } else if (isTile) {
          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 12);
          ctx.fillStyle = warnFill;
          ctx.fill();
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = '#ffbf47';
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.setLineDash([]);

          // Rising hot-stone charge core inside the floor tile
          const chargeScale = 0.25 + 0.72 * (hazard.progress || 0);
          const cw = hazard.width * chargeScale;
          const ch = hazard.height * chargeScale;
          drawRoundedRect(ctx, cx - cw * 0.5, cy - ch * 0.5, cw, ch, 8);
          ctx.fillStyle = 'rgba(255, 150, 56, 0.26)';
          ctx.fill();
        } else {
          // Dashed warning perimeter + rising inner telegraph + shrinking countdown arc
          ctx.fillStyle = warnFill;
          ctx.strokeStyle = warnStroke;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(cx, cy, hazard.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);

          const fillRadius = Math.max(6, hazard.radius * (0.22 + 0.78 * (hazard.progress || 0)));
          ctx.fillStyle = isFrost
            ? 'rgba(130, 224, 255, 0.22)'
            : 'rgba(255, 206, 84, 0.22)';
          ctx.beginPath();
          ctx.arc(cx, cy, fillRadius, 0, Math.PI * 2);
          ctx.fill();

          const countdownRatio = Math.max(0.05, 1 - (hazard.progress || 0));
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            hazard.radius + 4,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + Math.PI * 2 * countdownRatio
          );
          ctx.stroke();
        }

        // Countdown label badge
        const warnTitle = isGust
          ? `${hazard.isMoving ? 'SWEEP' : 'GUST'} ${remainingText}`
          : isTile
            ? `STONE ${remainingText}`
            : isFrost
              ? `CHILL ${remainingText}`
              : isSteam
                ? `STEAM ${remainingText}`
                : `FLARE ${remainingText}`;
        drawRoundedRect(ctx, cx - 42, cy - 11, 84, 20, 6);
        ctx.fillStyle = 'rgba(20, 30, 42, 0.9)';
        ctx.fill();
        ctx.strokeStyle = warnStroke;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = '#fff5d6';
        ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(warnTitle, cx, cy + 2.5);
      } else if (hazard.phase === HAZARD_PHASES.ACTIVE) {
        if (isCorridor) {
          if (hazard.isMoving) {
            ctx.strokeStyle = 'rgba(182, 238, 255, 0.34)';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.moveTo(hazard.startCx, hazard.startCy);
            ctx.lineTo(hazard.endCx, hazard.endCy);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 14);
          ctx.fillStyle = 'rgba(155, 218, 250, 0.32)';
          ctx.fill();
          ctx.strokeStyle = '#d4f3ff';
          ctx.lineWidth = 2.8;
          ctx.stroke();

          // Animated directional mist gust streaks & chevrons fitted to corridor span
          const flowSpeed = 140;
          const axisHalf = Math.max(24, (Math.abs(hazard.pushX || 0) > 0.5 ? hazard.width : hazard.height) * 0.36);
          const streakHalf = Math.min(16, axisHalf * 0.4);
          const crossHalf = Math.max(8, (Math.abs(hazard.pushX || 0) > 0.5 ? hazard.height : hazard.width) * 0.24);
          const loopSpan = Math.max(40, axisHalf * 1.8);
          for (let i = -2; i <= 2; i += 1) {
            const laneShift = (((elapsed * flowSpeed) + (i + 2) * (loopSpan * 0.2)) % loopSpan) - loopSpan * 0.5;
            const px = cx + (hazard.pushX || 0) * laneShift + (hazard.pushY ? i * (crossHalf * 0.5) : 0);
            const py = cy + (hazard.pushY || 0) * laneShift + (hazard.pushX ? i * (crossHalf * 0.5) : 0);

            ctx.strokeStyle = 'rgba(235, 249, 255, 0.88)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(px - (hazard.pushX || 0) * streakHalf, py - (hazard.pushY || 0) * streakHalf);
            ctx.lineTo(px + (hazard.pushX || 0) * streakHalf, py + (hazard.pushY || 0) * streakHalf);
            ctx.stroke();

            drawWindArrow(
              ctx,
              px + (hazard.pushX || 0) * (streakHalf * 0.8),
              py + (hazard.pushY || 0) * (streakHalf * 0.8),
              hazard.pushX || 1,
              hazard.pushY || 0,
              6
            );
          }

          const gustLabel = hazard.isMoving ? `MIST WAVE ${remainingText}` : `MIST GUST ${remainingText}`;
          drawRoundedRect(ctx, cx - 44, hazard.y - 12, 88, 17, 5);
          ctx.fillStyle = 'rgba(20, 44, 62, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#9ee2ff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#e5f8ff';
          ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(gustLabel, cx, hazard.y - 1);
        } else if (isTile) {
          // Heated dark granite tile with glowing ember cracks
          drawRoundedRect(ctx, hazard.x, hazard.y, hazard.width, hazard.height, 12);
          ctx.fillStyle = 'rgba(218, 86, 38, 0.44)';
          ctx.fill();
          ctx.strokeStyle = '#ff8a42';
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.strokeStyle = '#ffd16b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(hazard.x + 14, hazard.y + 18);
          ctx.lineTo(cx, cy - 4);
          ctx.lineTo(hazard.x + hazard.width - 14, hazard.y + 24);
          ctx.moveTo(cx - 18, hazard.y + hazard.height - 14);
          ctx.lineTo(cx, cy + 4);
          ctx.lineTo(hazard.x + hazard.width - 20, hazard.y + hazard.height - 16);
          ctx.stroke();

          drawRoundedRect(ctx, cx - 44, hazard.y - 12, 88, 17, 5);
          ctx.fillStyle = 'rgba(42, 20, 14, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#ff8a42';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#ffebd4';
          ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`HOT STONE ${remainingText}`, cx, hazard.y - 1);
        } else {
          let fill = 'rgba(229, 98, 52, 0.42)';
          let stroke = '#ff7b47';

          if (isFrost) {
            fill = 'rgba(104, 206, 245, 0.36)';
            stroke = '#aee9ff';
          } else if (isSteam) {
            fill = 'rgba(232, 242, 250, 0.46)';
            stroke = '#ffffff';
          }

          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, hazard.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Orbiting steam/frost/heat visual motifs
          for (let k = 0; k < 3; k += 1) {
            const ang = elapsed * (isSteam ? 3.2 : 2.4) + (k * Math.PI * 2) / 3;
            const ox = cx + Math.cos(ang) * (hazard.radius * 0.48);
            const oy = cy + Math.sin(ang) * (hazard.radius * 0.48);
            ctx.fillStyle = isFrost
              ? 'rgba(218, 248, 255, 0.72)'
              : isSteam
                ? 'rgba(255, 255, 255, 0.78)'
                : 'rgba(255, 198, 108, 0.72)';
            ctx.beginPath();
            ctx.arc(ox, oy, 9 + 2 * Math.sin(elapsed * 8 + k), 0, Math.PI * 2);
            ctx.fill();
          }

          const activeLabel = isFrost
            ? `FROST ${remainingText}`
            : isSteam
              ? `SLOW ${remainingText}`
              : `HEAT ${remainingText}`;
          drawRoundedRect(ctx, cx - 36, cy - hazard.radius - 13, 72, 16, 5);
          ctx.fillStyle = 'rgba(22, 30, 40, 0.9)';
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#fff9ee';
          ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(activeLabel, cx, cy - hazard.radius - 2);
        }
      } else if (hazard.phase === HAZARD_PHASES.COOLDOWN) {
        const fade = Math.max(0.12, 1 - (hazard.progress || 0));
        ctx.globalAlpha = 0.52 * fade;
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = isFrost || isGust ? '#9bd8f5' : '#f2b885';
        ctx.lineWidth = 1.8;

        if (isRectShape) {
          drawRoundedRect(ctx, hazard.x + 4, hazard.y + 4, Math.max(12, hazard.width - 8), Math.max(12, hazard.height - 8), 12);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(12, hazard.radius * (0.94 - 0.14 * (hazard.progress || 0))), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        ctx.fillStyle = '#dcecf7';
        ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`COOLING ${remainingText}`, cx, cy + 3);
      }

      ctx.restore();
    }
  }

  function renderMoveTargetIndicator(player, elapsed) {
    if (!player?.moveTarget) return;
    const waypoints = [player.moveTarget];
    if (Array.isArray(player.pathQueue) && player.pathQueue.length > 0) {
      for (const wp of player.pathQueue) {
        if (wp) waypoints.push(wp);
      }
    }
    const finalPt = waypoints[waypoints.length - 1];
    const pulse = 1 + 0.14 * Math.sin(elapsed * 8);

    ctx.save();
    // Draw obstacle-free A* navigation trail in sunlit golden-yellow
    const startX = player.x + player.width * 0.5;
    const startY = player.y + player.height * 0.5;
    ctx.strokeStyle = 'rgba(202, 138, 4, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    for (const wp of waypoints) {
      ctx.lineTo(wp.x, wp.y);
    }
    ctx.stroke();

    // Turning breadcrumb nodes
    ctx.setLineDash([]);
    if (waypoints.length > 1) {
      ctx.fillStyle = '#22c55e';
      for (let i = 0; i < waypoints.length - 1; i += 1) {
        ctx.beginPath();
        ctx.arc(waypoints[i].x, waypoints[i].y, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Modern golden destination halo
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(finalPt.x, finalPt.y, 13 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.beginPath();
    ctx.arc(finalPt.x, finalPt.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderPlayerChef(player, elapsed, chefTitle = '') {
    if (!player) return;
    const cx = player.x + player.width * 0.5;
    const isMoving = Math.abs(player.vx) > 2 || Math.abs(player.vy) > 2;
    const stride = isMoving ? Math.sin(player.walkCycle || elapsed * 14) : 0;
    const bob = isMoving ? Math.abs(stride) * -2.6 : 0;
    const fx = player.facingX ?? 0;
    const fy = player.facingY ?? 1;

    ctx.save();
    // Slow / chill status halo beneath the chef
    if (player.slowTimer > 0) {
      ctx.strokeStyle = '#7ee4ff';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, player.y + player.height - 2, 22, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(20, 16, 4, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, player.y + player.height - 2, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated stepping shoes
    ctx.fillStyle = '#171409';
    ctx.beginPath();
    ctx.ellipse(cx - 7, player.y + player.height - 3 + stride * 3, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, player.y + player.height - 3 - stride * 3, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp modern chef jacket
    drawRoundedRect(ctx, player.x + 6, player.y + 12 + bob, player.width - 12, player.height - 15, 10);
    ctx.fillStyle =
      player.stunTimer > 0
        ? '#f87171'
        : player.slowTimer > 0
          ? '#bae6fd'
          : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#171409';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Golden-yellow modern chef apron
    drawRoundedRect(ctx, player.x + 11, player.y + 22 + bob, player.width - 22, 15, 4);
    ctx.fillStyle = '#eab308';
    ctx.fill();

    // Chef head & directional gaze
    const headY = player.y + 13 + bob;
    ctx.fillStyle = '#f3c6a0';
    ctx.beginPath();
    ctx.arc(cx, headY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f3618';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (fy > -0.45) {
      const lookX = fx * 3;
      const lookY = Math.max(-1.5, fy * 2);
      ctx.fillStyle = '#171409';
      ctx.beginPath();
      ctx.arc(cx - 3.6 + lookX, headY + lookY, 1.5, 0, Math.PI * 2);
      ctx.arc(cx + 3.6 + lookX, headY + lookY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chef Toque Hat
    drawRoundedRect(ctx, cx - 10, player.y - 6 + bob, 20, 12, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Held ingredient tray (supports 1 to 3 ingredients!) or banana-leaf plated dish
    const holdX = cx + fx * 18;
    const holdY = player.y + 22 + bob + fy * 14;
    const held = getHeldIngredients(player);
    if (!player.heldDish && held.length > 0) {
      if (held.length === 1) {
        const ing = getIngredientById(held[0]);
        ctx.fillStyle = ing ? ing.color : '#facc15';
        ctx.beginPath();
        ctx.arc(holdX, holdY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#171409';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (ing) {
          drawRoundedRect(ctx, holdX - 24, holdY + 9, 48, 12, 4);
          ctx.fillStyle = 'rgba(23, 20, 9, 0.88)';
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ing.shortLabel, holdX, holdY + 18);
        }
      } else {
        const spacing = 14;
        const trayW = held.length * spacing + 12;
        drawRoundedRect(ctx, holdX - trayW * 0.5, holdY - 10, trayW, 20, 9);
        ctx.fillStyle = 'rgba(23, 20, 9, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const startOx = holdX - ((held.length - 1) * spacing) * 0.5;
        held.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          ctx.fillStyle = ing ? ing.color : '#facc15';
          ctx.beginPath();
          ctx.arc(startOx + idx * spacing, holdY, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });

        const comboLabel = held
          .map((id) => getIngredientById(id)?.shortLabel || id)
          .join('+');
        const pillComboW = Math.max(48, comboLabel.length * 5.2 + 12);
        drawRoundedRect(ctx, holdX - pillComboW * 0.5, holdY + 10, pillComboW, 12, 4);
        ctx.fillStyle = 'rgba(23, 20, 9, 0.9)';
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(comboLabel, holdX, holdY + 19);
      }
    } else if (player.heldDish) {
      drawBananaLeafDish(player.heldDish.recipeId, holdX, holdY, 0.78);
      drawRisingDishSteam(holdX, holdY - 6, elapsed, 0.78);
      const heldRecipe = getRecipeById(player.heldDish.recipeId);
      if (heldRecipe) {
        ctx.fillStyle = '#171409';
        const dW = Math.max(58, heldRecipe.name.length * 5.4 + 12);
        drawRoundedRect(ctx, holdX - dW * 0.5, holdY + 9, dW, 13, 4);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(heldRecipe.name, holdX, holdY + 18.5);
      }
    }

    // Overhead Chef [Name] designation nameplate
    const tagLabel = chefTitle || player.designation || 'Chef Guest';
    const isMaster = tagLabel.startsWith('Master Mountain Chef');
    const pillW = Math.max(70, Math.min(220, tagLabel.length * 6.5 + 20));
    drawRoundedRect(ctx, cx - pillW * 0.5, player.y - 27 + bob, pillW, 17, 7);
    ctx.fillStyle = isMaster ? 'rgba(42, 32, 6, 0.96)' : 'rgba(23, 20, 9, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isMaster ? '#fef08a' : '#facc15';
    ctx.lineWidth = isMaster ? 1.8 : 1.3;
    ctx.stroke();

    ctx.fillStyle = isMaster ? '#fef08a' : '#fef9c3';
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tagLabel, cx, player.y - 15 + bob);

    ctx.restore();
  }

  const GUEST_COAT_COLORS = ['#3c6e8f', '#4e784a', '#6c4c7e', '#8d4c3c'];
  const GUEST_BEANIE_COLORS = ['#d96b38', '#e3aa38', '#56aed4', '#c94c63'];

  function renderCustomers(customers = [], elapsed = 0) {
    for (const customer of customers) {
      const slot = customer.slotIndex ?? 0;
      const ratio = customer.maxPatience > 0
        ? Math.max(0, Math.min(1, customer.patience / customer.maxPatience))
        : 1;
      const isUrgent = customer.state === 'WAITING' && ratio < 0.25;
      const urgentShake = isUrgent ? Math.sin(elapsed * 26) * 2.2 : 0;
      const bob = Math.sin(elapsed * 2.5 + (customer.bobOffset || 0)) * 2;
      const cx = customer.x + customer.width * 0.5 + urgentShake;
      const cy = customer.y + customer.height * 0.5 + bob;

      ctx.save();
      if (customer.state === 'LEAVING') {
        ctx.globalAlpha = Math.max(0.15, Math.min(1, customer.leaveTimer || 0.5));
      }

      // Guest coat
      drawRoundedRect(ctx, customer.x + 4 + urgentShake, customer.y + 18 + bob, customer.width - 8, 28, 8);
      ctx.fillStyle = GUEST_COAT_COLORS[slot % GUEST_COAT_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = '#dce8f2';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Head
      ctx.fillStyle = '#f2c8a8';
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 11, 0, Math.PI * 2);
      ctx.fill();

      // Ski beanie
      ctx.fillStyle = GUEST_BEANIE_COLORS[slot % GUEST_BEANIE_COLORS.length];
      ctx.beginPath();
      ctx.arc(cx, cy - 16, 11, Math.PI, 0);
      ctx.fill();

      // Visual Order Bubble (target dish icon + name + required ingredient icons + patience bar)
      const recipe = getRecipeById(customer.recipeId);
      if (customer.state === 'LEAVING') {
        drawRoundedRect(ctx, cx - 36, customer.y - 46 + bob, 72, 22, 7);
        ctx.fillStyle = 'rgba(74, 24, 24, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#ef6969';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffd6d6';
        ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Left!', cx, customer.y - 31 + bob);
      } else if (recipe) {
        const bubbleW = 144;
        const bubbleH = 66;
        const bubbleX = cx - bubbleW * 0.5;
        const bubbleY = Math.max(12, customer.y - 96 + bob);
        const borderCol = ratio < 0.25 ? '#df4747' : ratio < 0.55 ? '#e59d24' : '#d49b4b';

        // Speech bubble card
        drawRoundedRect(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 9);
        ctx.fillStyle = 'rgba(253, 248, 238, 0.97)';
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = isUrgent ? 2.4 : 1.7;
        ctx.stroke();

        // Pointer triangle down toward guest
        ctx.fillStyle = 'rgba(253, 248, 238, 0.97)';
        ctx.beginPath();
        ctx.moveTo(cx - 6, bubbleY + bubbleH - 1);
        ctx.lineTo(cx + 6, bubbleY + bubbleH - 1);
        ctx.lineTo(cx, bubbleY + bubbleH + 7);
        ctx.closePath();
        ctx.fill();

        // Target banana-leaf dish mini icon + dish name
        drawBananaLeafDish(recipe.id, bubbleX + 20, bubbleY + 15, 0.45);
        ctx.fillStyle = '#2a1c12';
        ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(recipe.name, bubbleX + 38, bubbleY + 18);

        // Required ingredient icons row
        const ingList = recipe.ingredients || [];
        const spacing = ingList.length >= 3 ? 42 : 52;
        const startIx = cx - ((ingList.length - 1) * spacing) * 0.5;
        const ingY = bubbleY + 35;

        ingList.forEach((ingId, idx) => {
          const ing = getIngredientById(ingId);
          const ix = startIx + idx * spacing;

          if (idx > 0) {
            ctx.fillStyle = '#8b6a4e';
            ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('+', ix - spacing * 0.5, ingY + 3);
          }

          ctx.fillStyle = ing ? ing.color : '#e2d2b5';
          ctx.beginPath();
          ctx.arc(ix, ingY, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#5c3c24';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          if (ing?.accent) {
            ctx.fillStyle = ing.accent;
            ctx.beginPath();
            ctx.arc(ix - 2, ingY - 2, 2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = '#4f3522';
          ctx.font = 'bold 8px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ing ? ing.shortLabel : ingId, ix, ingY + 14);
        });

        // Customer Patience indicator bar inside bottom of order bubble
        const barX = bubbleX + 8;
        const barY = bubbleY + bubbleH - 9;
        const barW = bubbleW - 16;
        const barH = 5;
        drawRoundedRect(ctx, barX, barY, barW, barH, 2.5);
        ctx.fillStyle = '#dccbb2';
        ctx.fill();

        if (ratio > 0) {
          const fillW = Math.max(4, barW * ratio);
          drawRoundedRect(ctx, barX, barY, fillW, barH, 2.5);
          ctx.fillStyle = ratio > 0.55 ? '#3ab06d' : ratio > 0.25 ? '#e59d24' : '#df4747';
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  function renderLevelTimerBanner(state, elapsed = 0) {
    const x = 38;
    const y = 20;
    const w = 224;
    const h = 66;
    const safeSec = Math.max(0, Math.ceil(state.timer || 0));
    const mins = Math.floor(safeSec / 60);
    const secs = safeSec % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const maxTimer = Math.max(1, state.maxTimer || 90);
    const ratio = Math.max(0, Math.min(1, (state.timer || 0) / maxTimer));
    const isUrgent = state.gamePhase === 'PLAYING' && (state.timer || 0) > 0 && (state.timer || 0) < 10;
    const urgentAlpha = isUrgent ? (0.55 + 0.45 * Math.sin(elapsed * 8)) : 1;

    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 11);
    ctx.fillStyle = isUrgent ? 'rgba(66, 22, 22, 0.92)' : 'rgba(20, 31, 44, 0.9)';
    ctx.fill();
    ctx.strokeStyle = isUrgent ? `rgba(242, 92, 92, ${urgentAlpha})` : '#d49b4b';
    ctx.lineWidth = isUrgent ? 2.4 : 1.8;
    ctx.stroke();

    ctx.fillStyle = '#f5c26b';
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SHIFT ${state.currentLevel || 1} CLOCK`, x + 12, y + 18);

    ctx.fillStyle = isUrgent ? '#ffd1d1' : '#fffaf0';
    ctx.font = 'bold 24px "Cascadia Mono", Consolas, monospace';
    ctx.fillText(formatted, x + 12, y + 45);

    // Orders progress pill on the right of the timer plaque
    drawRoundedRect(ctx, x + 118, y + 14, 94, 32, 7);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 155, 75, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#a9bfd4';
    ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ORDERS', x + 165, y + 26);

    ctx.fillStyle = '#f8ead6';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${state.ordersServed || 0} / ${state.ordersTarget || 4}`, x + 165, y + 41);

    // Bottom countdown progress track
    const barX = x + 12;
    const barY = y + h - 10;
    const barW = w - 24;
    drawRoundedRect(ctx, barX, barY, barW, 5, 2.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();

    if (ratio > 0) {
      drawRoundedRect(ctx, barX, barY, Math.max(4, barW * ratio), 5, 2.5);
      ctx.fillStyle = isUrgent ? '#ef5d5d' : ratio > 0.35 ? '#48b878' : '#e59d24';
      ctx.fill();
    }

    // Active Combo multiplier pill tucked neatly below the timer plaque
    if ((state.combo || 1) >= 2) {
      drawRoundedRect(ctx, x, y + h + 6, 98, 22, 7);
      ctx.fillStyle = 'rgba(84, 52, 16, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#f5c26b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffe594';
      ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`COMBO x${state.combo}`, x + 49, y + h + 21);
    }

    ctx.restore();
  }

  function renderHeadChefBadge(headChefState) {
    if (!headChefState) return;
    const bob = Math.sin(headChefState.bobPhase || 0) * 2.4;
    renderHeadChefSprite(ctx, headChefState, { x: 60, y: 656 + bob });
  }

  function drawSparkleShape(x, y, r) {
    const inner = r * 0.34;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + inner, y - inner);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + inner, y + inner);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - inner, y + inner);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - inner, y - inner);
    ctx.closePath();
    ctx.fill();
  }

  function drawStarShape(x, y, outerR) {
    const innerR = outerR * 0.45;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(ang) * rad;
      const py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawHeartShape(x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.55);
    ctx.quadraticCurveTo(x - r * 1.15, y - r * 0.1, x - r * 0.55, y - r * 0.72);
    ctx.quadraticCurveTo(x - r * 0.05, y - r * 1.05, x, y - r * 0.35);
    ctx.quadraticCurveTo(x + r * 0.05, y - r * 1.05, x + r * 0.55, y - r * 0.72);
    ctx.quadraticCurveTo(x + r * 1.15, y - r * 0.1, x, y + r * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  function renderFXLayer(state) {
    // Render sparkle bursts, customer satisfaction hearts/stars, and ember/mist particles
    if (Array.isArray(state.fxParticles) && state.fxParticles.length > 0) {
      ctx.save();
      for (const p of state.fxParticles) {
        const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 0.6)));
        const r = p.radius || 3.5;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color || '#ffd56b';

        if (p.shape === 'sparkle') {
          drawSparkleShape(p.x, p.y, r * 1.35);
        } else if (p.shape === 'star') {
          drawStarShape(p.x, p.y, r * 1.25);
        } else if (p.shape === 'heart') {
          drawHeartShape(p.x, p.y, r);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Render gentle rising floating feedback callouts
    if (Array.isArray(state.floatingTexts) && state.floatingTexts.length > 0) {
      ctx.save();
      ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (const ft of state.floatingTexts) {
        const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife || 1.2)));
        const textW = Math.max(70, ft.text.length * 6.8 + 18);
        ctx.globalAlpha = alpha;
        drawRoundedRect(ctx, ft.x - textW * 0.5, ft.y - 14, textW, 22, 8);
        ctx.fillStyle = ft.bgColor || 'rgba(20, 30, 42, 0.9)';
        ctx.fill();
        ctx.strokeStyle = ft.borderColor || '#d49b4b';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = ft.color || '#fff8ea';
        ctx.fillText(ft.text, ft.x, ft.y + 1);
      }
      ctx.restore();
    }

    if (state.gamePhase === 'PAUSED') {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 17, 26, 0.55)';
      ctx.fillRect(0, 0, width, height);
      drawRoundedRect(ctx, width * 0.5 - 150, height * 0.5 - 48, 300, 96, 14);
      ctx.fillStyle = 'rgba(34, 24, 19, 0.96)';
      ctx.fill();
      ctx.strokeStyle = '#d49b4b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#f8ead6';
      ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SHIFT PAUSED', width * 0.5, height * 0.5 - 4);
      ctx.fillStyle = '#a9bfd4';
      ctx.font = '13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Press P or Pause to resume kitchen service', width * 0.5, height * 0.5 + 24);
      ctx.restore();
    }
  }

  function renderTutorialBeacon(stations = [], tutorialGuide = null, elapsed = 0) {
    if (!tutorialGuide?.targetStationId) return;
    const station = stations.find((s) => s.id === tutorialGuide.targetStationId);
    if (!station) return;

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 6.5);
    const pad = 4 + pulse * 5;
    const cx = station.x + station.width * 0.5;
    const isTopCounter = station.type === STATION_TYPES.SERVING_COUNTER;
    const bounce = Math.sin(elapsed * 7) * 4;

    ctx.save();

    // Pulsing outer glow ring around target tutorial station
    drawRoundedRect(
      ctx,
      station.x - pad,
      station.y - pad,
      station.width + pad * 2,
      station.height + pad * 2,
      13
    );
    ctx.fillStyle = `rgba(94, 227, 154, ${(0.08 + pulse * 0.12).toFixed(3)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(116, 242, 174, ${(0.6 + pulse * 0.4).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Floating step pill + pointing triangle (placed below top counters so customer bubbles stay clear)
    const label = tutorialGuide.badgeText || 'NEXT STEP';
    const pillW = Math.max(92, label.length * 6.6 + 18);
    const pillH = 20;

    if (isTopCounter) {
      const tipY = station.y + station.height + 6 + Math.abs(bounce);
      const pillY = tipY + 10;

      ctx.fillStyle = '#74f2ae';
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - 7, tipY + 9);
      ctx.lineTo(cx + 7, tipY + 9);
      ctx.closePath();
      ctx.fill();

      drawRoundedRect(ctx, cx - pillW * 0.5, pillY, pillW, pillH, 6);
      ctx.fillStyle = 'rgba(15, 36, 28, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#74f2ae';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#d9ffe8';
      ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, pillY + 13.5);
    } else {
      const tipY = station.y - 23 - Math.abs(bounce);
      const pillY = tipY - pillH - 8;

      ctx.fillStyle = '#74f2ae';
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - 7, tipY - 9);
      ctx.lineTo(cx + 7, tipY - 9);
      ctx.closePath();
      ctx.fill();

      drawRoundedRect(ctx, cx - pillW * 0.5, pillY, pillW, pillH, 6);
      ctx.fillStyle = 'rgba(15, 36, 28, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#74f2ae';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#d9ffe8';
      ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, pillY + 13.5);
    }

    ctx.restore();
  }

  function renderScreenFlash(state) {
    if (!(state?.screenFlashTimer > 0)) return;
    const duration = Math.max(0.05, state.screenFlashDuration || 0.2);
    const ratio = Math.max(0, Math.min(1, state.screenFlashTimer / duration));
    const alpha = (state.screenFlashAlpha || 0.14) * ratio;
    if (alpha <= 0.005) return;

    ctx.save();
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = state.screenFlashColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  function renderFrame(state, context = {}) {
    const elapsed = state.elapsedTime || 0;
    const backingW = canvas.width || width;
    const backingH = canvas.height || height;

    let shakeX = 0;
    let shakeY = 0;
    if (state.screenShakeTimer > 0 && state.screenShakeMagnitude > 0) {
      const shakeDur = Math.max(0.05, state.screenShakeDuration || 0.2);
      const decay = Math.max(0, Math.min(1, state.screenShakeTimer / shakeDur));
      const amp = state.screenShakeMagnitude * decay;
      shakeX = Math.sin(elapsed * 68) * amp;
      shakeY = Math.cos(elapsed * 55) * amp * 0.75;
    }

    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, backingW, backingH);
      ctx.setTransform(scaleX, 0, 0, scaleY, shakeX * scaleX, shakeY * scaleY);
    } else {
      ctx.clearRect(0, 0, width, height);
    }

    const levelNum = state.currentLevel || 1;
    const levelTheme = getLevelConfig(levelNum)?.levelTheme || null;

    if (ensureStaticCaches(context.floorBounds, levelNum, levelTheme)) {
      ctx.drawImage(skyCacheCanvas, 0, 0, width, height);
      renderMistLayer(elapsed);
      ctx.drawImage(arenaFloorCacheCanvas, 0, 0, width, height);
      renderKitchenArena(context.floorBounds, state.stations, context.highlightedStationId, elapsed, state, true);
    } else {
      renderMountainBackdrop(elapsed, levelTheme);
      renderMistLayer(elapsed);
      renderKitchenArena(context.floorBounds, state.stations, context.highlightedStationId, elapsed, state);
    }
    renderFloatingMistMotes(elapsed);
    renderTutorialBeacon(state.stations, context.tutorialGuide, elapsed);
    renderMoveTargetIndicator(state.player, elapsed);
    renderHazardsAndTelegraphs(state.activeHazards, elapsed);
    renderCustomers(state.activeCustomers, elapsed);
    renderLevelTimerBanner(state, elapsed);
    renderPlayerChef(state.player, elapsed, state.chefTitle);
    renderHeadChefBadge(context.headChefVisualState);
    renderFXLayer(state);
    renderScreenFlash(state);
  }

  return {
    resizeCanvas,
    screenToWorld,
    renderFrame,
    renderMountainBackdrop,
    renderMistLayer,
    renderFloatingMistMotes,
    drawRisingDishSteam,
    renderLodgeArchitecture,
    renderTimberAndStoneFloor,
    renderKitchenArena,
    renderTutorialBeacon,
    renderHazardsAndTelegraphs,
    renderPlayerChef,
    renderCustomers,
    renderLevelTimerBanner,
    renderFXLayer,
    renderScreenFlash,
  };
}
