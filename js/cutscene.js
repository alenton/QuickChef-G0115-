/**
 * QuickChef(G0115) — Animated 2D Story Cutscene Cinema Engine
 * Plays each chapter's visual animated story (moving & talking characters,
 * comic speech bubbles, animated props, and synced voice audio) so the player
 * watches the story unfold instead of reading paragraphs.
 */

const CANVAS_W = 760;
const CANVAS_H = 340;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawSpeechBubble(ctx, x, y, text, accent = '#fde047', speakerLabel = '') {
  if (!text) return;
  ctx.save();
  ctx.font = '700 14px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const metrics = ctx.measureText(text);
  const labelText = speakerLabel ? speakerLabel.toUpperCase() : '';
  ctx.font = '800 10px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const labelWidth = labelText ? ctx.measureText(labelText).width : 0;

  const padX = 14;
  const bw = Math.max(108, Math.ceil(Math.max(metrics.width, labelWidth)) + padX * 2);
  const bh = labelText ? 48 : 34;
  const bx = clamp(x - bw * 0.5, 16, CANVAS_W - bw - 16);
  const by = clamp(y - bh - 10, 20, CANVAS_H - bh - 50);

  // Subtle drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  drawRoundedRect(ctx, bx + 2, by + 4, bw, bh, 12);
  ctx.fill();

  // Warm parchment-yellow comic bubble
  ctx.fillStyle = '#fefce8';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.stroke();

  // Pointer triangle toward speaker
  const tailX = clamp(x, bx + 18, bx + bw - 18);
  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  ctx.moveTo(tailX - 8, by + bh - 1);
  ctx.lineTo(tailX + 8, by + bh - 1);
  ctx.lineTo(tailX, by + bh + 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tailX - 8, by + bh);
  ctx.lineTo(tailX, by + bh + 10);
  ctx.lineTo(tailX + 8, by + bh);
  ctx.stroke();

  if (labelText) {
    ctx.fillStyle = '#b45309';
    ctx.font = '800 10px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, bx + bw * 0.5, by + 14);
  }

  ctx.fillStyle = '#1c1917';
  ctx.font = '700 14px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + bw * 0.5, by + (labelText ? 34 : 22));
  ctx.restore();
}

function drawProp(ctx, propKind, px, py, timeSec) {
  ctx.save();
  ctx.translate(px, py);
  switch (propKind) {
    case 'empty_pot': {
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.ellipse(0, 4, 15, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.ellipse(0, -3, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bundle': {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(0, 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(0, -14);
      ctx.lineTo(6, -8);
      ctx.stroke();
      break;
    }
    case 'coins': {
      for (let i = 0; i < 3; i += 1) {
        const dy = Math.sin(timeSec * 6 + i) * 2;
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc((i - 1) * 7, -4 + dy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'letter': {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, -12, -8, 24, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'toque': {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, -10, -10, 20, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5, -12, 7, 0, Math.PI * 2);
      ctx.arc(5, -12, 7, 0, Math.PI * 2);
      ctx.arc(0, -15, 7.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pan_flame': {
      ctx.fillStyle = '#1f2937';
      drawRoundedRect(ctx, -13, -2, 26, 7, 3);
      ctx.fill();
      ctx.fillRect(10, -1, 13, 3);
      const fh = 8 + Math.sin(timeSec * 16) * 3;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.quadraticCurveTo(0, -4 - fh, 8, -2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(0, -2 - fh * 0.65, 4, -2);
      ctx.fill();
      break;
    }
    case 'word_card': {
      const bob = Math.sin(timeSec * 5) * 2.5;
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -13, -10 + bob, 26, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+18s', 0, 2 + bob);
      break;
    }
    case 'notepad': {
      ctx.fillStyle = '#e5e7eb';
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, -9, -11, 18, 22, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', 0, 3);
      break;
    }
    case 'schoolbook': {
      ctx.fillStyle = '#3b82f6';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, -12, -8, 24, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, -5, 8, 10);
      ctx.fillRect(1, -5, 8, 10);
      break;
    }
    case 'dosa_plate': {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(10, -3);
      ctx.lineTo(10, 5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

const ROLE_STYLES = {
  chef: {
    skin: '#d99b6c',
    hair: '#1c1917',
    coat: '#fefce8',
    apron: '#facc15',
    pants: '#451a03',
    hat: 'toque',
  },
  chef_poor: {
    skin: '#d99b6c',
    hair: '#1c1917',
    coat: '#78716c',
    apron: '#a8a29e',
    pants: '#44403c',
    hat: 'none',
    patched: true,
  },
  mother: {
    skin: '#d18e5e',
    hair: '#292524',
    coat: '#b45309',
    apron: '#f59e0b',
    pants: '#78350f',
    hat: 'shawl',
  },
  sibling: {
    skin: '#e0a579',
    hair: '#1c1917',
    coat: '#78716c',
    apron: '#ca8a04',
    pants: '#44403c',
    hat: 'none',
    scale: 0.7,
  },
  headchef: {
    skin: '#f2be98',
    hair: '#e7e5e4',
    coat: '#ffffff',
    apron: '#d97706',
    pants: '#1c1917',
    hat: 'tall_toque',
    mustache: true,
    scale: 1.08,
  },
  apprentice: {
    skin: '#f5ccb0',
    hair: '#451a03',
    coat: '#e0f2fe',
    apron: '#38bdf8',
    pants: '#1e293b',
    hat: 'toque',
  },
  critic: {
    skin: '#eec3a5',
    hair: '#52525b',
    coat: '#3f3f46',
    apron: '#a16207',
    pants: '#18181b',
    hat: 'bowler',
    monocle: true,
  },
  guest: {
    skin: '#e5b28a',
    hair: '#27272a',
    coat: '#0d9488',
    apron: '#fde047',
    pants: '#1e293b',
    hat: 'beanie',
  },
  courier: {
    skin: '#d99b6c',
    hair: '#292524',
    coat: '#dc2626',
    apron: '#fef08a',
    pants: '#292524',
    hat: 'cap',
  },
  villager: {
    skin: '#e0a579',
    hair: '#1c1917',
    coat: '#f59e0b',
    apron: '#4ade80',
    pants: '#451a03',
    hat: 'none',
    scale: 0.76,
  },
};

function drawActor(ctx, actorState, timeSec) {
  const {
    role = 'chef',
    x = 380,
    y = 250,
    facing = 1,
    walking = false,
    talking = false,
    mood = 'normal',
    prop = null,
    crown = false,
    sousStar = false,
    coatOverride = null,
    label = '',
  } = actorState;

  const style = ROLE_STYLES[role] || ROLE_STYLES.chef;
  const scale = style.scale || 1;
  const shiverX = mood === 'shiver' ? Math.sin(timeSec * 36) * 2.1 : 0;
  const stride = walking ? Math.sin(timeSec * 14) : 0;
  const bobY = walking
    ? -Math.abs(Math.sin(timeSec * 14)) * 4
    : talking
      ? Math.sin(timeSec * 10) * 1.6
      : Math.sin(timeSec * 2.4 + x * 0.02) * 1.1;

  ctx.save();
  ctx.translate(x + shiverX, y + bobY);
  ctx.scale(scale, scale);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated legs
  ctx.strokeStyle = style.pants;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(-7 - stride * 7, 29);
  ctx.moveTo(6, 12);
  ctx.lineTo(7 + stride * 7, 29);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = style.patched ? '#57534e' : '#1c1917';
  ctx.beginPath();
  ctx.ellipse(-7 - stride * 7, 30, 5.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(7 + stride * 7, 30, 5.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso / Coat
  ctx.fillStyle = coatOverride || style.coat;
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, -14, -18, 28, 32, 8);
  ctx.fill();
  ctx.stroke();

  // Apron or Sari Sash
  ctx.fillStyle = style.apron;
  if (role === 'mother') {
    ctx.beginPath();
    ctx.moveTo(-13, -15);
    ctx.lineTo(13, 10);
    ctx.lineTo(-13, 14);
    ctx.closePath();
    ctx.fill();
  } else {
    drawRoundedRect(ctx, -10, -4, 20, 17, 4);
    ctx.fill();
  }

  // Patch detail for poverty attire
  if (style.patched) {
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(3, 1, 7, 6);
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 1;
    ctx.strokeRect(3, 1, 7, 6);
  }

  // Sous Chef golden star badge
  if (sousStar) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-6, -10, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.font = '800 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', -6, -7.5);
  }

  // Animated Arms (wave / point / talk gesture / hold prop)
  const armWave =
    mood === 'proud' || mood === 'cheer'
      ? -0.9 + Math.sin(timeSec * 9) * 0.25
      : talking
        ? -0.35 + Math.sin(timeSec * 12) * 0.28
        : mood === 'point_laugh'
          ? -0.6
          : walking
            ? stride * 0.45
            : 0.15;

  // Back arm
  ctx.save();
  ctx.translate(-13 * facing, -12);
  ctx.rotate(-armWave * 0.5 * facing);
  ctx.strokeStyle = coatOverride || style.coat;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-7 * facing, 14);
  ctx.stroke();
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(-7 * facing, 15, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Front arm (with prop if holding one)
  ctx.save();
  ctx.translate(13 * facing, -12);
  ctx.rotate(armWave * facing);
  ctx.strokeStyle = coatOverride || style.coat;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(10 * facing, 11);
  ctx.stroke();
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(10 * facing, 12, 3.8, 0, Math.PI * 2);
  ctx.fill();
  if (prop) {
    drawProp(ctx, prop, 12 * facing, 10, timeSec);
  }
  ctx.restore();

  // Head
  const headTilt = talking ? Math.sin(timeSec * 8) * 0.06 : mood === 'sad' ? 0.12 * facing : 0;
  ctx.save();
  ctx.translate(0, -30);
  ctx.rotate(headTilt);

  // Hair back
  ctx.fillStyle = style.hair;
  ctx.beginPath();
  ctx.arc(-2 * facing, -2, 14.5, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = style.skin;
  ctx.beginPath();
  ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
  ctx.fill();

  // Blush on happy / shy moods
  if (mood === 'proud' || mood === 'cheer' || mood === 'eat') {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.beginPath();
    ctx.arc(5 * facing, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes (with blink)
  const blink = (timeSec + x * 0.1) % 3.4 > 3.26;
  ctx.fillStyle = '#1c1917';
  if (blink || mood === 'sad') {
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(1 * facing, -2);
    ctx.lineTo(5.5 * facing, -1);
    ctx.moveTo(-4 * facing, -2);
    ctx.lineTo(-1 * facing, -1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(5 * facing, -2, 2.1, 0, Math.PI * 2);
    ctx.arc(-2 * facing, -2, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Monocle for food critic
  if (style.monocle) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(5 * facing, -2, 4.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mustache for Head Chef
  if (style.mustache) {
    ctx.fillStyle = '#f5f5f4';
    ctx.beginPath();
    ctx.ellipse(5 * facing, 3.5, 5, 2.3, 0.15 * facing, 0, Math.PI * 2);
    ctx.ellipse(-1 * facing, 3.5, 4.5, 2.3, -0.15 * facing, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated Mouth (Lip-sync talking / smile / sad / shocked)
  if (talking) {
    const openAmt = 2 + Math.abs(Math.sin(timeSec * 16)) * 4.2;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(2.5 * facing, 5.8, 3.8, openAmt, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'shocked') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(2.5 * facing, 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'sad' || mood === 'shiver') {
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(2.5 * facing, 8.5, 4, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2.5 * facing, 4.5, 4.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Hats / Headgear
  if (crown) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -11);
    ctx.lineTo(-13, -24);
    ctx.lineTo(-5, -17);
    ctx.lineTo(0, -27);
    ctx.lineTo(5, -17);
    ctx.lineTo(13, -24);
    ctx.lineTo(11, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style.hat === 'toque' || style.hat === 'tall_toque') {
    const h = style.hat === 'tall_toque' ? 18 : 11;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 1.3;
    drawRoundedRect(ctx, -11, -12 - h, 22, h + 3, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6, -13 - h, 7, 0, Math.PI * 2);
    ctx.arc(6, -13 - h, 7, 0, Math.PI * 2);
    ctx.arc(0, -16 - h, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hat === 'shawl') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(-2 * facing, -5, 14, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
  } else if (style.hat === 'bowler') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-15, -13, 30, 3.5);
    drawRoundedRect(ctx, -10, -24, 20, 12, 6);
    ctx.fill();
  } else if (style.hat === 'beanie') {
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(0, -10, 13, Math.PI, 0);
    ctx.fill();
  } else if (style.hat === 'cap') {
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(0, -10, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(0, -11, 16 * facing, 3);
  }

  ctx.restore(); // End head

  // Optional tiny floating emotion indicator
  if (mood === 'shocked') {
    ctx.fillStyle = '#facc15';
    ctx.font = '900 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!!', 0, -64);
  } else if (mood === 'proud' && crown) {
    const sy = Math.sin(timeSec * 5) * 3;
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', -24, -48 + sy);
    ctx.fillText('✦', 24, -52 - sy);
  }

  // Name tag at feet
  if (label) {
    ctx.fillStyle = 'rgba(20, 16, 6, 0.72)';
    const tw = Math.max(46, label.length * 6.5 + 14);
    drawRoundedRect(ctx, -tw * 0.5, 36, tw, 15, 7);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 47);
  }

  ctx.restore();
}

const backdropCache = new Map();

function drawStaticSet(ctx, setKind, theme = {}) {
  const skyTop = theme.skyTop || '#78350f';
  const skyMid = theme.skyMid || '#d97706';
  const accent = theme.accent || '#facc15';

  if (setKind === 'tin_shack') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.65, '#1e293b');
    bg.addColorStop(1, '#292524');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Rain window on left
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(72, 68, 120, 96);
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 4;
    ctx.strokeRect(72, 68, 120, 96);
    ctx.beginPath();
    ctx.moveTo(132, 68);
    ctx.lineTo(132, 164);
    ctx.moveTo(72, 116);
    ctx.lineTo(192, 116);
    ctx.stroke();

    // Corrugated tin roof slope
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(CANVAS_W, 18);
    ctx.lineTo(CANVAS_W, 44);
    ctx.lineTo(0, 70);
    ctx.closePath();
    ctx.fill();

    // Wooden floor & supper table + tin bucket
    ctx.fillStyle = '#3f2e21';
    ctx.fillRect(0, 268, CANVAS_W, CANVAS_H - 268);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(220, 224, 150, 12);
    ctx.fillRect(236, 236, 10, 40);
    ctx.fillRect(344, 236, 10, 40);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(290, 206, 8, 18);
    ctx.fillStyle = '#52525b';
    ctx.fillRect(588, 250, 30, 26);
  } else if (setKind === 'snow_road') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(0.55, '#92400e');
    bg.addColorStop(1, '#fef08a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Mountain peaks
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.lineTo(150, 95);
    ctx.lineTo(310, 240);
    ctx.lineTo(470, 75);
    ctx.lineTo(660, 230);
    ctx.lineTo(760, 130);
    ctx.lineTo(760, 270);
    ctx.lineTo(0, 270);
    ctx.closePath();
    ctx.fill();

    // Glowing Grand Alpine Lodge at right summit
    ctx.fillStyle = '#451a03';
    ctx.fillRect(560, 148, 140, 102);
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(542, 152);
    ctx.lineTo(630, 102);
    ctx.lineTo(718, 152);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(584, 174, 32, 34);
    ctx.fillRect(644, 174, 32, 34);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ALPINE LODGE', 630, 144);

    ctx.fillStyle = '#fefce8';
    ctx.fillRect(0, 248, CANVAS_W, CANVAS_H - 248);
  } else if (setKind === 'bakery_window') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#334155');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const shopGlow = ctx.createRadialGradient(480, 160, 20, 480, 160, 220);
    shopGlow.addColorStop(0, '#fef08a');
    shopGlow.addColorStop(1, '#b45309');
    ctx.fillStyle = shopGlow;
    ctx.fillRect(310, 62, 340, 168);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 8;
    ctx.strokeRect(310, 62, 340, 168);
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = '#f59e0b';
      drawRoundedRect(ctx, 350 + i * 95, 165, 68, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(384 + i * 95, 158, 12, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 266, CANVAS_W, CANVAS_H - 266);
  } else if (setKind === 'lantern_home') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#451a03');
    bg.addColorStop(0.55, '#92400e');
    bg.addColorStop(1, '#78350f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (let lx = 170; lx <= 590; lx += 210) {
      const glow = ctx.createRadialGradient(lx, 96, 6, lx, 96, 95);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, 96, 95, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 78);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      drawRoundedRect(ctx, lx - 10, 78, 20, 26, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 268, CANVAS_W, CANVAS_H - 268);
  } else if (setKind === 'village_feast') {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#f59e0b');
    bg.addColorStop(0.55, '#fde047');
    bg.addColorStop(1, '#fef9c3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, 175, 36, 410, 34, 14);
    ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREE VILLAGE COMMUNITY KITCHEN', 380, 58);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 268, CANVAS_W, CANVAS_H - 268);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(100, 224, 560, 16);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, skyTop);
    bg.addColorStop(0.6, skyMid);
    bg.addColorStop(1, theme.tileA || '#fef08a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (let wx = 120; wx <= 640; wx += 260) {
      ctx.fillStyle = setKind === 'kitchen_blizzard' ? '#bae6fd' : '#1e293b';
      drawRoundedRect(ctx, wx - 54, 48, 108, 105, 16);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (setKind === 'kitchen_aurora' || setKind === 'banquet_hall') {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
        ctx.fillRect(wx - 48, 62, 96, 22);
      }
    }
    ctx.fillStyle = theme.tileB || '#ca8a04';
    ctx.fillRect(0, 258, CANVAS_W, CANVAS_H - 258);
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 270, 200, 220, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PREP & PLATING HEARTH', 380, 226);
    if (setKind === 'banquet_hall') {
      for (let cx = 200; cx <= 560; cx += 180) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cx, 38, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function getCachedBackdrop(setKind, theme = {}) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const key = `${setKind}|${theme.skyTop || ''}|${theme.skyMid || ''}|${theme.tileA || ''}|${theme.tileB || ''}|${theme.accent || ''}`;
  if (backdropCache.has(key)) return backdropCache.get(key);
  const c = document.createElement('canvas');
  c.width = CANVAS_W;
  c.height = CANVAS_H;
  const sCtx = typeof c.getContext === 'function' ? c.getContext('2d') : null;
  if (!sCtx || typeof sCtx.createLinearGradient !== 'function') return null;
  drawStaticSet(sCtx, setKind, theme);
  backdropCache.set(key, c);
  return c;
}

function drawSceneBackdrop(ctx, setKind, sceneTime, totalTime, theme = {}) {
  ctx.save();
  const cached = getCachedBackdrop(setKind, theme);
  if (cached && typeof ctx.drawImage === 'function') {
    ctx.drawImage(cached, 0, 0);
  } else {
    drawStaticSet(ctx, setKind, theme);
  }

  // Lightweight per-frame animated atmosphere & props
  if (setKind === 'tin_shack') {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i += 1) {
      const rx = 78 + ((i * 23 + totalTime * 110) % 108);
      const ry = 72 + ((i * 37 + totalTime * 210) % 86);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 11);
      ctx.stroke();
    }
    const flicker = 22 + Math.sin(totalTime * 12) * 4;
    const glow = ctx.createRadialGradient(294, 202, 2, 294, 202, flicker * 2.1);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(294, 202, flicker * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(294, 202, 4.5, 0, Math.PI * 2);
    ctx.fill();
    const dropY = 58 + ((totalTime * 165) % 192);
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(603, dropY, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (setKind === 'snow_road' || setKind === 'kitchen_blizzard' || setKind === 'kitchen_frost') {
    const speedX = setKind === 'kitchen_blizzard' ? 185 : setKind === 'snow_road' ? 52 : 75;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let i = 0; i < 32; i += 1) {
      const sx = (i * 59 + totalTime * speedX) % CANVAS_W;
      const sy = (i * 43 + totalTime * 62) % CANVAS_H;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (setKind === 'village_feast') {
    for (let bx = 135; bx <= 595; bx += 115) {
      drawProp(ctx, 'dosa_plate', bx, 216, totalTime);
    }
    for (let i = 0; i < 26; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#16a34a';
      const cx = (i * 83 + totalTime * 28) % CANVAS_W;
      const cy = (i * 59 + totalTime * 48) % CANVAS_H;
      ctx.fillRect(cx, cy, 6, 4);
    }
  } else if (setKind === 'kitchen_inferno') {
    for (let fx = 80; fx <= 680; fx += 150) {
      const h = 24 + Math.sin(totalTime * 11 + fx) * 8;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.beginPath();
      ctx.moveTo(fx - 18, 258);
      ctx.quadraticCurveTo(fx, 258 - h, fx + 18, 258);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function buildChapterCutscene(levelCfg, chefDesignation = 'Chef Guest') {
  const level = levelCfg?.level || 1;
  const chef = chefDesignation || 'Chef Guest';
  const shortName = chef.replace(/^(Chef|Sous Chef|Master Mountain Chef)\s+/i, '').trim() || 'Chef';

  if (level === 1) {
    return {
      level: 1,
      scenes: [
        {
          title: 'Childhood Alley Shack',
          setKind: 'tin_shack',
          duration: 7.4,
          actors: [
            { id: 'mother', role: 'mother', fromX: 188, toX: 222, fromY: 242, toY: 242, facing: 1, label: 'Amma' },
            { id: 'sib1', role: 'sibling', fromX: 256, toX: 274, fromY: 252, toY: 252, facing: 1, label: 'Sister' },
            { id: 'hero', role: 'chef_poor', fromX: 500, toX: 345, fromY: 246, toY: 246, facing: -1, prop: 'empty_pot', label: shortName },
          ],
          beats: [
            { time: 0.35, duration: 3.3, actorId: 'mother', mood: 'shiver', bubble: 'Our pots are empty...', speech: `Rain leaks through our roof, ${shortName}. Our supper pots are empty.` },
            { time: 3.85, duration: 3.2, actorId: 'hero', mood: 'proud', prop: 'bundle', bubble: 'I will win rice for us!', speech: 'I got a letter from the Alpine Lodge. Tonight I earn our supper!' },
          ],
        },
        {
          title: 'Walking Through Winter',
          setKind: 'snow_road',
          duration: 4.5,
          actors: [
            { id: 'hero', role: 'chef_poor', fromX: 85, toX: 540, fromY: 236, toY: 232, facing: 1, prop: 'bundle', label: shortName },
          ],
          beats: [
            { time: 0.35, duration: 3.7, actorId: 'hero', mood: 'shiver', bubble: 'Almost at the Lodge!', speech: 'Through freezing wind and snow, I am marching up to the kitchen.' },
          ],
        },
        {
          title: 'First Fire at the Lodge',
          setKind: 'kitchen_dawn',
          duration: 7.0,
          actors: [
            { id: 'headchef', role: 'headchef', fromX: 575, toX: 460, fromY: 244, toY: 244, facing: -1, prop: 'toque', label: 'Head Chef' },
            { id: 'hero', role: 'chef', fromX: 115, toX: 295, fromY: 246, toY: 246, facing: 1, label: chef },
          ],
          beats: [
            { time: 0.3, duration: 3.1, actorId: 'headchef', mood: 'proud', bubble: `Welcome, ${chef}!`, speech: `Welcome aboard, ${chef}! Take your apron and fire the kettles!` },
            { time: 3.6, duration: 3.1, actorId: 'hero', mood: 'proud', prop: 'pan_flame', bubble: 'Let us cook!', speech: 'Let us brew Filter Kaapi and bring rice home tonight!' },
          ],
        },
      ],
    };
  }

  const chapterScripts = {
    2: [
      {
        title: 'Sending First Coins Home',
        setKind: 'tin_shack',
        duration: 4.2,
        actors: [
          { id: 'hero', role: 'chef', fromX: 450, toX: 295, fromY: 246, toY: 246, facing: -1, prop: 'coins', label: chef },
          { id: 'mother', role: 'mother', fromX: 190, toX: 230, fromY: 242, toY: 242, facing: 1, label: 'Amma' },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', bubble: 'Coins fixed half the roof!', speech: 'Our first wages fixed half the leaky roof back home.' },
        ],
      },
      {
        title: 'Howling Mountain Draft',
        setKind: 'kitchen_blizzard',
        duration: 6.8,
        actors: [
          { id: 'hero', role: 'chef', fromX: 165, toX: 395, fromY: 246, toY: 246, facing: 1, prop: 'dosa_plate', label: chef },
          { id: 'guest', role: 'guest', fromX: 605, toX: 555, fromY: 244, toY: 244, facing: -1, label: 'Hiker' },
        ],
        beats: [
          { time: 0.35, duration: 3.0, actorId: 'guest', mood: 'shiver', bubble: 'Idli Sambar, quick!', speech: 'It is freezing! Five Idli Sambar and Dosa orders fast!' },
          { time: 3.55, duration: 2.9, actorId: 'hero', mood: 'proud', bubble: 'Faster than the wind!', speech: 'I will outrun every cold mountain gust tonight!' },
        ],
      },
    ],
    3: [
      {
        title: "Amma's Potato Secret",
        setKind: 'tin_shack',
        duration: 4.4,
        actors: [
          { id: 'mother', role: 'mother', fromX: 225, toX: 280, fromY: 242, toY: 242, facing: 1, prop: 'pan_flame', label: 'Amma' },
          { id: 'hero', role: 'chef_poor', fromX: 440, toX: 345, fromY: 246, toY: 246, facing: -1, label: shortName },
        ],
        beats: [
          { time: 0.35, duration: 3.7, actorId: 'mother', mood: 'proud', bubble: 'Turmeric & mustard magic!', speech: 'My mother stretched three potatoes with turmeric so nobody slept hungry.' },
        ],
      },
      {
        title: 'First 3-Ingredient Rush',
        setKind: 'kitchen_dawn',
        duration: 4.5,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 560, toX: 495, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 145, toX: 345, fromY: 246, toY: 246, facing: 1, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.8, actorId: 'hero', mood: 'proud', bubble: 'Crisp 3-Part Masala Dosa!', speech: `Watch ${chef} turn Amma's secret into crispy Masala Dosa in seventy-six seconds.` },
        ],
      },
    ],
    4: [
      {
        title: 'Mocked at the Hearth',
        setKind: 'kitchen_frost',
        duration: 4.2,
        actors: [
          { id: 'snob', role: 'apprentice', fromX: 515, toX: 460, fromY: 246, toY: 246, facing: -1, label: 'Apprentice' },
          { id: 'hero', role: 'chef', fromX: 160, toX: 285, fromY: 246, toY: 246, facing: 1, label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'snob', mood: 'point_laugh', bubble: 'Ha! Patched pockets!', speech: 'Look at those old pockets! You cannot beat the frost!' },
        ],
      },
      {
        title: 'Grace Under Frost',
        setKind: 'kitchen_dawn',
        duration: 4.2,
        actors: [
          { id: 'snob', role: 'apprentice', fromX: 500, toX: 525, fromY: 246, toY: 246, facing: -1, mood: 'shocked', label: 'Apprentice' },
          { id: 'hero', role: 'chef', fromX: 185, toX: 365, fromY: 246, toY: 246, facing: 1, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', prop: 'pan_flame', bubble: 'Watch my flames fly!', speech: 'I cooked over monsoon firewood. Mountain frost will never stop me.' },
        ],
      },
    ],
    5: [
      {
        title: 'Urgent Debt Letter',
        setKind: 'kitchen_blizzard',
        duration: 4.2,
        actors: [
          { id: 'courier', role: 'courier', fromX: 650, toX: 465, fromY: 246, toY: 246, facing: -1, prop: 'letter', label: 'Courier' },
          { id: 'hero', role: 'chef', fromX: 165, toX: 315, fromY: 246, toY: 246, facing: 1, label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'courier', mood: 'alert', bubble: 'Final village debt due!', speech: `Urgent letter, ${chef}! Pay the final village grain debt tonight.` },
        ],
      },
      {
        title: 'Breaking Poverty Chains',
        setKind: 'kitchen_dawn',
        duration: 4.2,
        actors: [
          { id: 'guest', role: 'guest', fromX: 580, toX: 520, fromY: 244, toY: 244, facing: -1, label: 'Traveler' },
          { id: 'hero', role: 'chef', fromX: 165, toX: 345, fromY: 246, toY: 246, facing: 1, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', prop: 'pan_flame', bubble: 'Tonight ends our debt!', speech: 'Six gondola guests! Tonight every Ghee Roast ends our debt forever.' },
        ],
      },
    ],
    6: [
      {
        title: 'Freedom From Debt',
        setKind: 'lantern_home',
        duration: 4.1,
        actors: [
          { id: 'mother', role: 'mother', fromX: 205, toX: 245, fromY: 242, toY: 242, facing: 1, prop: 'letter', label: 'Amma' },
          { id: 'hero', role: 'chef', fromX: 470, toX: 350, fromY: 246, toY: 246, facing: -1, prop: 'coins', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'mother', mood: 'proud', bubble: 'Our debt is gone!', speech: 'The family debt is completely paid! Only golden dreams remain.' },
        ],
      },
      {
        title: 'Blizzard Word-Match Boost',
        setKind: 'kitchen_blizzard',
        duration: 4.5,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 570, toX: 465, fromY: 244, toY: 244, facing: -1, prop: 'word_card', label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 135, toX: 320, fromY: 246, toY: 246, facing: 1, prop: 'word_card', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.8, actorId: 'headchef', mood: 'cheer', bubble: 'Press [T] for +18s!', speech: 'Match Spice Word Cards anytime in the blizzard to earn eighteen extra seconds.' },
        ],
      },
    ],
    7: [
      {
        title: 'Childhood Bakery Dream',
        setKind: 'bakery_window',
        duration: 4.2,
        actors: [
          { id: 'hero', role: 'chef_poor', fromX: 160, toX: 300, fromY: 248, toY: 248, facing: 1, label: shortName },
        ],
        beats: [
          { time: 0.35, duration: 3.5, actorId: 'hero', mood: 'proud', bubble: 'Someday I will cook Kesari...', speech: 'I used to watch warm saffron sweets through foggy bakery glass.' },
        ],
      },
      {
        title: 'Promoted to Sous Chef!',
        setKind: 'kitchen_dawn',
        duration: 4.4,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 540, toX: 445, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 165, toX: 325, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.7, actorId: 'headchef', mood: 'cheer', bubble: `Promoted: ${chef}!`, speech: `You earned your Sous Chef star, ${chef}. Cook golden Rava Kesari!` },
        ],
      },
    ],
    8: [
      {
        title: 'Lanterns & Schoolbooks Home',
        setKind: 'lantern_home',
        duration: 4.4,
        actors: [
          { id: 'mother', role: 'mother', fromX: 200, toX: 240, fromY: 242, toY: 242, facing: 1, label: 'Amma' },
          { id: 'sib', role: 'sibling', fromX: 485, toX: 365, fromY: 248, toY: 248, facing: -1, prop: 'schoolbook', label: 'Siblings' },
        ],
        beats: [
          { time: 0.35, duration: 3.7, actorId: 'sib', mood: 'cheer', bubble: 'New schoolbooks & lamps!', speech: `Thanks to ${chef}, our home glows with bright oil lamps and schoolbooks!` },
        ],
      },
      {
        title: 'Four Clockwise Bays',
        setKind: 'kitchen_blizzard',
        duration: 4.1,
        actors: [
          { id: 'hero', role: 'chef', fromX: 140, toX: 380, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
          { id: 'guest', role: 'guest', fromX: 600, toX: 545, fromY: 244, toY: 244, facing: -1, label: 'Guests' },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'Conquer all 4 guest bays!', speech: 'Now serve all four clockwise guest bays and use Word Match when needed.' },
        ],
      },
    ],
    9: [
      {
        title: 'The Aurora Critics',
        setKind: 'kitchen_aurora',
        duration: 4.3,
        actors: [
          { id: 'critic', role: 'critic', fromX: 625, toX: 485, fromY: 244, toY: 244, facing: -1, prop: 'notepad', label: 'Critic' },
          { id: 'hero', role: 'chef', fromX: 150, toX: 320, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.6, actorId: 'critic', mood: 'normal', bubble: 'Show me twenty-second speed...', speech: 'Critics say a self-taught cook cannot survive twenty-second patience.' },
        ],
      },
      {
        title: 'Five-Star Mastery',
        setKind: 'banquet_hall',
        duration: 4.1,
        actors: [
          { id: 'critic', role: 'critic', fromX: 495, toX: 515, fromY: 244, toY: 244, facing: -1, mood: 'cheer', prop: 'notepad', label: 'Critic' },
          { id: 'hero', role: 'chef', fromX: 200, toX: 350, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'Spotless South Indian speed!', speech: 'Watch spotless South Indian speed win every critic under the aurora!' },
        ],
      },
    ],
    10: [
      {
        title: 'Fire Forged in Hardship',
        setKind: 'kitchen_inferno',
        duration: 4.3,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 565, toX: 490, fromY: 244, toY: 244, facing: -1, mood: 'shocked', label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 160, toX: 335, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'pan_flame', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.6, actorId: 'headchef', mood: 'shocked', bubble: '11 royal guests in 52s!', speech: 'Only fifty-two seconds for eleven royal three-ingredient feasts tonight!' },
        ],
      },
      {
        title: 'Unshakeable Courage',
        setKind: 'kitchen_inferno',
        duration: 4.1,
        actors: [
          { id: 'hero', role: 'chef', fromX: 185, toX: 395, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'pan_flame', label: chef },
          { id: 'guest', role: 'guest', fromX: 580, toX: 535, fromY: 244, toY: 244, facing: -1, label: 'Royal Guest' },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'Hunger forged my fire!', speech: 'Empty bowls taught me never to flinch. Word Match keeps us unstoppable!' },
        ],
      },
    ],
    11: [
      {
        title: 'Dakshin Gala Command',
        setKind: 'banquet_hall',
        duration: 4.3,
        actors: [
          { id: 'critic', role: 'critic', fromX: 585, toX: 510, fromY: 244, toY: 244, facing: -1, label: 'Dignitary' },
          { id: 'hero', role: 'chef', fromX: 145, toX: 345, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.6, actorId: 'critic', mood: 'cheer', bubble: 'From Tin Shack to Gala!', speech: 'The child who counted single rice grains now commands the Dakshin Gala!' },
        ],
      },
      {
        title: 'Threshold of the Crown',
        setKind: 'kitchen_aurora',
        duration: 4.1,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 550, toX: 485, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 170, toX: 345, fromY: 246, toY: 246, facing: 1, sousStar: true, prop: 'word_card', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.4, actorId: 'hero', mood: 'proud', bubble: 'One shift from Master Crown!', speech: 'Twelve gala orders tonight — one victory away from the Master Crown.' },
        ],
      },
    ],
    12: [
      {
        title: 'Claiming the Golden Crown',
        setKind: 'banquet_hall',
        duration: 4.5,
        actors: [
          { id: 'headchef', role: 'headchef', fromX: 510, toX: 430, fromY: 244, toY: 244, facing: -1, label: 'Head Chef' },
          { id: 'hero', role: 'chef', fromX: 155, toX: 315, fromY: 246, toY: 246, facing: 1, crown: true, prop: 'dosa_plate', label: chef },
        ],
        beats: [
          { time: 0.35, duration: 3.8, actorId: 'headchef', mood: 'cheer', bubble: 'Win the Village Kitchen!', speech: `Take the Master Crown, ${chef}! Tonight builds a free kitchen for every child.` },
        ],
      },
      {
        title: 'A Kitchen That Fed Everyone',
        setKind: 'village_feast',
        duration: 4.6,
        actors: [
          { id: 'hero', role: 'chef', fromX: 135, toX: 255, fromY: 246, toY: 246, facing: 1, crown: true, prop: 'dosa_plate', label: chef },
          { id: 'kid1', role: 'villager', fromX: 375, toX: 395, fromY: 252, toY: 252, facing: -1, mood: 'eat', label: 'Village Kid' },
          { id: 'kid2', role: 'villager', fromX: 535, toX: 495, fromY: 252, toY: 252, facing: -1, mood: 'cheer', label: 'Neighbor' },
        ],
        beats: [
          { time: 0.35, duration: 3.9, actorId: 'hero', mood: 'proud', bubble: 'No child sleeps hungry!', speech: 'Serve all eight summit dishes so no child in our village ever sleeps hungry!' },
        ],
      },
    ],
  };

  const rawScenes = chapterScripts[level] || chapterScripts[2];
  return {
    level,
    scenes: rawScenes.map((s) => ({
      ...s,
      actors: s.actors.map((a) => ({ ...a })),
      beats: s.beats.map((b) => ({ ...b })),
    })),
  };
}

function pickSweetMaleVoice() {
  try {
    if (
      typeof window === 'undefined' ||
      !window.speechSynthesis ||
      typeof window.speechSynthesis.getVoices !== 'function'
    ) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const enVoices = voices.filter((v) => /^en/i.test(v.lang || ''));
    const pool = enVoices.length ? enVoices : voices;

    const preferredMale = [
      'ryan',
      'guy',
      'george',
      'oliver',
      'arthur',
      'daniel',
      'mark',
      'david',
      'google uk english male',
      'alex',
      'aaron',
      'thomas',
      'fred',
      'male',
    ];
    for (const token of preferredMale) {
      const hit = pool.find((v) => String(v.name || '').toLowerCase().includes(token));
      if (hit) return hit;
    }

    const femaleHints = /zira|hazel|susan|jenny|aria|samantha|victoria|female|karen|moira|tessa|libby|sonia/i;
    const nonFemale = pool.find((v) => !femaleHints.test(String(v.name || '')));
    return nonFemale || pool[0];
  } catch (_err) {
    return null;
  }
}

export function createCutscenePlayer({ canvas, audio = null, onStateChange = null, onComplete = null } = {}) {
  const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  let script = null;
  let theme = {};
  let active = false;
  let playing = false;
  let finished = false;
  let currentTime = 0;
  let totalDuration = 0;
  let voiceEnabled = true;
  let lastBeatKey = null;
  let lastAudioSyllableBeatKey = null;
  let lastRenderedSceneIndex = -1;
  let dissolveTimeLeft = 0;
  let didScheduleEndingFade = false;
  let pendingTimers = [];
  let dissolveCanvas = null;
  let dissolveCtx = null;

  if (typeof window !== 'undefined' && window.speechSynthesis?.addEventListener) {
    try {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        pickSweetMaleVoice();
      });
    } catch (_err) {
      // Ignore in restricted environments
    }
  }

  function clearSpeechTimers() {
    while (pendingTimers.length > 0) {
      const id = pendingTimers.pop();
      clearTimeout(id);
    }
  }

  function cancelSpeech(gracefulFade = true) {
    clearSpeechTimers();
    if (gracefulFade) {
      audio?.fadeCutsceneVoiceOut?.(0.35);
    }
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
        window.speechSynthesis.cancel();
      }
    } catch (_err) {
      // Ignore speech synthesis errors in restricted contexts
    }
  }

  function speakLine(text, mood = 'normal', beatDuration = 3.2) {
    if (!voiceEnabled || (audio && typeof audio.isMuted === 'function' && audio.isMuted())) return;
    clearSpeechTimers();
    audio?.fadeCutsceneVoiceIn?.(0.45);

    const fadeOutWaitMs = Math.max(450, Math.round((Math.max(1.2, beatDuration) - 0.52) * 1000));
    const fadeOutTimer = setTimeout(() => {
      if (active && playing && voiceEnabled) {
        audio?.fadeCutsceneVoiceOut?.(0.5);
      }
    }, fadeOutWaitMs);
    pendingTimers.push(fadeOutTimer);

    const speakTimer = setTimeout(() => {
      if (!active || !playing || !voiceEnabled) return;
      try {
        if (
          typeof window !== 'undefined' &&
          window.speechSynthesis &&
          typeof window.speechSynthesis.speak === 'function' &&
          typeof window.SpeechSynthesisUtterance === 'function'
        ) {
          const utter = new window.SpeechSynthesisUtterance(text);
          const sweetMale = pickSweetMaleVoice();
          if (sweetMale) utter.voice = sweetMale;
          utter.rate = 0.92;
          utter.pitch =
            mood === 'proud' || mood === 'cheer'
              ? 0.98
              : mood === 'shiver' || mood === 'sad'
                ? 0.91
                : 0.95;
          utter.volume = 0.88;
          utter.onstart = () => {
            audio?.fadeCutsceneVoiceIn?.(0.35);
          };
          utter.onend = () => {
            audio?.fadeCutsceneVoiceOut?.(0.52);
          };
          window.speechSynthesis.speak(utter);
        }
      } catch (_err) {
        // Ignore TTS failures gracefully
      }
    }, 110);
    pendingTimers.push(speakTimer);
  }

  function locateSceneAt(t) {
    if (!script || !script.scenes || script.scenes.length === 0) {
      return { scene: null, sceneIndex: 0, sceneTime: 0 };
    }
    let elapsed = 0;
    for (let i = 0; i < script.scenes.length; i += 1) {
      const s = script.scenes[i];
      if (t <= elapsed + s.duration || i === script.scenes.length - 1) {
        return {
          scene: s,
          sceneIndex: i,
          sceneTime: clamp(t - elapsed, 0, s.duration),
        };
      }
      elapsed += s.duration;
    }
    const last = script.scenes[script.scenes.length - 1];
    return { scene: last, sceneIndex: script.scenes.length - 1, sceneTime: last.duration };
  }

  function getActiveBeat(scene, sceneTime) {
    if (!scene || !Array.isArray(scene.beats)) return null;
    for (let i = 0; i < scene.beats.length; i += 1) {
      const b = scene.beats[i];
      if (sceneTime >= b.time && sceneTime <= b.time + b.duration) {
        return { beat: b, beatIndex: i };
      }
    }
    return null;
  }

  function emitState() {
    if (typeof onStateChange === 'function') {
      onStateChange(getPlaybackState());
    }
  }

  function getPlaybackState() {
    const { scene, sceneIndex, sceneTime } = locateSceneAt(currentTime);
    const activeBeatWrap = getActiveBeat(scene, sceneTime);
    const progress = totalDuration > 0 ? clamp(currentTime / totalDuration, 0, 1) : 1;
    return {
      active,
      playing,
      finished,
      currentTime,
      totalDuration,
      progress,
      sceneIndex,
      totalScenes: script?.scenes?.length || 1,
      sceneTitle: scene?.title || '',
      sceneSet: scene?.setKind || '',
      activeCaption: activeBeatWrap?.beat?.bubble || '',
      activeSpeech: activeBeatWrap?.beat?.speech || '',
      activeSpeaker: activeBeatWrap?.beat?.actorId || '',
      voiceEnabled,
      voiceStyle: 'sweet_man',
    };
  }

  function triggerBeatAudioIfNew(sceneIndex, scene, sceneTime) {
    const activeBeatWrap = getActiveBeat(scene, sceneTime);
    if (!activeBeatWrap) return;
    const key = `${sceneIndex}:${activeBeatWrap.beatIndex}`;
    if (key !== lastBeatKey) {
      lastBeatKey = key;
      const actor = scene.actors.find((a) => a.id === activeBeatWrap.beat.actorId);
      const role = actor?.role || 'chef';
      const beatDur = activeBeatWrap.beat.duration || 3.2;
      if (playing && key !== lastAudioSyllableBeatKey) {
        lastAudioSyllableBeatKey = key;
        audio?.playVoiceSyllables?.(role, activeBeatWrap.beat.mood || 'normal', beatDur);
        speakLine(
          activeBeatWrap.beat.speech || activeBeatWrap.beat.bubble,
          activeBeatWrap.beat.mood || 'normal',
          beatDur
        );
      }
    }
  }

  function captureSnapshotForDissolve() {
    if (
      !canvas ||
      typeof ctx?.drawImage !== 'function' ||
      typeof document === 'undefined' ||
      typeof document.createElement !== 'function'
    ) {
      return;
    }
    try {
      if (!dissolveCanvas) {
        dissolveCanvas = document.createElement('canvas');
        dissolveCanvas.width = CANVAS_W;
        dissolveCanvas.height = CANVAS_H;
        dissolveCtx = dissolveCanvas.getContext('2d');
      }
      if (dissolveCtx && typeof dissolveCtx.drawImage === 'function') {
        dissolveCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        dissolveCtx.drawImage(canvas, 0, 0, CANVAS_W, CANVAS_H);
      }
    } catch (_err) {
      // Skip snapshot in non-DOM contexts
    }
  }

  function render() {
    if (
      !ctx ||
      !script ||
      typeof ctx.translate !== 'function' ||
      typeof ctx.measureText !== 'function'
    ) {
      return;
    }
    ctx.save();
    if (canvas && (canvas.width !== CANVAS_W || canvas.height !== CANVAS_H)) {
      canvas.width = CANVAS_W;
      canvas.height = CANVAS_H;
    }

    const { scene, sceneIndex, sceneTime } = locateSceneAt(currentTime);
    if (!scene) {
      ctx.restore();
      return;
    }

    if (lastRenderedSceneIndex !== -1 && sceneIndex !== lastRenderedSceneIndex) {
      captureSnapshotForDissolve();
      dissolveTimeLeft = 0.42;
    }
    lastRenderedSceneIndex = sceneIndex;

    drawSceneBackdrop(ctx, scene.setKind, sceneTime, currentTime, theme);

    const activeBeatWrap = getActiveBeat(scene, sceneTime);
    const activeBeat = activeBeatWrap?.beat || null;
    // Continuous motion across ~96% of every scene so characters never freeze prematurely
    const moveT = smoothstep(sceneTime / Math.max(0.8, scene.duration * 0.96));

    // Render all moving / acting characters continuously
    let speakingActorPos = null;
    for (const actor of scene.actors) {
      const curX = lerp(actor.fromX, actor.toX, moveT);
      const curY = lerp(actor.fromY, actor.toY, moveT);
      const isWalking = Math.abs(actor.toX - actor.fromX) > 6 && moveT < 0.98 && !finished;
      const isSpeakingHere = activeBeat && activeBeat.actorId === actor.id;

      const resolvedState = {
        ...actor,
        x: curX,
        y: curY,
        walking: isWalking,
        talking: Boolean(isSpeakingHere && playing && !finished),
        mood: isSpeakingHere && activeBeat.mood ? activeBeat.mood : actor.mood || 'normal',
        prop: isSpeakingHere && activeBeat.prop ? activeBeat.prop : actor.prop || null,
      };
      drawActor(ctx, resolvedState, currentTime);

      if (isSpeakingHere) {
        speakingActorPos = { x: curX, y: curY - 54, label: actor.label || '' };
      }
    }

    // Draw active comic speech bubble floating above speaker
    if (activeBeat && speakingActorPos) {
      drawSpeechBubble(
        ctx,
        speakingActorPos.x,
        speakingActorPos.y,
        activeBeat.bubble,
        theme.accent || '#facc15',
        speakingActorPos.label
      );
    }

    // Continuous smooth cross-dissolve blend from outgoing scene instead of dark blink
    if (dissolveTimeLeft > 0 && dissolveCanvas && typeof ctx.drawImage === 'function') {
      const blendAlpha = clamp(dissolveTimeLeft / 0.42, 0, 1);
      ctx.save();
      ctx.globalAlpha = blendAlpha * blendAlpha;
      ctx.drawImage(dissolveCanvas, 0, 0);
      ctx.restore();
    } else if (currentTime < 0.28) {
      const openAlpha = 1 - currentTime / 0.28;
      ctx.fillStyle = `rgba(12, 10, 4, ${(openAlpha * 0.6).toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // Subtle cinema letterbox bars & scene badge
    ctx.fillStyle = 'rgba(12, 10, 4, 0.86)';
    ctx.fillRect(0, 0, CANVAS_W, 18);
    ctx.fillRect(0, CANVAS_H - 18, CANVAS_W, 18);

    ctx.fillStyle = 'rgba(20, 16, 6, 0.8)';
    drawRoundedRect(ctx, 14, 24, 198, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `SCENE ${sceneIndex + 1}/${script.scenes.length}: ${scene.title.toUpperCase()}`,
      24,
      39
    );

    ctx.restore();
  }

  return {
    start(levelCfg, chefDesignation = 'Chef Guest') {
      cancelSpeech(false);
      script = buildChapterCutscene(levelCfg, chefDesignation);
      theme = levelCfg?.levelTheme || {};
      totalDuration = script.scenes.reduce((sum, s) => sum + s.duration, 0);
      currentTime = 0;
      active = true;
      playing = true;
      finished = false;
      lastBeatKey = null;
      lastAudioSyllableBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      didScheduleEndingFade = false;
      audio?.playSceneTransition?.();
      const loc = locateSceneAt(0);
      triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, 0);
      render();
      emitState();
      return script;
    },

    update(dt) {
      if (!active || !script) return;
      const safeDt = Math.max(0, dt);
      if (dissolveTimeLeft > 0) {
        dissolveTimeLeft = Math.max(0, dissolveTimeLeft - safeDt);
      }
      if (playing && !finished) {
        currentTime = Math.min(totalDuration, currentTime + safeDt);
        const loc = locateSceneAt(currentTime);
        triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, loc.sceneTime);
        if (!didScheduleEndingFade && totalDuration > 0.7 && currentTime >= totalDuration - 0.65) {
          didScheduleEndingFade = true;
          audio?.fadeCutsceneVoiceOut?.(0.6);
        }
        if (currentTime >= totalDuration) {
          playing = false;
          finished = true;
          audio?.fadeCutsceneVoiceOut?.(0.4);
          if (typeof onComplete === 'function') {
            onComplete();
          }
        }
        emitState();
      }
      render();
    },

    render,

    togglePlayPause() {
      if (!active || !script) return false;
      if (finished) {
        this.replay();
        return true;
      }
      playing = !playing;
      if (!playing) {
        cancelSpeech(true);
      } else {
        audio?.fadeCutsceneVoiceIn?.(0.38);
        const loc = locateSceneAt(currentTime);
        lastBeatKey = null;
        triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, loc.sceneTime);
      }
      render();
      emitState();
      return playing;
    },

    replay() {
      if (!active || !script) return;
      cancelSpeech(false);
      currentTime = 0;
      playing = true;
      finished = false;
      lastBeatKey = null;
      lastAudioSyllableBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      didScheduleEndingFade = false;
      audio?.playSceneTransition?.();
      const loc = locateSceneAt(0);
      triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, 0);
      render();
      emitState();
    },

    seekRatio(ratio) {
      if (!active || !script || totalDuration <= 0) return;
      cancelSpeech(true);
      currentTime = clamp(ratio, 0, 1) * totalDuration;
      finished = currentTime >= totalDuration;
      if (finished) playing = false;
      didScheduleEndingFade = finished;
      lastBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      const loc = locateSceneAt(currentTime);
      triggerBeatAudioIfNew(loc.sceneIndex, loc.scene, loc.sceneTime);
      render();
      emitState();
    },

    setVoiceEnabled(next) {
      voiceEnabled = Boolean(next);
      if (!voiceEnabled) {
        cancelSpeech(true);
      } else if (active && playing) {
        audio?.fadeCutsceneVoiceIn?.(0.38);
      }
      emitState();
      return voiceEnabled;
    },

    isVoiceEnabled: () => voiceEnabled,

    stop() {
      cancelSpeech(true);
      active = false;
      playing = false;
      finished = false;
      lastBeatKey = null;
      lastRenderedSceneIndex = -1;
      dissolveTimeLeft = 0;
      emitState();
    },

    getPlaybackState,
  };
}
