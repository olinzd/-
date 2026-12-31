const hub3d = {
  ready: false,
  renderer: null,
  scene: null,
  camera: null,
  groups: { play: null, shop: null, profile: null },
  activeZone: 'play',
  camPos: null,
  camLook: null,
  targetCamPos: null,
  targetCamLook: null,
  camLerpSpeed: 8.5,
  offsetXRatio: -0.18,
  targetOffsetXRatio: -0.18,
  previewActive: false,
  previewZoom: 1.0,
  previewTargetZoom: 1.0,
  previewYaw: 0,
  previewTargetYaw: 0,
  previewPitch: 0.48,
  previewTargetPitch: 0.48,
  orbitDragging: false,
  orbitLastX: 0,
  orbitLastY: 0,
  pinchStartDist: 0,
  pinchStartZoom: 1.0,
  previewDice: Array.of(),
  previewValues: Array.of(5, 3, 6, 2, 4),
  exitFlying: false,
  lastTime: 0,
  skinCache: new Map(),
  lastTheme: ''
};

const HUB_PALETTES = {
  dark: {
    bg: 0x11141d,
    water: 0x151b2b,
    plankA: 0x262e42,
    plankB: 0x1f2638,
    piling: 0x181d2b,
    board: 0x1b202e,
    rim: 0x2a3246,
    accent: 0x3b496b,
    green: 0x166534,
    gold: 0xd97706
  },
  light: {
    bg: 0xdedcf0,
    water: 0xc8c4e6,
    plankA: 0xb7b2d9,
    plankB: 0xa8a2cc,
    piling: 0x918ab8,
    board: 0xcbc7e6,
    rim: 0xb1abd4,
    accent: 0x8e86bf,
    green: 0x15803d,
    gold: 0xd97706
  }
};

const HUB_CAM_TARGETS = {
  play: { pos: Array.of(0, 4.2, 6.8), look: Array.of(0, 0.55, 0.2) },
  shop: { pos: Array.of(-12.2, 4.6, 10.4), look: Array.of(-15.5, 1.35, 3.0) },
  profile: { pos: Array.of(16.0, 3.4, 7.2), look: Array.of(16.0, 0.45, 0.2) },
  preview: { pos: Array.of(16.0, 3.5, 6.6), look: Array.of(16.0, 0.45, 0.2) }
};

function getHubEquippedSkinKey() {
  if (typeof isUserLoggedIn === 'function' && isUserLoggedIn() && authState.profile) {
    const p = authState.profile;
    const eq = p.equipped || {};
    const raw = eq.diceSkin || 'classic';
    const parts = raw.split('__');
    const base = parts.at(0);
    if (parts.at(1) === 'special') {
      const v = (p.specialVariants && p.specialVariants[base]) ? p.specialVariants[base] : 'gold';
      return base + '__' + v;
    }
    return base;
  }
  return 'classic';
}

function getHubCubeMaterials(skinKey, themeName) {
  const fullKey = themeName + '_' + skinKey;
  if (hub3d.skinCache.has(fullKey)) return hub3d.skinCache.get(fullKey);
  const order = Array.of(1, 2, 3, 4, 5, 6);
  const mats = order.map(faceNum => {
    const tex = (typeof buildCustomSkinTexture === 'function')
      ? buildCustomSkinTexture(faceNum, skinKey, themeName)
      : drawClassicFaceCanvas(faceNum, skinKey, themeName);
    return new THREE.MeshBasicMaterial({ map: tex });
  });
  hub3d.skinCache.set(fullKey, mats);
  return mats;
}

function buildHubPlayZone(pal) {
  const g = new THREE.Group();
  const seaGeo = new THREE.PlaneGeometry(140, 120);
  seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshBasicMaterial({ color: pal.water }));
  sea.position.set(0, -0.85, -18);
  g.add(sea);

  const plankMatA = new THREE.MeshBasicMaterial({ color: pal.plankA });
  const plankMatB = new THREE.MeshBasicMaterial({ color: pal.plankB });
  const plankGeo = new THREE.BoxGeometry(5.2, 0.26, 0.96);

  let idx = 0;
  for (let z = -55.0; z <= 1.6; z += 0.96) {
    const plank = new THREE.Mesh(plankGeo, idx % 2 === 0 ? plankMatA : plankMatB);
    plank.position.set(0, 0.12, z);
    g.add(plank);
    idx++;
  }

  const pilingMat = new THREE.MeshBasicMaterial({ color: pal.piling });
  const postGeo = new THREE.BoxGeometry(0.54, 1.5, 0.54);
  Array.of(
    Array.of(-2.26, -18.0), Array.of(2.26, -18.0),
    Array.of(-2.26, -11.5), Array.of(2.26, -11.5),
    Array.of(-2.26, -5.0), Array.of(2.26, -5.0),
    Array.of(-2.26, -1.6), Array.of(2.26, -1.6),
    Array.of(-2.26, 1.25), Array.of(2.26, 1.25)
  ).forEach(pt => {
    const post = new THREE.Mesh(postGeo, pilingMat);
    post.position.set(pt.at(0), -0.32, pt.at(1));
    g.add(post);
  });

  const ropeMat = new THREE.MeshBasicMaterial({ color: pal.accent });
  const railLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 56.1), ropeMat);
  railLeft.position.set(-2.45, 0.44, -27.0);
  const railRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 56.1), ropeMat);
  railRight.position.set(2.45, 0.44, -27.0);

  const heroDie = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 1.18, 1.18),
    getHubCubeMaterials('classic', 'dark')
  );
  heroDie.position.set(0, 0.84, 0.72);
  heroDie.rotation.set(0, 0.48, 0);

  g.add(railLeft, railRight, heroDie);
  g.userData = { sea, plankMatA, plankMatB, pilingMat, ropeMat, heroDie };
  return g;
}

function buildHubShopZone(pal) {
  const g = new THREE.Group();
  const seaGeo = new THREE.PlaneGeometry(100, 80);
  seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshBasicMaterial({ color: pal.water }));
  sea.position.set(-15.5, -0.85, 2.0);
  g.add(sea);

  const plankMatA = new THREE.MeshBasicMaterial({ color: pal.plankA });
  const plankMatB = new THREE.MeshBasicMaterial({ color: pal.plankB });
  const plankGeo = new THREE.BoxGeometry(8.4, 0.26, 0.96);

  let idx = 0;
  for (let z = -35.0; z <= 7.5; z += 0.96) {
    const plank = new THREE.Mesh(plankGeo, idx % 2 === 0 ? plankMatA : plankMatB);
    plank.position.set(-15.5, 0.12, z);
    g.add(plank);
    idx++;
  }

  const pilingMat = new THREE.MeshBasicMaterial({ color: pal.piling });
  Array.of(-19.1, -15.5, -11.9).forEach(x => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.6, 0.54), pilingMat);
    post.position.set(x, -0.32, 7.05);
    g.add(post);
  });

  const pillarMat = new THREE.MeshBasicMaterial({ color: pal.accent });
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.22), pillarMat);
  leftPillar.position.set(-17.6, 1.58, 3.6);
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.22), pillarMat);
  rightPillar.position.set(-13.4, 1.58, 3.6);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 2.7, 0.24),
    new THREE.MeshBasicMaterial({ color: pal.rim })
  );
  backWall.position.set(-15.5, 1.58, 1.6);

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 1.05, 1.3),
    new THREE.MeshBasicMaterial({ color: pal.board })
  );
  counter.position.set(-15.5, 0.77, 3.2);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.16, 1.45),
    pillarMat
  );
  counterTop.position.set(-15.5, 1.36, 3.2);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(4.9, 0.2, 2.7),
    new THREE.MeshBasicMaterial({ color: pal.green })
  );
  awning.position.set(-15.5, 2.95, 2.65);
  awning.rotation.x = 0.22;

  const goldMat = new THREE.MeshBasicMaterial({ color: pal.gold });
  const caseMain = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 0.92), goldMat);
  caseMain.position.set(-15.5, 1.84, 3.2);
  caseMain.rotation.y = 0.35;

  const caseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.68), goldMat);
  caseLeft.position.set(-16.8, 1.74, 3.2);
  caseLeft.rotation.y = -0.25;

  const displayDie = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.65, 0.65),
    getHubCubeMaterials('classic', 'dark')
  );
  displayDie.position.set(-14.2, 1.76, 3.2);
  displayDie.rotation.y = 0.5;

  g.add(leftPillar, rightPillar, backWall, counter, counterTop, awning, caseMain, caseLeft, displayDie);
  g.userData = { sea, plankMatA, plankMatB, pilingMat, pillarMat, backWall, counter, awning, goldMat, displayDie };
  return g;
}

function buildHubProfileZone(pal) {
  const g = new THREE.Group();
  const boardGeo = new THREE.CylinderGeometry(5.6, 5.9, 0.35, 8);
  const rimGeo = new THREE.CylinderGeometry(6.15, 6.35, 0.45, 8);
  const inlayGeo = new THREE.RingGeometry(2.6, 4.6, 8);
  inlayGeo.rotateX(-Math.PI / 2);

  const boardMesh = new THREE.Mesh(boardGeo, new THREE.MeshBasicMaterial({ color: pal.board }));
  boardMesh.position.set(16.0, -0.22, 0);
  const rimMesh = new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: pal.rim }));
  rimMesh.position.set(16.0, -0.32, 0);
  const inlayMesh = new THREE.Mesh(inlayGeo, new THREE.MeshBasicMaterial({ color: pal.accent, side: THREE.DoubleSide }));
  inlayMesh.position.set(16.0, -0.03, 0);

  g.add(rimMesh, boardMesh, inlayMesh);
  g.userData = { boardMesh, rimMesh, inlayMesh };

  const positions = Array.of(-2.7, -1.35, 0, 1.35, 2.7);
  const boxGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
  hub3d.previewDice = Array.of();

  for (let i = 0; i < 5; i++) {
    const px = 16.0 + positions.at(i);
    const mesh = new THREE.Mesh(boxGeo, getHubCubeMaterials('classic', 'dark'));
    const isMain = i === 2;
    mesh.position.set(px, isMain ? 0.54 : 7.0, 0.25);
    mesh.visible = isMain;
    g.add(mesh);
    hub3d.previewDice.push({
      mesh,
      baseX: px,
      baseZ: 0.25,
      active: false,
      t: 0,
      startPos: Array.of(px, 0.54, 0.25),
      targetPos: Array.of(px, 0.54, 0.25),
      startRot: Array.of(0, 0, 0),
      targetRot: Array.of(0, 0, 0),
      spin: Array.of(0, 0, 0)
    });
  }
  return g;
}

function syncHubScene3DTheme() {
  if (!hub3d.ready) return;
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  hub3d.lastTheme = theme;
  const pal = HUB_PALETTES[theme] || HUB_PALETTES.dark;
  hub3d.scene.background = new THREE.Color(pal.bg);

  const pU = hub3d.groups.play?.userData;
  if (pU) {
    pU.sea.material.color.setHex(pal.water);
    pU.plankMatA.color.setHex(pal.plankA);
    pU.plankMatB.color.setHex(pal.plankB);
    pU.pilingMat.color.setHex(pal.piling);
    pU.ropeMat.color.setHex(pal.accent);
  }
  const sU = hub3d.groups.shop?.userData;
  if (sU) {
    sU.sea.material.color.setHex(pal.water);
    sU.plankMatA.color.setHex(pal.plankA);
    sU.plankMatB.color.setHex(pal.plankB);
    sU.pilingMat.color.setHex(pal.piling);
    sU.pillarMat.color.setHex(pal.accent);
    sU.backWall.material.color.setHex(pal.rim);
    sU.counter.material.color.setHex(pal.board);
    sU.awning.material.color.setHex(pal.green);
    sU.goldMat.color.setHex(pal.gold);
  }
  const prU = hub3d.groups.profile?.userData;
  if (prU) {
    prU.boardMesh.material.color.setHex(pal.board);
    prU.rimMesh.material.color.setHex(pal.rim);
    prU.inlayMesh.material.color.setHex(pal.accent);
  }
}

function getHubTouchPairDist(t1, t2) {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

function clampPreviewPitch(val) {
  return Math.max(0.11, Math.min(1.48, val));
}

function initHubScene3D() {
  if (hub3d.ready || typeof THREE === 'undefined') return;
  const host = document.getElementById('hub-3d-bg');
  if (!host) return;

  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const pal = HUB_PALETTES[theme] || HUB_PALETTES.dark;

  hub3d.scene = new THREE.Scene();
  hub3d.scene.background = new THREE.Color(pal.bg);
  hub3d.camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 120);
  hub3d.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  hub3d.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  hub3d.renderer.setSize(window.innerWidth, window.innerHeight, false);

  host.innerHTML = '';
  host.appendChild(hub3d.renderer.domElement);

  hub3d.groups.play = buildHubPlayZone(pal);
  hub3d.groups.shop = buildHubShopZone(pal);
  hub3d.groups.profile = buildHubProfileZone(pal);

  hub3d.scene.add(hub3d.groups.play, hub3d.groups.shop, hub3d.groups.profile);
  hub3d.groups.shop.visible = false;
  hub3d.groups.profile.visible = false;

  const initT = HUB_CAM_TARGETS.play;
  hub3d.camPos = new THREE.Vector3(initT.pos.at(0), initT.pos.at(1), initT.pos.at(2));
  hub3d.camLook = new THREE.Vector3(initT.look.at(0), initT.look.at(1), initT.look.at(2));
  hub3d.targetCamPos = hub3d.camPos.clone();
  hub3d.targetCamLook = hub3d.camLook.clone();

  window.addEventListener('resize', () => {
    if (!hub3d.ready) return;
    hub3d.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    hub3d.renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  const canvasEl = hub3d.renderer.domElement;

  canvasEl.addEventListener('pointerdown', (e) => {
    if (!hub3d.previewActive || document.querySelector('.modal-backdrop.active')) return;
    if (e.pointerType === 'touch') return;
    hub3d.orbitDragging = true;
    hub3d.orbitLastX = e.clientX;
    hub3d.orbitLastY = e.clientY;
    canvasEl.style.cursor = 'grabbing';
  });

  window.addEventListener('pointermove', (e) => {
    if (!hub3d.orbitDragging || !hub3d.previewActive) return;
    const dx = e.clientX - hub3d.orbitLastX;
    const dy = e.clientY - hub3d.orbitLastY;
    hub3d.orbitLastX = e.clientX;
    hub3d.orbitLastY = e.clientY;
    hub3d.previewTargetYaw -= dx * 0.0075;
    hub3d.previewTargetPitch = clampPreviewPitch(hub3d.previewTargetPitch + dy * 0.0065);
  });

  window.addEventListener('pointerup', () => {
    if (!hub3d.orbitDragging) return;
    hub3d.orbitDragging = false;
    canvasEl.style.cursor = hub3d.previewActive ? 'grab' : 'default';
  });

  window.addEventListener('wheel', (e) => {
    if (!hub3d.previewActive) return;
    if (document.querySelector('.modal-backdrop.active')) return;
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    hub3d.previewTargetZoom = Math.max(0.55, Math.min(2.4, hub3d.previewTargetZoom * factor));
  }, { passive: false });

  canvasEl.addEventListener('touchstart', (e) => {
    if (!hub3d.previewActive || document.querySelector('.modal-backdrop.active')) return;
    e.preventDefault();
    if (e.touches.length === 2) {
      hub3d.orbitDragging = false;
      hub3d.pinchStartDist = getHubTouchPairDist(e.touches.item(0), e.touches.item(1));
      hub3d.pinchStartZoom = hub3d.previewTargetZoom;
    } else if (e.touches.length === 1) {
      hub3d.pinchStartDist = 0;
      hub3d.orbitDragging = true;
      hub3d.orbitLastX = e.touches.item(0).clientX;
      hub3d.orbitLastY = e.touches.item(0).clientY;
    }
  }, { passive: false });

  canvasEl.addEventListener('touchmove', (e) => {
    if (!hub3d.previewActive || document.querySelector('.modal-backdrop.active')) return;
    e.preventDefault();
    if (e.touches.length === 2 && hub3d.pinchStartDist > 0) {
      const curDist = getHubTouchPairDist(e.touches.item(0), e.touches.item(1));
      const ratio = hub3d.pinchStartDist / Math.max(10, curDist);
      hub3d.previewTargetZoom = Math.max(0.55, Math.min(2.4, hub3d.pinchStartZoom * ratio));
    } else if (e.touches.length === 1 && hub3d.orbitDragging) {
      const t0 = e.touches.item(0);
      const dx = t0.clientX - hub3d.orbitLastX;
      const dy = t0.clientY - hub3d.orbitLastY;
      hub3d.orbitLastX = t0.clientX;
      hub3d.orbitLastY = t0.clientY;
      hub3d.previewTargetYaw -= dx * 0.0085;
      hub3d.previewTargetPitch = clampPreviewPitch(hub3d.previewTargetPitch + dy * 0.0075);
    }
  }, { passive: false });

  canvasEl.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) hub3d.pinchStartDist = 0;
    if (e.touches.length === 0) hub3d.orbitDragging = false;
  }, { passive: true });

  hub3d.ready = true;
  syncHubScene3DTheme();
  requestAnimationFrame(loopHubScene3D);
}

function setHubSceneZone(zoneName) {
  if (!hub3d.ready) initHubScene3D();
  if (!hub3d.ready) return;
  const z = HUB_CAM_TARGETS[zoneName] ? zoneName : 'play';
  hub3d.activeZone = z;

  const showZone = z === 'preview' ? 'profile' : z;
  hub3d.groups.play.visible = showZone === 'play';
  hub3d.groups.shop.visible = showZone === 'shop';
  hub3d.groups.profile.visible = showZone === 'profile';

  const cfg = HUB_CAM_TARGETS[z];
  hub3d.targetCamPos.set(cfg.pos.at(0), cfg.pos.at(1), cfg.pos.at(2));
  hub3d.targetCamLook.set(cfg.look.at(0), cfg.look.at(1), cfg.look.at(2));
  if (z === 'preview' || window.innerWidth <= 820) {
    hub3d.targetOffsetXRatio = 0;
  } else if (z === 'shop') {
    hub3d.targetOffsetXRatio = -0.22;
  } else {
    hub3d.targetOffsetXRatio = -0.18;
  }
  hub3d.camLerpSpeed = z === 'preview' ? 7.5 : 13.0;
}

function enterScenePreviewMode() {
  if (!hub3d.ready) initHubScene3D();
  hub3d.previewActive = true;
  hub3d.exitFlying = false;
  hub3d.previewZoom = 1.0;
  hub3d.previewTargetZoom = 1.0;
  hub3d.previewYaw = 0;
  hub3d.previewTargetYaw = 0;
  hub3d.previewPitch = 0.46;
  hub3d.previewTargetPitch = 0.46;
  hub3d.orbitDragging = false;
  if (hub3d.renderer?.domElement) hub3d.renderer.domElement.style.cursor = 'grab';
  document.body.classList.add('scene-preview-mode');
  document.getElementById('scene-preview-hud')?.classList.remove('hidden');
  setHubSceneZone('preview');

  hub3d.previewDice.forEach((d, i) => {
    d.mesh.visible = true;
    const val = hub3d.previewValues.at(i);
    const eul = getTargetEulerWithYaw(val, (Math.random() - 0.5) * 0.5);
    d.targetRot = eul;
    if (i === 2) {
      d.active = false;
      d.mesh.position.set(d.baseX, 0.54, d.baseZ);
      d.mesh.rotation.set(eul.at(0), eul.at(1), eul.at(2));
    } else {
      d.active = true;
      d.t = 0;
      d.startPos = Array.of(d.baseX + (Math.random() - 0.5) * 1.4, 6.2 + i * 0.6, d.baseZ + (Math.random() - 0.5) * 1.4);
      d.targetPos = Array.of(d.baseX, 0.54, d.baseZ);
      d.startRot = Array.of(Math.random() * 4, Math.random() * 4, Math.random() * 4);
      d.spin = Array.of(Math.PI * 3, Math.PI * 2, Math.PI * 3);
    }
  });
}

function rollScenePreviewDice() {
  if (!hub3d.previewActive) return;
  if (typeof sound !== 'undefined' && sound.roll) sound.roll();
  hub3d.previewDice.forEach((d, i) => {
    const val = Math.floor(Math.random() * 6) + 1;
    hub3d.previewValues[i] = val;
    const eul = getTargetEulerWithYaw(val, (Math.random() - 0.5) * 0.75);
    d.active = true;
    d.t = 0;
    d.startPos = Array.of(d.mesh.position.x, 0.54, d.mesh.position.z);
    d.targetPos = Array.of(d.baseX + (Math.random() - 0.5) * 0.18, 0.54, d.baseZ + (Math.random() - 0.5) * 0.24);
    d.startRot = Array.of(d.mesh.rotation.x, d.mesh.rotation.y, d.mesh.rotation.z);
    d.targetRot = eul;
    d.spin = Array.of((Math.random() > 0.5 ? 1 : -1) * Math.PI * 4, Math.PI * 2, (Math.random() > 0.5 ? 1 : -1) * Math.PI * 4);
  });
}

function exitScenePreviewMode() {
  if (!hub3d.previewActive) return;
  hub3d.previewActive = false;
  hub3d.orbitDragging = false;
  hub3d.exitFlying = true;
  if (hub3d.renderer?.domElement) hub3d.renderer.domElement.style.cursor = 'default';
  document.body.classList.remove('scene-preview-mode');
  document.getElementById('scene-preview-hud')?.classList.add('hidden');
  setHubSceneZone('profile');

  hub3d.previewDice.forEach((d, i) => {
    if (i === 2) return;
    const side = i < 2 ? -1 : 1;
    d.active = true;
    d.t = 0;
    d.startPos = Array.of(d.mesh.position.x, d.mesh.position.y, d.mesh.position.z);
    d.targetPos = Array.of(d.baseX + side * 11.0, 4.8 + Math.random() * 2, d.baseZ + (Math.random() - 0.5) * 5);
    d.startRot = Array.of(d.mesh.rotation.x, d.mesh.rotation.y, d.mesh.rotation.z);
    d.targetRot = Array.of(3, 4, 3);
    d.spin = Array.of(Math.PI * 4, Math.PI * 4, Math.PI * 4);
  });
}

function loopHubScene3D(now) {
  requestAnimationFrame(loopHubScene3D);
  if (!hub3d.ready || document.getElementById('screen-game')?.classList.contains('active')) return;

  const dt = Math.min(0.05, (now - (hub3d.lastTime || now)) / 1000);
  hub3d.lastTime = now;
  const sec = now * 0.001;

  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  if (hub3d.lastTheme !== theme) syncHubScene3DTheme();

  const skinKey = getHubEquippedSkinKey();
  const mats = getHubCubeMaterials(skinKey, theme);
  if (hub3d.groups.play?.userData.heroDie) {
    hub3d.groups.play.userData.heroDie.material = mats;
  }
  if (hub3d.groups.shop?.userData.displayDie) {
    hub3d.groups.shop.userData.displayDie.material = mats;
  }
  hub3d.previewDice.forEach(d => { d.mesh.material = mats; });

  hub3d.skinCache.forEach(arr => {
    arr.forEach(m => { if (m.map && m.map.userData && m.map.userData.isAnimated) m.map.userData.updateFrame(sec); });
  });

  const smooth = Math.min(1, dt * 12);
  hub3d.previewZoom += (hub3d.previewTargetZoom - hub3d.previewZoom) * smooth;
  hub3d.previewYaw += (hub3d.previewTargetYaw - hub3d.previewYaw) * smooth;
  hub3d.previewPitch += (hub3d.previewTargetPitch - hub3d.previewPitch) * smooth;
  hub3d.offsetXRatio += (hub3d.targetOffsetXRatio - hub3d.offsetXRatio) * Math.min(1, dt * 8);

  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  const isMob = w <= 820;
  if (!isMob && Math.abs(hub3d.offsetXRatio) > 0.002) {
    hub3d.camera.setViewOffset(w, h, Math.round(w * hub3d.offsetXRatio), 0, w, h);
  } else {
    hub3d.camera.clearViewOffset();
  }
  hub3d.camera.updateProjectionMatrix();

  const lerpAlpha = Math.min(1, dt * hub3d.camLerpSpeed);
  if (hub3d.activeZone === 'play') {
    const yawLimit = Math.PI / 3;
    const ang = Math.sin(sec * 0.24) * yawLimit;
    const rad = isMob ? 10.6 : 6.8;
    const camY = isMob ? 5.6 : 4.2;
    const lookX = isMob ? 0.55 : 0;
    const lookY = isMob ? -1.95 : 0.55;
    hub3d.targetCamPos.set(Math.sin(ang) * rad, camY, Math.cos(ang) * rad);
    hub3d.targetCamLook.set(lookX, lookY, 0.2);
  } else if (hub3d.previewActive) {
    const cfg = HUB_CAM_TARGETS.preview;
    const lx = cfg.look.at(0), ly = cfg.look.at(1), lz = cfg.look.at(2);
    const dist = 7.45 * hub3d.previewZoom;
    const horizDist = Math.cos(hub3d.previewPitch) * dist;
    const vertOffset = Math.sin(hub3d.previewPitch) * dist;
    hub3d.targetCamPos.set(
      lx + Math.sin(hub3d.previewYaw) * horizDist,
      ly + vertOffset,
      lz + Math.cos(hub3d.previewYaw) * horizDist
    );
    hub3d.targetCamLook.set(lx, ly, lz);
  }

  hub3d.camPos.lerp(hub3d.targetCamPos, lerpAlpha);
  hub3d.camLook.lerp(hub3d.targetCamLook, lerpAlpha);
  hub3d.camera.position.copy(hub3d.camPos);
  hub3d.camera.lookAt(hub3d.camLook);

  hub3d.previewDice.forEach((d, i) => {
    if (!d.active) return;
    d.t += dt / (hub3d.exitFlying ? 0.48 : 0.58);
    if (d.t >= 1) {
      d.active = false;
      d.mesh.position.set(d.targetPos.at(0), d.targetPos.at(1), d.targetPos.at(2));
      d.mesh.rotation.set(d.targetRot.at(0), d.targetRot.at(1), d.targetRot.at(2));
      if (hub3d.exitFlying && i !== 2) d.mesh.visible = false;
    } else {
      const ease = 1 - Math.pow(1 - d.t, 3);
      const arc = hub3d.exitFlying ? 0 : Math.sin(d.t * Math.PI) * 1.1;
      d.mesh.position.set(
        d.startPos.at(0) + (d.targetPos.at(0) - d.startPos.at(0)) * ease,
        d.startPos.at(1) + (d.targetPos.at(1) - d.startPos.at(1)) * ease + arc,
        d.startPos.at(2) + (d.targetPos.at(2) - d.startPos.at(2)) * ease
      );
      const rem = 1 - ease;
      d.mesh.rotation.set(
        d.targetRot.at(0) + d.spin.at(0) * rem,
        d.targetRot.at(1) + d.spin.at(1) * rem,
        d.targetRot.at(2) + d.spin.at(2) * rem
      );
    }
  });

  hub3d.renderer.render(hub3d.scene, hub3d.camera);
}
