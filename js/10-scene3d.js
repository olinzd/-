const scene3d = {
  ready: false,
  renderer: null,
  scene: null,
  camera: null,
  hostEl: null,
  isMobileMode: false,
  tableMeshes: [],
  diceMeshes: [],
  diceAnim: [],
  hoveredDieIndex: -1,
  camIndex: 0,
  camTimer: 0,
  lastTime: 0,
  raycaster: null,
  pointer: null,
  textureCache: new Map()
};

const TABLE_PALETTES = {
  dark: { bg: 0x11141d, board: 0x1b202e, rim: 0x2a3246, accent: 0x3b496b },
  light: { bg: 0xdedcf0, board: 0xcbc7e6, rim: 0xb1abd4, accent: 0x8e86bf }
};

const RETRO_CAMERAS = [
  { type: 'static', pos: Array.of(0, 7.6, 5.4), look: Array.of(0, 0, 0.2) },
  { type: 'pan', from: Array.of(-4.5, 6.2, 5.8), to: Array.of(4.5, 6.2, 5.8), look: Array.of(0, 0, 0) },
  { type: 'orbit', radius: 7.4, height: 5.6, speed: 0.24 },
  { type: 'pan', from: Array.of(0, 9.2, 1.6), to: Array.of(0, 6.8, 6.4), look: Array.of(0, 0, 0) },
  { type: 'static', pos: Array.of(4.8, 5.4, 4.8), look: Array.of(-0.2, 0, -0.2) }
];

const FACE_EULERS = {
  1: Array.of(0, 0, Math.PI / 2),
  2: Array.of(0, 0, -Math.PI / 2),
  3: Array.of(0, 0, 0),
  4: Array.of(Math.PI, 0, 0),
  5: Array.of(-Math.PI / 2, 0, 0),
  6: Array.of(Math.PI / 2, 0, 0)
};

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
  const active = PIP_MAP[faceNum] || [];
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

  const boxGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
  const positions = Array.of(-2.5, -1.25, 0, 1.25, 2.5);
  for (let i = 0; i < 5; i++) {
    const px = positions.at(i);
    const mesh = new THREE.Mesh(boxGeo, buildCubeMaterials('classic', 'dark'));
    mesh.position.set(px, 0.54, 0.25);
    mesh.userData.dieIndex = i;

    const ringGeo = new THREE.PlaneGeometry(1.38, 1.38);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(px, 0.01, 0.25);

    scene3d.scene.add(mesh, ringMesh);
    scene3d.diceMeshes.push({ mesh, ringMesh, baseX: px, baseZ: 0.25 });
    scene3d.diceAnim.push({
      active: false,
      t: 0,
      startRot: Array.of(0, 0, 0),
      targetRot: Array.of(0, 0, 0),
      spin: Array.of(0, 0, 0)
    });
  }

  scene3d.renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!scene3d.hostEl || !document.getElementById('screen-game')?.classList.contains('active')) return;
    const rect = scene3d.renderer.domElement.getBoundingClientRect();
    scene3d.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    scene3d.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    scene3d.raycaster.setFromCamera(scene3d.pointer, scene3d.camera);
    const hits = scene3d.raycaster.intersectObjects(scene3d.diceMeshes.map(d => d.mesh));
    if (hits.length > 0 && typeof toggleHold === 'function') {
      toggleHold(hits.at(0).object.userData.dieIndex);
    }
  });

  scene3d.renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || window.innerWidth <= 820) {
      scene3d.hoveredDieIndex = -1;
      return;
    }
    if (!scene3d.hostEl || !document.getElementById('screen-game')?.classList.contains('active')) {
      scene3d.hoveredDieIndex = -1;
      return;
    }
    const rect = scene3d.renderer.domElement.getBoundingClientRect();
    scene3d.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    scene3d.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    scene3d.raycaster.setFromCamera(scene3d.pointer, scene3d.camera);
    const hits = scene3d.raycaster.intersectObjects(scene3d.diceMeshes.map(d => d.mesh));
    const nextHover = hits.length > 0 ? hits.at(0).object.userData.dieIndex : -1;
    scene3d.hoveredDieIndex = nextHover;
    scene3d.renderer.domElement.style.cursor = nextHover >= 0 ? 'pointer' : 'default';
  });

  scene3d.renderer.domElement.addEventListener('pointerleave', () => {
    scene3d.hoveredDieIndex = -1;
    scene3d.renderer.domElement.style.cursor = 'default';
  });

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
  const h = target.clientHeight || (isMobile ? 196 : window.innerHeight);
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

function syncScene3DDice(animate = false) {
  if (!scene3d.ready) initScene3D();
  if (!scene3d.ready) return;
  mountScene3DHost();
  syncScene3DTheme();

  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const activePlayer = state.players.at(state.currentPlayerIndex);
  const vis = typeof resolveEquippedVisuals === 'function' ? resolveEquippedVisuals(activePlayer) : { diceSkin: 'classic' };
  const hasPreview = Array.isArray(state.previewIndices) && state.previewIndices.length > 0;

  state.dice.forEach((val, i) => {
    const slot = scene3d.diceMeshes.at(i);
    const anim = scene3d.diceAnim.at(i);
    if (!slot || !anim) return;

    const skinKey = vis.diceSkin + (vis.diceSpec ? '__' + vis.diceSpec : '');
    if (slot.mesh.userData.skinKey !== skinKey || slot.mesh.userData.theme !== theme) {
      slot.mesh.material = buildCubeMaterials(skinKey, theme);
      slot.mesh.userData.skinKey = skinKey;
      slot.mesh.userData.theme = theme;
    }

    const baseEuler = FACE_EULERS[val] || Array.of(0, 0, 0);
    const isHeld = Boolean(state.held.at(i));
    const isPreview = hasPreview && state.previewIndices.includes(i);
    const isCombo = !hasPreview && state.highlightedIndices.includes(i);

    slot.ringMesh.material.color.setHex(isHeld ? 0xfacc15 : 0x22c55e);
    slot.ringMesh.material.opacity = (isHeld || isPreview || isCombo) ? 0.85 : 0;

    if (animate && !isHeld && state.mode !== 'physical') {
      anim.active = true;
      anim.t = 0;
      anim.startRot = Array.of(slot.mesh.rotation.x, slot.mesh.rotation.y, slot.mesh.rotation.z);
      anim.targetRot = Array.of(baseEuler.at(0), baseEuler.at(1) + (Math.random() - 0.5) * 0.35, baseEuler.at(2));
      anim.spin = Array.of((Math.random() > 0.5 ? 1 : -1) * Math.PI * 4, Math.PI * 2, (Math.random() > 0.5 ? 1 : -1) * Math.PI * 4);
    } else if (!anim.active) {
      slot.mesh.rotation.set(baseEuler.at(0), baseEuler.at(1), baseEuler.at(2));
      slot.mesh.position.y = isHeld ? 0.92 : 0.54;
    }
  });
}

function loopScene3D(now) {
  requestAnimationFrame(loopScene3D);
  if (!scene3d.ready || !document.getElementById('screen-game')?.classList.contains('active')) return;

  const dt = Math.min(0.05, (now - (scene3d.lastTime || now)) / 1000);
  scene3d.lastTime = now;

  if (scene3d.isMobileMode) {
    scene3d.camera.position.set(0, 6.4, 3.6);
    scene3d.camera.lookAt(0, 0.3, 0.25);
  } else {
    scene3d.camTimer += dt;
    if (scene3d.camTimer >= 5.0) {
      scene3d.camTimer = 0;
      scene3d.camIndex = (scene3d.camIndex + 1) % RETRO_CAMERAS.length;
    }
    const camCfg = RETRO_CAMERAS.at(scene3d.camIndex);
    const p = scene3d.camTimer / 5.0;
    if (camCfg.type === 'static') {
      scene3d.camera.position.set(camCfg.pos.at(0), camCfg.pos.at(1), camCfg.pos.at(2));
      scene3d.camera.lookAt(camCfg.look.at(0), camCfg.look.at(1), camCfg.look.at(2));
    } else if (camCfg.type === 'pan') {
      scene3d.camera.position.set(
        camCfg.from.at(0) + (camCfg.to.at(0) - camCfg.from.at(0)) * p,
        camCfg.from.at(1) + (camCfg.to.at(1) - camCfg.from.at(1)) * p,
        camCfg.from.at(2) + (camCfg.to.at(2) - camCfg.from.at(2)) * p
      );
      scene3d.camera.lookAt(camCfg.look.at(0), camCfg.look.at(1), camCfg.look.at(2));
    } else if (camCfg.type === 'orbit') {
      const ang = now * 0.001 * camCfg.speed;
      scene3d.camera.position.set(Math.cos(ang) * camCfg.radius, camCfg.height, Math.sin(ang) * camCfg.radius);
      scene3d.camera.lookAt(0, 0, 0);
    }
  }

  const hasPreview = Array.isArray(state.previewIndices) && state.previewIndices.length > 0;
  scene3d.diceMeshes.forEach((slot, i) => {
    const isPreview = hasPreview && state.previewIndices.includes(i);
    const isHovered = !scene3d.isMobileMode && scene3d.hoveredDieIndex === i;
    const targetScale = isPreview ? 1.16 : (isHovered ? 1.07 : 1.0);
    const curScale = slot.mesh.scale.x;
    const nextScale = curScale + (targetScale - curScale) * Math.min(1, dt * 14);
    slot.mesh.scale.set(nextScale, nextScale, nextScale);
  });

  scene3d.diceAnim.forEach((anim, i) => {
    if (!anim.active) return;
    anim.t += dt / 0.55;
    const slot = scene3d.diceMeshes.at(i);
    if (anim.t >= 1) {
      anim.active = false;
      slot.mesh.rotation.set(anim.targetRot.at(0), anim.targetRot.at(1), anim.targetRot.at(2));
      slot.mesh.position.y = state.held.at(i) ? 0.92 : 0.54;
    } else {
      const ease = 1 - Math.pow(1 - anim.t, 3.2);
      const rem = 1 - ease;
      slot.mesh.position.y = 0.54 + Math.sin(anim.t * Math.PI) * 1.45;
      slot.mesh.rotation.set(
        anim.targetRot.at(0) + anim.spin.at(0) * rem,
        anim.targetRot.at(1) + anim.spin.at(1) * rem,
        anim.targetRot.at(2) + anim.spin.at(2) * rem
      );
    }
  });

  const sec = now * 0.001;
  scene3d.textureCache.forEach(tex => {
    if (tex && tex.userData && tex.userData.isAnimated) tex.userData.updateFrame(sec);
  });

  scene3d.renderer.render(scene3d.scene, scene3d.camera);
}
