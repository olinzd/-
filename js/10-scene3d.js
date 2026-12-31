const scene3d = {
  ready: false,
  renderer: null,
  scene: null,
  camera: null,
  hostEl: null,
  isMobileMode: false,
  tableMeshes: Array.of(),
  diceMeshes: Array.of(),
  holdSlots: Array.of(),
  diceAnim: Array.of(),
  diceScatter: Array.of(
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 }
  ),
  hoveredDieIndex: -1,
  camIndex: 0,
  camTimer: 0,
  zoomScale: 1.0,
  targetZoomScale: 1.0,
  pinchStartDist: 0,
  pinchStartZoom: 1.0,
  lastTime: 0,
  raycaster: null,
  pointer: null,
  textureCache: new Map(),
  specialGlowTextures: {}
};

const TABLE_PALETTES = {
  dark: { bg: 0x11141d, board: 0x1b202e, rim: 0x2a3246, accent: 0x3b496b },
  light: { bg: 0xdedcf0, board: 0xcbc7e6, rim: 0xb1abd4, accent: 0x8e86bf }
};

const RETRO_CAMERAS = Array.of(
  { type: 'static', pos: Array.of(0, 7.6, 5.4), look: Array.of(0, 0, 0.2) },
  { type: 'pan', from: Array.of(-4.5, 6.2, 5.8), to: Array.of(4.5, 6.2, 5.8), look: Array.of(0, 0, 0) },
  { type: 'orbit', radius: 7.4, height: 5.6, speed: 0.24 },
  { type: 'pan', from: Array.of(0, 9.2, 1.6), to: Array.of(0, 6.8, 6.4), look: Array.of(0, 0, 0) },
  { type: 'static', pos: Array.of(4.8, 5.4, 4.8), look: Array.of(-0.2, 0, -0.2) }
);

const FACE_EULERS = {
  1: Array.of(0, 0, Math.PI / 2),
  2: Array.of(0, 0, -Math.PI / 2),
  3: Array.of(0, 0, 0),
  4: Array.of(Math.PI, 0, 0),
  5: Array.of(-Math.PI / 2, 0, 0),
  6: Array.of(Math.PI / 2, 0, 0)
};

function getTargetEulerWithYaw(faceNum, yawAngle) {
  const base = FACE_EULERS[faceNum] || Array.of(0, 0, 0);
  const qBase = new THREE.Quaternion().setFromEuler(new THREE.Euler(base.at(0), base.at(1), base.at(2), 'XYZ'));
  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawAngle);
  qYaw.multiply(qBase);
  const res = new THREE.Euler().setFromQuaternion(qYaw, 'XYZ');
  return Array.of(res.x, res.y, res.z);
}

function createHoldCapsuleTexture(spanCount) {
  const unitPx = 128;
  const w = spanCount * unitPx;
  const h = unitPx;
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext('2d');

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

  ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cvs);
  tex.anisotropy = 4;
  return tex;
}

function getSpecialGlowTexture(variant) {
  if (scene3d.specialGlowTextures[variant]) return scene3d.specialGlowTextures[variant];
  const S = 256;
  const cvs = document.createElement('canvas');
  cvs.width = S;
  cvs.height = S;
  const ctx = cvs.getContext('2d');
  const cx = S / 2;

  if (variant === 'rainbow') {
    const offsets = Array.of(
      { dx: -16, dy: -14, c1: 'rgba(236, 72, 153, 0.78)', c2: 'rgba(236, 72, 153, 0)' },
      { dx: 16, dy: -12, c1: 'rgba(56, 189, 248, 0.78)', c2: 'rgba(56, 189, 248, 0)' },
      { dx: 0, dy: 18, c1: 'rgba(250, 204, 21, 0.78)', c2: 'rgba(250, 204, 21, 0)' }
    );
    offsets.forEach(o => {
      const g = ctx.createRadialGradient(cx + o.dx, cx + o.dy, 20, cx + o.dx, cx + o.dy, 114);
      g.addColorStop(0, o.c1);
      g.addColorStop(1, o.c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
    });
  } else {
    const g = ctx.createRadialGradient(cx, cx, 28, cx, cx, 124);
    if (variant === 'gold') {
      g.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      g.addColorStop(0.55, 'rgba(250, 204, 21, 0.42)');
      g.addColorStop(1, 'rgba(250, 204, 21, 0)');
    } else {
      g.addColorStop(0, 'rgba(168, 85, 247, 0.92)');
      g.addColorStop(0.55, 'rgba(107, 33, 168, 0.52)');
      g.addColorStop(1, 'rgba(88, 28, 135, 0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }

  const tex = new THREE.CanvasTexture(cvs);
  scene3d.specialGlowTextures[variant] = tex;
  return tex;
}

function drawClassicFaceCanvas(faceNum, skinId, themeName) {
  const size = 256;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d');

  const isDark = themeName === 'dark';
  const bg = isDark ? '#262c3d' : '#ffffff';
  const pip = isDark ? '#f8faff' : '#1b1a2e';
  const border = isDark ? '#3f4863' : '#cfcbe6';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);

  const coords = Array.of(
    Array.of(64, 64), Array.of(128, 64), Array.of(192, 64),
    Array.of(64, 128), Array.of(128, 128), Array.of(192, 128),
    Array.of(64, 192), Array.of(128, 192), Array.of(192, 192)
  );
  const active = PIP_MAP[faceNum] || Array.of();
  ctx.fillStyle = pip;
  active.forEach(idx => {
    const pt = coords.at(idx);
    ctx.beginPath();
    ctx.arc(pt.at(0), pt.at(1), 22, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(cvs);
  tex.anisotropy = 4;
  return tex;
}

function buildCubeMaterials(skinId, themeName) {
  const order = Array.of(1, 2, 3, 4, 5, 6);
  return order.map(faceNum => {
    const key = themeName + '_' + skinId + '_' + faceNum;
    let tex = scene3d.textureCache.get(key);
    if (!tex) {
      tex = (typeof buildCustomSkinTexture === 'function')
        ? buildCustomSkinTexture(faceNum, skinId, themeName)
        : drawClassicFaceCanvas(faceNum, skinId, themeName);
      scene3d.textureCache.set(key, tex);
    }
    return new THREE.MeshBasicMaterial({ map: tex });
  });
}

function getDiceLayoutPositions(count) {
  if (count === 4) return Array.of(-2.025, -0.675, 0.675, 2.025);
  if (count === 6) return Array.of(-3.1, -1.86, -0.62, 0.62, 1.86, 3.1);
  return Array.of(-2.7, -1.35, 0, 1.35, 2.7);
}

function getTouchPairDist(t1, t2) {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

function initScene3D() {
  if (scene3d.ready || typeof THREE === 'undefined') return;
  scene3d.scene = new THREE.Scene();
  scene3d.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  scene3d.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  scene3d.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene3d.raycaster = new THREE.Raycaster();
  scene3d.pointer = new THREE.Vector2();

  const boardGeo = new THREE.CylinderGeometry(5.6, 5.9, 0.35, 8);
  const rimGeo = new THREE.CylinderGeometry(6.15, 6.35, 0.45, 8);
  const inlayGeo = new THREE.RingGeometry(2.6, 4.6, 8);
  inlayGeo.rotateX(-Math.PI / 2);

  const boardMesh = new THREE.Mesh(boardGeo, new THREE.MeshBasicMaterial({ color: 0x1b202e }));
  boardMesh.position.y = -0.22;
  const rimMesh = new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: 0x2a3246 }));
  rimMesh.position.y = -0.32;
  const inlayMesh = new THREE.Mesh(inlayGeo, new THREE.MeshBasicMaterial({ color: 0x3b496b, side: THREE.DoubleSide }));
  inlayMesh.position.y = -0.03;

  scene3d.scene.add(rimMesh, boardMesh, inlayMesh);
  scene3d.tableMeshes = Array.of(boardMesh, rimMesh, inlayMesh);

  const positions = getDiceLayoutPositions(5);
  const stepX = 1.35;

  scene3d.holdSlots = Array.of();
  for (let len = 1; len <= 6; len++) {
    const tex = createHoldCapsuleTexture(len);
    const w = 1.26 + (len - 1) * stepX;
    const geo = new THREE.PlaneGeometry(w, 1.38);
    geo.rotateX(-Math.PI / 2);
    for (let start = 0; start <= 6 - len; start++) {
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false });
      const plane = new THREE.Mesh(geo, mat);
      plane.position.set(0, 0.012, 0.25);
      plane.visible = false;
      scene3d.scene.add(plane);
      scene3d.holdSlots.push({ start, end: start + len - 1, len, mesh: plane });
    }
  }

  const boxGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
  const hintShellGeo = new THREE.BoxGeometry(1.085, 1.085, 1.085);
  const hintEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.09, 1.09, 1.09));
  const specAuraGeo = new THREE.PlaneGeometry(1.48, 1.48);
  specAuraGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < 6; i++) {
    const px = i < 5 ? positions.at(i) : 3.1;
    const mesh = new THREE.Mesh(boxGeo, buildCubeMaterials('classic', 'dark'));
    mesh.position.set(px, 0.54, 0.25);
    mesh.userData.dieIndex = i;
    mesh.visible = i < 5;

    const hintShellMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0, depthWrite: false });
    const hintShell = new THREE.Mesh(hintShellGeo, hintShellMat);
    const hintEdgesMat = new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0 });
    const hintEdges = new THREE.LineSegments(hintEdgesGeo, hintEdgesMat);
    mesh.add(hintShell, hintEdges);

    const specAuraMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const specAura = new THREE.Mesh(specAuraGeo, specAuraMat);
    specAura.position.set(px, 0.014, 0.25);
    specAura.visible = false;

    scene3d.scene.add(mesh, specAura);
    scene3d.diceMeshes.push({ mesh, hintShell, hintEdges, specAura, specVariant: '', baseX: px, baseZ: 0.25 });
    scene3d.diceAnim.push({
      active: false, t: 0,
      startRot: Array.of(0, 0, 0),
      targetRot: Array.of(0, 0, 0),
      spin: Array.of(0, 0, 0)
    });
  }

  const domEl = scene3d.renderer.domElement;

  domEl.addEventListener('pointerdown', (e) => {
    if (!scene3d.hostEl || !document.getElementById('screen-game')?.classList.contains('active')) return;
    if (scene3d.pinchStartDist > 0) return;
    const rect = domEl.getBoundingClientRect();
    scene3d.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    scene3d.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    scene3d.raycaster.setFromCamera(scene3d.pointer, scene3d.camera);
    const visibleMeshes = scene3d.diceMeshes.filter(d => d.mesh.visible).map(d => d.mesh);
    const hits = scene3d.raycaster.intersectObjects(visibleMeshes);
    if (hits.length > 0 && typeof toggleHold === 'function') {
      toggleHold(hits.at(0).object.userData.dieIndex);
    }
  });

  domEl.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || window.innerWidth <= 820) { scene3d.hoveredDieIndex = -1; return; }
    if (!scene3d.hostEl || !document.getElementById('screen-game')?.classList.contains('active')) { scene3d.hoveredDieIndex = -1; return; }
    const rect = domEl.getBoundingClientRect();
    scene3d.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    scene3d.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    scene3d.raycaster.setFromCamera(scene3d.pointer, scene3d.camera);
    const visibleMeshes = scene3d.diceMeshes.filter(d => d.mesh.visible).map(d => d.mesh);
    const hits = scene3d.raycaster.intersectObjects(visibleMeshes);
    const nextHover = hits.length > 0 ? hits.at(0).object.userData.dieIndex : -1;
    scene3d.hoveredDieIndex = nextHover;
    domEl.style.cursor = nextHover >= 0 ? 'pointer' : 'default';
  });

  domEl.addEventListener('pointerleave', () => {
    scene3d.hoveredDieIndex = -1;
    domEl.style.cursor = 'default';
  });

  domEl.addEventListener('wheel', (e) => {
    if (scene3d.isMobileMode || window.innerWidth <= 820) return;
    if (!document.getElementById('screen-game')?.classList.contains('active')) return;
    if (state.mode === 'physical') return;
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    scene3d.targetZoomScale = Math.max(0.5, Math.min(3.0, scene3d.targetZoomScale * factor));
  }, { passive: false });

  domEl.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      scene3d.pinchStartDist = getTouchPairDist(e.touches.item(0), e.touches.item(1));
      scene3d.pinchStartZoom = scene3d.targetZoomScale;
    }
  }, { passive: false });

  domEl.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && scene3d.pinchStartDist > 0) {
      e.preventDefault();
      const curDist = getTouchPairDist(e.touches.item(0), e.touches.item(1));
      const ratio = scene3d.pinchStartDist / Math.max(10, curDist);
      scene3d.targetZoomScale = Math.max(0.55, Math.min(2.6, scene3d.pinchStartZoom * ratio));
    }
  }, { passive: false });

  domEl.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) {
      scene3d.pinchStartDist = 0;
    }
  }, { passive: true });

  scene3d.ready = true;
  mountScene3DHost();
  requestAnimationFrame(loopScene3D);
}

function mountScene3DHost() {
  if (!scene3d.ready) return;
  const isMobile = window.innerWidth <= 820;
  const target = isMobile
    ? document.getElementById('dice-container')
    : document.getElementById('stage-3d-bg');
  if (!target) return;

  scene3d.isMobileMode = isMobile;
  if (scene3d.renderer.domElement.parentElement !== target) {
    target.innerHTML = '';
    target.appendChild(scene3d.renderer.domElement);
  }
  const w = target.clientWidth || (isMobile ? 320 : window.innerWidth);
  const h = target.clientHeight || (isMobile ? 195 : window.innerHeight);
  scene3d.renderer.setSize(w, h, false);
  scene3d.renderer.domElement.style.width = '100%';
  scene3d.renderer.domElement.style.height = '100%';
  scene3d.renderer.domElement.style.display = 'block';
  scene3d.camera.aspect = w / Math.max(1, h);

  if (!isMobile) {
    scene3d.camera.setViewOffset(w, h, Math.round(w * 0.21), 0, w, h);
  } else {
    scene3d.camera.clearViewOffset();
  }

  scene3d.camera.updateProjectionMatrix();
  scene3d.hostEl = target;
}

function syncScene3DTheme() {
  if (!scene3d.ready) return;
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const pal = TABLE_PALETTES[theme] || TABLE_PALETTES.dark;
  scene3d.scene.background = new THREE.Color(pal.bg);
  if (scene3d.tableMeshes.length === 3) {
    scene3d.tableMeshes.at(0).material.color.setHex(pal.board);
    scene3d.tableMeshes.at(1).material.color.setHex(pal.rim);
    scene3d.tableMeshes.at(2).material.color.setHex(pal.accent);
  }
}

function updateHoldCapsules() {
  if (!scene3d.holdSlots.length) return;
  const count = state.dice.length;
  const positions = getDiceLayoutPositions(count);
  const activeRuns = Array.of();
  let i = 0;
  while (i < count) {
    if (state.held.at(i)) {
      const start = i;
      while (i < count && state.held.at(i)) i++;
      activeRuns.push({ start, end: i - 1 });
    } else {
      i++;
    }
  }

  scene3d.holdSlots.forEach(slot => {
    const matched = activeRuns.some(r => r.start === slot.start && r.end === slot.end && slot.end < count);
    slot.mesh.visible = matched;
    slot.mesh.material.opacity = matched ? 0.95 : 0;
    if (matched) {
      const cx = (positions.at(slot.start) + positions.at(slot.end)) / 2;
      slot.mesh.position.x = cx;
    }
  });
}

function syncScene3DDice(animate = false) {
  if (!scene3d.ready) initScene3D();
  if (!scene3d.ready) return;
  mountScene3DHost();
  syncScene3DTheme();
  updateHoldCapsules();

  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const activePlayer = state.players.at(state.currentPlayerIndex);
  const vis = typeof resolveEquippedVisuals === 'function' ? resolveEquippedVisuals(activePlayer) : { diceSkin: 'classic', diceSpec: '' };
  const hasPreview = Array.isArray(state.previewIndices) && state.previewIndices.length > 0;
  const specVariant = vis.diceSpec || '';
  const diceCount = state.dice.length;
  const layoutPos = getDiceLayoutPositions(diceCount);

  for (let i = 0; i < 6; i++) {
    const slot = scene3d.diceMeshes.at(i);
    const anim = scene3d.diceAnim.at(i);
    if (!slot || !anim) continue;

    if (i >= diceCount) {
      slot.mesh.visible = false;
      slot.specAura.visible = false;
      continue;
    }

    slot.mesh.visible = true;
    slot.baseX = layoutPos.at(i);
    const val = state.dice.at(i);

    const skinKey = vis.diceSkin + (specVariant ? '__' + specVariant : '');
    if (slot.mesh.userData.skinKey !== skinKey || slot.mesh.userData.theme !== theme) {
      slot.mesh.material = buildCubeMaterials(skinKey, theme);
      slot.mesh.userData.skinKey = skinKey;
      slot.mesh.userData.theme = theme;
    }

    if (slot.specVariant !== specVariant) {
      slot.specVariant = specVariant;
      if (specVariant) {
        slot.specAura.material.map = getSpecialGlowTexture(specVariant);
        slot.specAura.material.needsUpdate = true;
        slot.specAura.visible = true;
      } else {
        slot.specAura.visible = false;
        slot.specAura.material.opacity = 0;
      }
    } else {
      slot.specAura.visible = Boolean(specVariant);
    }

    const isHeld = Boolean(state.held.at(i));
    const isPreview = hasPreview && state.previewIndices.includes(i);
    const isCombo = !hasPreview && state.highlightedIndices.includes(i);
    const showHint = isPreview || isCombo;

    slot.hintShell.material.opacity = isPreview ? 0.22 : (isCombo ? 0.14 : 0);
    slot.hintEdges.material.opacity = showHint ? 0.88 : 0;

    if (!state.hasRolledThisTurn && animate) {
      scene3d.diceScatter[i] = { yaw: 0, dx: 0, dz: 0 };
    }

    if (animate && !isHeld && state.mode !== 'physical') {
      const quarterTurns = Math.floor(Math.random() * 4);
      const tiltJitter = (Math.random() - 0.5) * 0.72;
      scene3d.diceScatter[i] = {
        yaw: quarterTurns * (Math.PI / 2) + tiltJitter,
        dx: (Math.random() - 0.5) * 0.16,
        dz: (Math.random() - 0.5) * 0.24
      };
      const sc = scene3d.diceScatter.at(i);
      const targetEuler = getTargetEulerWithYaw(val, sc.yaw);
      anim.active = true;
      anim.t = 0;
      anim.startRot = Array.of(slot.mesh.rotation.x, slot.mesh.rotation.y, slot.mesh.rotation.z);
      anim.targetRot = targetEuler;
      const dirY = Math.random() > 0.5 ? 1 : -1;
      anim.spin = Array.of(
        (Math.random() > 0.5 ? 1 : -1) * Math.PI * 4,
        dirY * Math.PI * (2 + Math.floor(Math.random() * 2)),
        (Math.random() > 0.5 ? 1 : -1) * Math.PI * 4
      );
    } else if (!anim.active) {
      const sc = scene3d.diceScatter.at(i) || { yaw: 0, dx: 0, dz: 0 };
      const targetEuler = getTargetEulerWithYaw(val, sc.yaw);
      slot.mesh.rotation.set(targetEuler.at(0), targetEuler.at(1), targetEuler.at(2));
      slot.mesh.position.set(slot.baseX + sc.dx, isHeld ? 0.92 : 0.54, slot.baseZ + sc.dz);
    }
  }
}

function loopScene3D(now) {
  requestAnimationFrame(loopScene3D);
  if (!scene3d.ready || !document.getElementById('screen-game')?.classList.contains('active')) return;

  const dt = Math.min(0.05, (now - (scene3d.lastTime || now)) / 1000);
  scene3d.lastTime = now;
  const sec = now * 0.001;

  scene3d.zoomScale += (scene3d.targetZoomScale - scene3d.zoomScale) * Math.min(1, dt * 12);
  const z = scene3d.zoomScale;

  if (scene3d.isMobileMode) {
    const lx = 0, ly = 0.3, lz = 0.25;
    scene3d.camera.position.set(lx, ly + (6.4 - ly) * z, lz + (3.6 - lz) * z);
    scene3d.camera.lookAt(lx, ly, lz);
  } else {
    scene3d.camTimer += dt;
    if (scene3d.camTimer >= 5.0) {
      scene3d.camTimer = 0;
      scene3d.camIndex = (scene3d.camIndex + 1) % RETRO_CAMERAS.length;
    }
    const camCfg = RETRO_CAMERAS.at(scene3d.camIndex);
    const p = scene3d.camTimer / 5.0;
    if (camCfg.type === 'static') {
      const lx = camCfg.look.at(0), ly = camCfg.look.at(1), lz = camCfg.look.at(2);
      scene3d.camera.position.set(lx + (camCfg.pos.at(0) - lx) * z, ly + (camCfg.pos.at(1) - ly) * z, lz + (camCfg.pos.at(2) - lz) * z);
      scene3d.camera.lookAt(lx, ly, lz);
    } else if (camCfg.type === 'pan') {
      const lx = camCfg.look.at(0), ly = camCfg.look.at(1), lz = camCfg.look.at(2);
      const bx = camCfg.from.at(0) + (camCfg.to.at(0) - camCfg.from.at(0)) * p;
      const by = camCfg.from.at(1) + (camCfg.to.at(1) - camCfg.from.at(1)) * p;
      const bz = camCfg.from.at(2) + (camCfg.to.at(2) - camCfg.from.at(2)) * p;
      scene3d.camera.position.set(lx + (bx - lx) * z, ly + (by - ly) * z, lz + (bz - lz) * z);
      scene3d.camera.lookAt(lx, ly, lz);
    } else if (camCfg.type === 'orbit') {
      const ang = sec * camCfg.speed;
      scene3d.camera.position.set(Math.cos(ang) * camCfg.radius * z, camCfg.height * z, Math.sin(ang) * camCfg.radius * z);
      scene3d.camera.lookAt(0, 0, 0);
    }
  }

  scene3d.diceAnim.forEach((anim, i) => {
    if (!anim.active) return;
    anim.t += dt / 0.55;
    const slot = scene3d.diceMeshes.at(i);
    const sc = scene3d.diceScatter.at(i) || { yaw: 0, dx: 0, dz: 0 };
    if (anim.t >= 1) {
      anim.active = false;
      slot.mesh.rotation.set(anim.targetRot.at(0), anim.targetRot.at(1), anim.targetRot.at(2));
      slot.mesh.position.set(slot.baseX + sc.dx, state.held.at(i) ? 0.92 : 0.54, slot.baseZ + sc.dz);
      const sbVar = typeof getActiveSpecialSetVariant === 'function' ? getActiveSpecialSetVariant(state.players.at(state.currentPlayerIndex)) : '';
      if (sbVar && typeof spawnSetLandingEffect === 'function') spawnSetLandingEffect(slot.baseX + sc.dx, slot.baseZ + sc.dz, sbVar);
    } else {
      const ease = 1 - Math.pow(1 - anim.t, 3.2);
      const rem = 1 - ease;
      slot.mesh.position.set(slot.baseX + sc.dx * ease, 0.54 + Math.sin(anim.t * Math.PI) * 1.45, slot.baseZ + sc.dz * ease);
      slot.mesh.rotation.set(anim.targetRot.at(0) + anim.spin.at(0) * rem, anim.targetRot.at(1) + anim.spin.at(1) * rem, anim.targetRot.at(2) + anim.spin.at(2) * rem);
    }
  });

  const hasPreview = Array.isArray(state.previewIndices) && state.previewIndices.length > 0;
  const gleamPhase = typeof getGoldGleamPhase === 'function' ? getGoldGleamPhase(sec) : ((sec * 0.22) % 1);
  const goldPeak = Math.max(0, 1 - Math.abs(gleamPhase - 0.52) * 3.1);

  scene3d.diceMeshes.forEach((slot, i) => {
    if (!slot.mesh.visible) return;
    const isPreview = hasPreview && state.previewIndices.includes(i);
    const isHovered = !scene3d.isMobileMode && scene3d.hoveredDieIndex === i;
    const baseDieScale = typeof getChaosDieScale === 'function' ? getChaosDieScale() : 1.0;
    const targetScale = baseDieScale * (isPreview ? 1.16 : (isHovered ? 1.07 : 1.0));
    const curScale = slot.mesh.scale.x;
    const nextScale = curScale + (targetScale - curScale) * Math.min(1, dt * 14);
    slot.mesh.scale.set(nextScale, nextScale, nextScale);

    if (slot.specVariant && slot.specAura.visible) {
      slot.specAura.position.set(slot.mesh.position.x, 0.015, slot.mesh.position.z);
      const liftShrink = Math.max(0.65, 1 - (slot.mesh.position.y - 0.54) * 0.25) * baseDieScale;
      slot.specAura.scale.set(liftShrink, liftShrink, 1);
      if (slot.specVariant === 'gold') slot.specAura.material.opacity = 0.22 + goldPeak * 0.52;
      else if (slot.specVariant === 'shadow') slot.specAura.material.opacity = 0.42 + 0.38 * (0.5 + 0.5 * Math.sin(sec * 1.8 + i * 0.7));
      else if (slot.specVariant === 'rainbow') {
        slot.specAura.material.opacity = 0.55 + 0.38 * (0.5 + 0.5 * Math.sin(sec * 6.5 + i));
        slot.specAura.rotation.y += dt * 1.6;
      }
    }
  });

  if (typeof tickChaosScene3DEffects === 'function') tickChaosScene3DEffects(dt, sec);
  scene3d.textureCache.forEach(tex => {
    if (tex && tex.userData && tex.userData.isAnimated) tex.userData.updateFrame(sec);
  });

  if (typeof tickSetBonusEffects === 'function') tickSetBonusEffects(dt, sec);
  scene3d.renderer.render(scene3d.scene, scene3d.camera);
}
