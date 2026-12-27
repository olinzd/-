const ANIMATED_SKINS = new Set([
  'dice_crystal', 'dice_flame', 'dice_spark', 'dice_smoke', 'dice_gamecore'
]);

const PIP_COORDS_256 = Array.of(
  Array.of(64, 64), Array.of(128, 64), Array.of(192, 64),
  Array.of(64, 128), Array.of(128, 128), Array.of(192, 128),
  Array.of(64, 192), Array.of(128, 192), Array.of(192, 192)
);

function pseudoRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawSkinBaseLayer(ctx, S, faceNum, baseSkin, themeName, t) {
  const isDark = themeName === 'dark';

  if (baseSkin === 'dice_diy') {
    const g = ctx.createLinearGradient(0, 0, S, S * 0.4);
    g.addColorStop(0, '#D49A6A');
    g.addColorStop(0.5, '#C0824F');
    g.addColorStop(1, '#A96B38');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(92, 48, 18, 0.24)';
    ctx.lineWidth = 3;
    for (let y = 10; y < S; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(S * 0.33, y + Math.sin(y * 0.08 + faceNum) * 8, S * 0.66, y - 6, S, y + 3);
      ctx.stroke();
    }
    return { pipColor: '#3E1F09', borderColor: '#784421', pipRadius: 21 };
  }

  if (baseSkin === 'dice_puzzle') {
    const map = {
      1: ['#D9383A', '#F8FAFC'],
      2: ['#2563EB', '#F8FAFC'],
      3: ['#EAB308', '#1E293B'],
      4: ['#16A34A', '#F8FAFC'],
      5: ['#EA580C', '#F8FAFC'],
      6: ['#F1F5F9', '#1E293B']
    };
    const pair = map[faceNum] || map[1];
    ctx.fillStyle = pair[0];
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(14, 14, S - 28, (S - 28) * 0.42);
    return { pipColor: pair[1], borderColor: '#111827', pipRadius: 22 };
  }

  if (baseSkin === 'dice_origami') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 18; i++) {
      const x1 = pseudoRand(faceNum * 31 + i) * S;
      const y1 = pseudoRand(faceNum * 47 + i) * S;
      const x2 = pseudoRand(faceNum * 71 + i) * S;
      const y2 = pseudoRand(faceNum * 89 + i) * S;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(71,85,105,0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(51,65,85,0.45)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(S, S);
    ctx.moveTo(S, 0);
    ctx.lineTo(0, S);
    ctx.stroke();
    ctx.setLineDash([]);
    return { pipColor: '#1D4ED8', borderColor: '#64748B', pipRadius: 20, penStyle: true };
  }

  if (baseSkin === 'dice_plush') {
    ctx.fillStyle = '#F472B6';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = pseudoRand(i * 3 + faceNum) * S;
      const y = pseudoRand(i * 7 + faceNum) * S;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,228,230,0.45)' : 'rgba(157,23,77,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 4, y - 5);
      ctx.stroke();
    }
    return { pipColor: '#FFF1F2', borderColor: '#9D174D', pipRadius: 22 };
  }

  if (baseSkin === 'dice_darkness') {
    ctx.fillStyle = '#181B24';
    ctx.fillRect(0, 0, S, S);
    return { pipColor: '#050608', borderColor: '#333A4D', pipRadius: 23, pipRing: '#2A3040' };
  }

  if (baseSkin === 'dice_alloy') {
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#94A3B8');
    g.addColorStop(0.5, '#CBD5E1');
    g.addColorStop(1, '#64748B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const x = pseudoRand(faceNum * 13 + i) * S;
      const y = pseudoRand(faceNum * 29 + i) * S;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 26, y + 9);
      ctx.stroke();
    }
    return { pipColor: '#0F172A', borderColor: '#475569', pipRadius: 21 };
  }

  if (baseSkin === 'dice_vice') {
    const isEven = faceNum % 2 === 0;
    ctx.fillStyle = isEven ? '#EC4899' : '#06B6D4';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let r = 24; r < 150; r += 16) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    return { pipColor: isEven ? '#22D3EE' : '#F472B6', borderColor: '#FFFFFF', pipRadius: 22 };
  }

  if (baseSkin === 'dice_dragster') {
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#991B1B');
    g.addColorStop(0.35, '#EF4444');
    g.addColorStop(0.5, '#FCA5A5');
    g.addColorStop(0.7, '#DC2626');
    g.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    return { pipColor: '#FFFFFF', borderColor: '#FECACA', pipRadius: 22 };
  }

  ctx.fillStyle = isDark ? '#262C3D' : '#FFFFFF';
  ctx.fillRect(0, 0, S, S);
  return { pipColor: isDark ? '#F8FAFF' : '#1B1A2E', borderColor: isDark ? '#3F4863' : '#CFCBE6', pipRadius: 22 };
}
function drawHighTierSkinLayer(ctx, S, faceNum, baseSkin, themeName, t) {
  if (baseSkin === 'dice_ice') {
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, 'rgba(186, 230, 253, 0.88)');
    g.addColorStop(0.5, 'rgba(56, 189, 248, 0.72)');
    g.addColorStop(1, 'rgba(224, 242, 254, 0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(pseudoRand(i + faceNum) * S, pseudoRand(i * 3 + faceNum) * S);
      ctx.lineTo(pseudoRand(i * 5 + faceNum) * S, pseudoRand(i * 7 + faceNum) * S);
      ctx.stroke();
    }
    return { pipColor: '#0369A1', borderColor: '#E0F2FE', pipRadius: 21 };
  }

  if (baseSkin === 'dice_crystal') {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.fillRect(0, 0, S, S);
    const edgeG = ctx.createLinearGradient(0, 0, S, S);
    edgeG.addColorStop(0, 'rgba(236, 72, 153, 0.45)');
    edgeG.addColorStop(0.35, 'rgba(56, 189, 248, 0.45)');
    edgeG.addColorStop(0.7, 'rgba(168, 85, 247, 0.45)');
    edgeG.addColorStop(1, 'rgba(250, 204, 21, 0.45)');
    ctx.strokeStyle = edgeG;
    ctx.lineWidth = 26;
    ctx.strokeRect(13, 13, S - 26, S - 26);

    const sweep = ((t * 140) % (S * 2)) - S * 0.5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.moveTo(sweep, 0);
    ctx.lineTo(sweep + 42, 0);
    ctx.lineTo(sweep - 38, S);
    ctx.lineTo(sweep - 80, S);
    ctx.closePath();
    ctx.fill();
    return { pipColor: '#1E1B4B', borderColor: '#F5D0FE', pipRadius: 21 };
  }

  if (baseSkin === 'dice_flame') {
    const g = ctx.createLinearGradient(0, S, 0, 0);
    g.addColorStop(0, '#7F1D1D');
    g.addColorStop(0.45, '#EA580C');
    g.addColorStop(0.8, '#FACC15');
    g.addColorStop(1, '#FEF08A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.5) * (S / 9);
      const h = 70 + Math.sin(t * 7 + i * 1.4 + faceNum) * 34;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.42)';
      ctx.beginPath();
      ctx.moveTo(x - 18, S);
      ctx.quadraticCurveTo(x + Math.cos(t * 6 + i) * 14, S - h, x + 18, S);
      ctx.fill();
    }
    return { pipColor: '#FEF9C3', borderColor: '#F97316', pipRadius: 21 };
  }

  if (baseSkin === 'dice_spark') {
    ctx.fillStyle = '#070B16';
    ctx.fillRect(0, 0, S, S);
    for (let b = 0; b < 3; b++) {
      let x = 20 + pseudoRand(Math.floor(t * 10) + b * 11 + faceNum) * (S - 40);
      let y = 10;
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const pts = [[x, y]];
      while (y < S - 15) {
        y += 32;
        x += (pseudoRand(y + Math.floor(t * 14) + b) - 0.5) * 54;
        pts.push([x, y]);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#EFF6FF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      pts.forEach(([px, py], idx) => idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
      ctx.stroke();
    }
    return { pipColor: '#93C5FD', borderColor: '#3B82F6', pipRadius: 21 };
  }

  if (baseSkin === 'dice_neon') {
    ctx.fillStyle = '#020305';
    ctx.fillRect(0, 0, S, S);
    ctx.shadowColor = '#FEF08A';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = '#FEF9C3';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, S - 24, S - 24);
    ctx.shadowBlur = 0;
    return { pipColor: '#FEF9C3', borderColor: '#FEF08A', pipRadius: 21, neonGlow: '#FEF08A' };
  }

  if (baseSkin === 'dice_smoke') {
    ctx.fillStyle = '#181C24';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) {
      const cx = (S * 0.2) + ((i * 37 + t * 28) % (S * 0.7));
      const cy = S - ((i * 41 + t * 45) % S);
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
      rg.addColorStop(0, 'rgba(148, 163, 184, 0.34)');
      rg.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.fill();
    }
    return { pipColor: '#E2E8F0', borderColor: '#64748B', pipRadius: 21 };
  }

  if (baseSkin === 'dice_gamecore') {
    ctx.fillStyle = '#041224';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    for (let y = 0; y < S; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    for (let g = 0; g < 5; g++) {
      const gy = (pseudoRand(Math.floor(t * 8) + g * 19 + faceNum) * S);
      const gx = (pseudoRand(Math.floor(t * 6) + g * 23) * (S - 80));
      ctx.fillStyle = g % 2 === 0 ? 'rgba(34, 211, 238, 0.65)' : 'rgba(125, 211, 252, 0.5)';
      ctx.fillRect(gx, gy, 74, 8);
    }
    return { pipColor: '#A5F3FC', borderColor: '#22D3EE', pipRadius: 21 };
  }

  if (baseSkin === 'dice_concrete') {
    ctx.fillStyle = '#27272A';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 380; i++) {
      const x = pseudoRand(i * 11 + faceNum) * S;
      const y = pseudoRand(i * 17 + faceNum) * S;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.28)';
      ctx.fillRect(x, y, 3, 3);
    }
    const wet = ctx.createRadialGradient(90, 95, 10, 110, 110, 105);
    wet.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    wet.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = wet;
    ctx.fillRect(0, 0, S, S);
    return { pipColor: '#E4E4E7', borderColor: '#52525B', pipRadius: 21 };
  }

  if (baseSkin === 'dice_python') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.2;
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        const cx = col * 32 + (row % 2 ? 16 : 0);
        const cy = row * 28;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 14);
        ctx.lineTo(cx + 16, cy);
        ctx.lineTo(cx, cy + 14);
        ctx.lineTo(cx - 16, cy);
        ctx.closePath();
        ctx.stroke();
      }
    }
    return { pipColor: '#DC2626', borderColor: '#94A3B8', pipRadius: 21 };
  }

  return drawSkinBaseLayer(ctx, S, faceNum, baseSkin, themeName, t);
}
function applySpecialOverlayAndPips(ctx, S, faceNum, spec, meta, t) {
  const k = S / 256;
  let pipColor = meta.pipColor;
  let borderColor = meta.borderColor;

  if (spec === 'gold') {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    const gg = ctx.createLinearGradient(0, 0, S, S);
    gg.addColorStop(0, '#FDE047');
    gg.addColorStop(0.5, '#F59E0B');
    gg.addColorStop(1, '#FEF08A');
    ctx.fillStyle = gg;
    ctx.fillRect(0, 0, S, S);
    ctx.restore();

    const gleam = ((t * 110 * k) % (S * 2)) - S * 0.5;
    ctx.fillStyle = 'rgba(254, 249, 195, 0.45)';
    ctx.beginPath();
    ctx.moveTo(gleam, 0);
    ctx.lineTo(gleam + 28 * k, 0);
    ctx.lineTo(gleam - 28 * k, S);
    ctx.lineTo(gleam - 56 * k, S);
    ctx.closePath();
    ctx.fill();
    borderColor = '#FACC15';
  } else if (spec === 'shadow') {
    ctx.fillStyle = 'rgba(5, 3, 12, 0.76)';
    ctx.fillRect(0, 0, S, S);
    pipColor = '#F5D0FE';
    borderColor = '#581C87';
    ctx.shadowColor = '#6B21A8';
    ctx.shadowBlur = 18 * k;
  } else if (spec === 'rainbow') {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    const hue = Math.floor((t * 90) % 360);
    const rg = ctx.createLinearGradient(0, 0, S, S);
    rg.addColorStop(0, 'hsl(' + hue + ', 95%, 60%)');
    rg.addColorStop(0.5, 'hsl(' + ((hue + 120) % 360) + ', 95%, 60%)');
    rg.addColorStop(1, 'hsl(' + ((hue + 240) % 360) + ', 95%, 60%)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, S, S);
    ctx.restore();
    borderColor = 'hsl(' + hue + ', 95%, 65%)';
    ctx.shadowColor = borderColor;
    ctx.shadowBlur = 14 * k;
  }

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = Math.max(4, 14 * k);
  const halfB = ctx.lineWidth / 2;
  ctx.strokeRect(halfB, halfB, S - ctx.lineWidth, S - ctx.lineWidth);
  ctx.shadowBlur = 0;

  const active = PIP_MAP[faceNum] || [];
  active.forEach(idx => {
    const rawPt = PIP_COORDS_256.at(idx);
    const cx = rawPt.at(0) * k;
    const cy = rawPt.at(1) * k;
    const rad = meta.pipRadius * k;

    if (meta.pipRing) {
      ctx.fillStyle = meta.pipRing;
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 2.5 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    if (meta.neonGlow || spec === 'shadow') {
      ctx.shadowColor = spec === 'shadow' ? '#A855F7' : meta.neonGlow;
      ctx.shadowBlur = 14 * k;
    }
    ctx.fillStyle = pipColor;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

function renderSkinFrame(cvs, faceNum, baseSkin, spec, themeName, t) {
  const S = cvs.width;
  const ctx = cvs.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const meta = drawHighTierSkinLayer(ctx, S, faceNum, baseSkin, themeName, t);
  applySpecialOverlayAndPips(ctx, S, faceNum, spec, meta, t);
}

function buildCustomSkinTexture(faceNum, skinKey, themeName) {
  const parts = String(skinKey || 'classic').split('__');
  const baseSkin = parts.at(0);
  const spec = parts.at(1) || '';

  const cvs = document.createElement('canvas');
  cvs.width = 256;
  cvs.height = 256;
  renderSkinFrame(cvs, faceNum, baseSkin, spec, themeName, 0);

  const tex = new THREE.CanvasTexture(cvs);
  tex.anisotropy = 4;
  tex.userData = {
    isAnimated: ANIMATED_SKINS.has(baseSkin) || spec === 'gold' || spec === 'rainbow',
    updateFrame: (t) => {
      renderSkinFrame(cvs, faceNum, baseSkin, spec, themeName, t);
      tex.needsUpdate = true;
    }
  };
  return tex;
}

function attachCanvasSkins(rootEl = document) {
  const canvases = rootEl.querySelectorAll('canvas.skin-2d-canvas');
  if (!canvases.length) return;
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const nowSec = performance.now() * 0.001;
  canvases.forEach(cvs => {
    const skin = cvs.dataset.skin || 'classic';
    const spec = cvs.dataset.spec || '';
    const face = Number(cvs.dataset.face) || 5;
    renderSkinFrame(cvs, face, skin, spec, theme, nowSec);
  });
}

(function start2DSkinAnimator() {
  function tick(now) {
    requestAnimationFrame(tick);
    const canvases = document.querySelectorAll('canvas.skin-2d-canvas[data-anim="1"]');
    if (!canvases.length) return;
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    const sec = now * 0.001;
    canvases.forEach(cvs => {
      renderSkinFrame(cvs, Number(cvs.dataset.face) || 5, cvs.dataset.skin, cvs.dataset.spec || '', theme, sec);
    });
  }
  requestAnimationFrame(tick);
})();

