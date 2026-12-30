function getActiveSpecialSetVariant(playerObj) {
  let eq = (playerObj && playerObj.equipped) ? playerObj.equipped : null;
  if (!eq && typeof isUserLoggedIn === 'function' && isUserLoggedIn() && authState.profile) {
    if (!playerObj || !playerObj.peerId || playerObj.peerId === authState.user.uid) {
      const p = authState.profile;
      const e = p.equipped || {};
      const v = p.specialVariants || {};
      const gv = (k) => (k && k.endsWith('__special')) ? (v[k.split('__').at(0)] || '') : '';
      eq = {
        diceVariant: gv(e.diceSkin),
        fxVariant: gv(e.nickEffect || e.nickBg),
        emVariant: gv(e.nickEmoji)
      };
    }
  }
  if (!eq) return '';
  const d = eq.diceVariant || '';
  const f = eq.fxVariant || '';
  const e = eq.emVariant || '';
  if (d && d === f && f === e) return d;
  return '';
}

const setBonusFx = {
  waves: Array.of(),
  lastCapsuleKey: ''
};

function drawSetHoldCapsuleCanvas(ctx, w, h, variant, t) {
  ctx.clearRect(0, 0, w, h);
  const pad = 10;
  const rad = 26;
  const rw = w - pad * 2;
  const rh = h - pad * 2;

  ctx.beginPath();
  ctx.moveTo(pad + rad, pad);
  ctx.lineTo(pad + rw - rad, pad);
  ctx.quadraticCurveTo(pad + rw, pad, pad + rw, pad + rad);
  ctx.lineTo(pad + rw, pad + rh - rad);
  ctx.quadraticCurveTo(pad + rw, pad + rh, pad + rw - rad, pad + rh);
  ctx.lineTo(pad + rad, pad + rh);
  ctx.quadraticCurveTo(pad, pad + rh, pad, pad + rh - rad);
  ctx.lineTo(pad, pad + rad);
  ctx.quadraticCurveTo(pad, pad, pad + rad, pad);
  ctx.closePath();

  if (variant === 'shadow') {
    ctx.fillStyle = 'rgba(147, 51, 234, 0.42)';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.96)';
    ctx.stroke();
  } else if (variant === 'gold') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    g.addColorStop(0.5, 'rgba(250, 204, 21, 0.55)');
    g.addColorStop(1, 'rgba(254, 249, 195, 0.68)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const gleam = ((t * 180) % (w + 160)) - 80;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.moveTo(gleam, 0);
    ctx.lineTo(gleam + 34, 0);
    ctx.lineTo(gleam - 24, h);
    ctx.lineTo(gleam - 58, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#FEF9C3';
    ctx.stroke();
  } else if (variant === 'rainbow') {
    const hue = Math.floor((t * 140) % 360);
    const rg = ctx.createLinearGradient(0, 0, w, 0);
    rg.addColorStop(0, 'hsla(' + hue + ', 95%, 60%, 0.45)');
    rg.addColorStop(0.5, 'hsla(' + ((hue + 120) % 360) + ', 95%, 60%, 0.45)');
    rg.addColorStop(1, 'hsla(' + ((hue + 240) % 360) + ', 95%, 60%, 0.45)');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'hsl(' + ((hue + 60) % 360) + ', 95%, 68%)';
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.stroke();
  }
}
function updateSetBonusHoldCapsules(variant, sec) {
  if (!scene3d.holdSlots || !scene3d.holdSlots.length) return;
  scene3d.holdSlots.forEach(slot => {
    if (!slot.mesh.visible) return;
    if (!slot.mesh.userData.sbCanvas) {
      const w = slot.len * 128;
      const cvs = document.createElement('canvas');
      cvs.width = w;
      cvs.height = 128;
      slot.mesh.userData.sbCanvas = cvs;
      slot.mesh.userData.sbCtx = cvs.getContext('2d');
      slot.mesh.material.map = new THREE.CanvasTexture(cvs);
      slot.mesh.material.map.anisotropy = 4;
      slot.mesh.material.needsUpdate = true;
    }
    const key = variant + '_' + (variant === 'gold' || variant === 'rainbow' ? Math.floor(sec * 30) : 0);
    if (slot.mesh.userData.lastRenderKey !== key) {
      slot.mesh.userData.lastRenderKey = key;
      drawSetHoldCapsuleCanvas(slot.mesh.userData.sbCtx, slot.mesh.userData.sbCanvas.width, 128, variant, sec);
      slot.mesh.material.map.needsUpdate = true;
    }
  });
}

function spawnSetLandingEffect(x, z, variant) {
  if (!scene3d.scene || !variant) return;
  if (variant === 'shadow') {
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const spd = 1.6 + Math.random() * 1.8;
      const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x9333ea : 0x581c87, transparent: true, opacity: 0.95 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, 0.15, z);
      scene3d.scene.add(m);
      setBonusFx.waves.push({
        type: 'shard', mesh: m, t: 0, dur: 0.55,
        vx: Math.cos(ang) * spd, vy: 2.2 + Math.random() * 1.6, vz: Math.sin(ang) * spd
      });
    }
  } else if (variant === 'gold') {
    const geo = new THREE.RingGeometry(0.25, 0.55, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 0.02, z);
    scene3d.scene.add(m);
    setBonusFx.waves.push({ type: 'aura', mesh: m, t: 0, dur: 0.75 });
  } else if (variant === 'rainbow') {
    const cols = Array.of(0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xec4899);
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6;
      const geo = new THREE.ConeGeometry(0.14, 0.65, 4);
      const mat = new THREE.MeshBasicMaterial({ color: cols.at(i), transparent: true, opacity: 0.95 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, 0.25, z);
      m.rotation.set(Math.sin(ang) * 0.75, 0, -Math.cos(ang) * 0.75);
      scene3d.scene.add(m);
      setBonusFx.waves.push({
        type: 'spike', mesh: m, t: 0, dur: 0.6,
        vx: Math.cos(ang) * 2.4, vy: 2.8, vz: Math.sin(ang) * 2.4
      });
    }
  }
}

function tickSetBonusEffects(dt, sec) {
  const activePlayer = state.players.at(state.currentPlayerIndex);
  const variant = getActiveSpecialSetVariant(activePlayer);
  updateSetBonusHoldCapsules(variant, sec);

  for (let i = setBonusFx.waves.length - 1; i >= 0; i--) {
    const w = setBonusFx.waves.at(i);
    w.t += dt / w.dur;
    if (w.t >= 1) {
      scene3d.scene.remove(w.mesh);
      w.mesh.geometry.dispose();
      w.mesh.material.dispose();
      setBonusFx.waves.splice(i, 1);
      continue;
    }
    const rem = 1 - w.t;
    w.mesh.material.opacity = rem;
    if (w.type === 'aura') {
      const sc = 1 + w.t * 3.4;
      w.mesh.scale.set(sc, sc, 1);
    } else if (w.type === 'shard') {
      w.mesh.position.x += w.vx * dt;
      w.mesh.position.y += w.vy * dt;
      w.mesh.position.z += w.vz * dt;
      w.vy -= 7.5 * dt;
      w.mesh.rotation.x += 6 * dt;
      w.mesh.rotation.y += 6 * dt;
    } else if (w.type === 'spike') {
      w.mesh.position.x += w.vx * dt;
      w.mesh.position.y += w.vy * dt;
      w.mesh.position.z += w.vz * dt;
      const sc = 1 + w.t * 0.8;
      w.mesh.scale.set(sc, sc, sc);
    }
  }
}
