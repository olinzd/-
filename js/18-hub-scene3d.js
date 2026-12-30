const hub3d = {
  ready: false,
  renderer: null,
  scene: null,
  camera: null,
  hostEl: null,
  groups: { play: null, shop: null, profile: null },
  diceMeshes: Array.of(),
  diceAnim: Array.of(),
  diceScatter: Array.of(
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 },
    { yaw: 0, dx: 0, dz: 0 }
  ),
  flyOutAnim: Array.of(),
  currentLoc: 'play',
  camPos: null,
  camLook: null,
  targetCamPos: null,
  targetCamLook: null,
  zoomScale: 1.0,
  targetZoomScale: 1.0,
  previewActive: false,
  lastTime: 0,
  waterMesh: null
};

const HUB_CAMERAS = {
  play: { pos: Array.of(0.4, 2.5, 4.1), look: Array.of(-0.75, 0.65, 0) },
  shop: { pos: Array.of(-11.5, 4.4, 13.5), look: Array.of(-15.5, 2.2, 6.0) },
  profile: { pos: Array.of(15.2, 3.3, 3.8), look: Array.of(14.3, 0.75, 0) },
  preview: { pos: Array.of(15.0, 4.8, 4.4), look: Array.of(15.0, 0.45, 0.15) }
};

function getHubEquippedSkinKey() {
  if (typeof isUserLoggedIn === 'function' && isUserLoggedIn() && authState.profile) {
    const p = authState.profile;
    const eq = p.equipped || {};
    const dParts = (eq.diceSkin || 'classic').split('__');
    const base = dParts.at(0);
    const spec = dParts.at(1) === 'special'
      ? (typeof getProfileSpecialVariant === 'function' ? getProfileSpecialVariant(p, base) : 'gold')
      : '';
    return base + (spec ? '__' + spec : '');
  }
  return 'classic';
}



function buildHubPlayZone() {
  const g = new THREE.Group();

  const seaGeo = new THREE.PlaneGeometry(140, 140);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.set(0, -2.2, -18);
  hub3d.waterMesh = sea;

  const sandGeo = new THREE.BoxGeometry(36, 1.4, 16);
  const sand = new THREE.Mesh(sandGeo, new THREE.MeshBasicMaterial({ color: 0xeab308 }));
  sand.position.set(0, -1.65, 4);

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.24, 12), new THREE.MeshBasicMaterial({ color: 0x78350f }));
  tableTop.position.set(0, -0.12, 0);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 1.1, 8), new THREE.MeshBasicMaterial({ color: 0x451a03 }));
  tableLeg.position.set(0, -0.75, 0);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 1.15), new THREE.MeshBasicMaterial({ color: 0xd97706 }));
  stand.position.set(0, 0.08, 0);
  const standRim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 1.24), new THREE.MeshBasicMaterial({ color: 0x92400e }));
  standRim.position.set(0, 0.03, 0);

  g.add(sea, sand, tableTop, tableLeg, stand, standRim);
  return g;
}

function buildHubShopZone() {
  const g = new THREE.Group();
  g.position.set(-15.5, 0, 6.0);

  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.35, 9.5), new THREE.MeshBasicMaterial({ color: 0x92400e }));
  pierDeck.position.set(0, -0.8, 0.5);

  const boothBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 3.0), new THREE.MeshBasicMaterial({ color: 0xb45309 }));
  boothBase.position.set(0, 0.45, -1.2);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.22, 1.1), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  counter.position.set(0, 1.55, -0.3);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.5, 4), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 3.4, -1.2);

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 0.22), new THREE.MeshBasicMaterial({ color: 0x78350f }));
  postL.position.set(-1.85, 2.2, 0.05);
  const postR = postL.clone();
  postR.position.set(1.85, 2.2, 0.05);

  const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  crate1.position.set(-1.1, 2.02, -0.3);
  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
  crate2.position.set(1.15, 1.98, -0.35);

  g.add(pierDeck, boothBase, counter, roof, postL, postR, crate1, crate2);
  return g;
}



function buildHubProfileZone() {
  const g = new THREE.Group();
  g.position.set(15.0, 0, 0);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 12), new THREE.MeshBasicMaterial({ color: 0x1e2433 }));
  floor.position.set(0, -1.1, 0);
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(12, 7.5, 0.3), new THREE.MeshBasicMaterial({ color: 0x262e42 }));
  wallBack.position.set(0, 2.5, -4.5);
  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 12), new THREE.MeshBasicMaterial({ color: 0x202738 }));
  wallRight.position.set(5.5, 2.5, 0);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.36), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  winFrame.position.set(-1.6, 2.9, -4.45);

  const board = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0x1b202e }));
  board.position.set(0, -0.14, 0.15);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.75, 0.36, 8), new THREE.MeshBasicMaterial({ color: 0x2a3246 }));
  rim.position.set(0, -0.22, 0.15);
  const inlayGeo = new THREE.RingGeometry(1.9, 3.3, 8);
  inlayGeo.rotateX(-Math.PI / 2);
  const inlay = new THREE.Mesh(inlayGeo, new THREE.MeshBasicMaterial({ color: 0x3b496b, side: THREE.DoubleSide }));
  inlay.position.set(0, 0.01, 0.15);

  g.add(floor, wallBack, wallRight, winFrame, rim, board, inlay);
  return g;
}

function initHubScene3D() {
  if (hub3d.ready || typeof THREE === 'undefined') return;
  const host = document.getElementById('hub-3d-bg');
  if (!host) return;

  hub3d.hostEl = host;
  hub3d.scene = new THREE.Scene();
  hub3d.scene.background = new THREE.Color(0x38bdf8);
  hub3d.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 160);
  hub3d.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  hub3d.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.innerHTML = '';
  host.appendChild(hub3d.renderer.domElement);

  hub3d.groups.play = buildHubPlayZone();
  hub3d.groups.shop = buildHubShopZone();
  hub3d.groups.profile = buildHubProfileZone();
  hub3d.scene.add(hub3d.groups.play, hub3d.groups.shop, hub3d.groups.profile);



  const boxGeo = new THREE.BoxGeometry(0.86, 0.86, 0.86);
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const skinKey = getHubEquippedSkinKey();

  for (let i = 0; i < 5; i++) {
    const mats = typeof buildCubeMaterials === 'function' ? buildCubeMaterials(skinKey, theme) : new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mesh = new THREE.Mesh(boxGeo, mats);
    mesh.userData.skinKey = skinKey;
    mesh.userData.theme = theme;
    mesh.visible = i === 0;
    hub3d.scene.add(mesh);
    hub3d.diceMeshes.push(mesh);
    hub3d.diceAnim.push({
      active: false, t: 0,
      startPos: Array.of(0, 0, 0),
      targetPos: Array.of(0, 0, 0),
      startRot: Array.of(0, 0, 0),
      targetRot: Array.of(0, 0, 0),
      spin: Array.of(0, 0, 0)
    });
  }

  const c0 = HUB_CAMERAS.play;
  hub3d.camPos = new THREE.Vector3(c0.pos.at(0), c0.pos.at(1), c0.pos.at(2));
  hub3d.camLook = new THREE.Vector3(c0.look.at(0), c0.look.at(1), c0.look.at(2));
  hub3d.targetCamPos = hub3d.camPos.clone();
  hub3d.targetCamLook = hub3d.camLook.clone();

  hub3d.renderer.domElement.addEventListener('wheel', (e) => {
    if (!hub3d.previewActive) return;
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    hub3d.targetZoomScale = Math.max(0.55, Math.min(2.4, hub3d.targetZoomScale * factor));
  }, { passive: false });

  hub3d.ready = true;
  resizeHubScene3D();
  setHubSceneLocation('play', true);
  requestAnimationFrame(loopHubScene3D);
}

function resizeHubScene3D() {
  if (!hub3d.ready || !hub3d.hostEl) return;
  const w = hub3d.hostEl.clientWidth || window.innerWidth;
  const h = hub3d.hostEl.clientHeight || window.innerHeight;
  hub3d.renderer.setSize(w, h, false);
  hub3d.renderer.domElement.style.width = '100%';
  hub3d.renderer.domElement.style.height = '100%';
  hub3d.camera.aspect = w / Math.max(1, h);
  hub3d.camera.updateProjectionMatrix();
}



function syncHubDiceAppearance() {
  if (!hub3d.ready) return;
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const skinKey = getHubEquippedSkinKey();
  hub3d.diceMeshes.forEach(mesh => {
    if (mesh.userData.skinKey !== skinKey || mesh.userData.theme !== theme) {
      if (typeof buildCubeMaterials === 'function') {
        mesh.material = buildCubeMaterials(skinKey, theme);
        mesh.userData.skinKey = skinKey;
        mesh.userData.theme = theme;
      }
    }
  });
}

function setHubSceneLocation(locName, instant = false) {
  if (!hub3d.ready) initHubScene3D();
  if (!hub3d.ready) return;

  const key = HUB_CAMERAS[locName] ? locName : 'play';
  hub3d.currentLoc = key;

  hub3d.groups.play.visible = key === 'play' || key === 'shop';
  hub3d.groups.shop.visible = key === 'shop' || key === 'play';
  hub3d.groups.profile.visible = key === 'profile' || key === 'preview';

  const isDark = (document.documentElement.getAttribute('data-theme') || 'dark') === 'dark';
  if (key === 'profile' || key === 'preview') {
    hub3d.scene.background = new THREE.Color(isDark ? 0x11141d : 0xd6d3eb);
  } else {
    hub3d.scene.background = new THREE.Color(isDark ? 0x0c4a6e : 0x38bdf8);
  }

  const cfg = HUB_CAMERAS[key];
  hub3d.targetCamPos.set(cfg.pos.at(0), cfg.pos.at(1), cfg.pos.at(2));
  hub3d.targetCamLook.set(cfg.look.at(0), cfg.look.at(1), cfg.look.at(2));
  if (instant) {
    hub3d.camPos.copy(hub3d.targetCamPos);
    hub3d.camLook.copy(hub3d.targetCamLook);
  }

  if (!hub3d.previewActive) {
    const mainDie = hub3d.diceMeshes.at(0);
    if (mainDie) {
      mainDie.visible = key === 'play' || key === 'profile';
      if (key === 'play') mainDie.position.set(0, 0.59, 0);
      else if (key === 'profile') mainDie.position.set(15.0, 0.43, 0.15);
    }
    for (let i = 1; i < 5; i++) {
      if (hub3d.diceMeshes.at(i)) hub3d.diceMeshes.at(i).visible = false;
    }
  }
  syncHubDiceAppearance();
}



function rollHubPreviewDice(dropFromSky = false) {
  if (!hub3d.ready) return;
  if (typeof sound !== 'undefined' && sound.roll) sound.roll();
  const basePositions = Array.of(-2.1, -1.05, 0, 1.05, 2.1);

  for (let i = 0; i < 5; i++) {
    const mesh = hub3d.diceMeshes.at(i);
    const anim = hub3d.diceAnim.at(i);
    if (!mesh || !anim) continue;

    const face = Math.floor(Math.random() * 6) + 1;
    const yaw = Math.floor(Math.random() * 4) * (Math.PI / 2) + (Math.random() - 0.5) * 0.65;
    const dx = (Math.random() - 0.5) * 0.18;
    const dz = (Math.random() - 0.5) * 0.25;
    const tx = 15.0 + basePositions.at(i) + dx;
    const tz = 0.15 + dz;

    if (dropFromSky && i > 0) {
      mesh.visible = true;
      mesh.position.set(tx, 5.5 + i * 0.65, tz);
    }

    const targetEuler = typeof getTargetEulerWithYaw === 'function' ? getTargetEulerWithYaw(face, yaw) : Array.of(0, 0, 0);
    anim.active = true;
    anim.t = 0;
    anim.dropMode = dropFromSky && i > 0;
    anim.startPos = Array.of(mesh.position.x, mesh.position.y, mesh.position.z);
    anim.targetPos = Array.of(tx, 0.43, tz);
    anim.startRot = Array.of(mesh.rotation.x, mesh.rotation.y, mesh.rotation.z);
    anim.targetRot = targetEuler;
    anim.spin = Array.of(
      (Math.random() > 0.5 ? 1 : -1) * Math.PI * 4,
      (Math.random() > 0.5 ? 1 : -1) * Math.PI * 3,
      (Math.random() > 0.5 ? 1 : -1) * Math.PI * 4
    );
  }
}

function enterScenePreviewMode() {
  if (!hub3d.ready) initHubScene3D();
  hub3d.previewActive = true;
  hub3d.zoomScale = 1.0;
  hub3d.targetZoomScale = 1.0;
  hub3d.flyOutAnim = Array.of();

  document.body.classList.add('scene-preview-active');
  document.getElementById('scene-preview-hud')?.classList.remove('hidden');
  setHubSceneLocation('preview', false);
  rollHubPreviewDice(true);
}



function exitScenePreviewMode() {
  hub3d.previewActive = false;
  hub3d.targetZoomScale = 1.0;
  document.body.classList.remove('scene-preview-active');
  document.getElementById('scene-preview-hud')?.classList.add('hidden');
  document.getElementById('hotbar-picker-popover')?.classList.add('hidden');

  hub3d.flyOutAnim = Array.of();
  for (let i = 1; i < 5; i++) {
    const mesh = hub3d.diceMeshes.at(i);
    if (!mesh || !mesh.visible) continue;
    const dirX = i < 3 ? -1 : 1;
    hub3d.flyOutAnim.push({
      mesh,
      t: 0,
      vx: dirX * (7.5 + i * 1.4),
      vy: 3.2 + Math.random() * 1.8,
      vz: (Math.random() - 0.5) * 5.0
    });
  }
  setHubSceneLocation('profile', false);
}

function loopHubScene3D(now) {
  requestAnimationFrame(loopHubScene3D);
  if (!hub3d.ready) return;
  if (document.getElementById('screen-game')?.classList.contains('active')) return;

  const dt = Math.min(0.05, (now - (hub3d.lastTime || now)) / 1000);
  hub3d.lastTime = now;
  const sec = now * 0.001;

  if (hub3d.waterMesh) {
    hub3d.waterMesh.position.y = -2.2 + Math.sin(sec * 1.8) * 0.06;
  }

  hub3d.zoomScale += (hub3d.targetZoomScale - hub3d.zoomScale) * Math.min(1, dt * 10);
  const lerpK = Math.min(1, dt * 11);
  hub3d.camPos.lerp(hub3d.targetCamPos, lerpK);
  hub3d.camLook.lerp(hub3d.targetCamLook, lerpK);

  if (hub3d.previewActive) {
    const offset = hub3d.camPos.clone().sub(hub3d.camLook).multiplyScalar(hub3d.zoomScale);
    hub3d.camera.position.copy(hub3d.camLook).add(offset);
  } else {
    hub3d.camera.position.copy(hub3d.camPos);
  }
  hub3d.camera.lookAt(hub3d.camLook);



  if (!hub3d.previewActive && hub3d.currentLoc === 'play') {
    const d0 = hub3d.diceMeshes.at(0);
    if (d0 && d0.visible) {
      d0.rotation.y = sec * 0.55;
      d0.position.y = 0.62 + Math.sin(sec * 2.1) * 0.05;
    }
  }

  hub3d.diceAnim.forEach((anim, i) => {
    if (!anim.active) return;
    anim.t += dt / 0.58;
    const mesh = hub3d.diceMeshes.at(i);
    if (anim.t >= 1) {
      anim.active = false;
      mesh.position.set(anim.targetPos.at(0), anim.targetPos.at(1), anim.targetPos.at(2));
      mesh.rotation.set(anim.targetRot.at(0), anim.targetRot.at(1), anim.targetRot.at(2));
    } else {
      const ease = 1 - Math.pow(1 - anim.t, 3);
      const rem = 1 - ease;
      const sx = anim.startPos.at(0), sy = anim.startPos.at(1), sz = anim.startPos.at(2);
      const tx = anim.targetPos.at(0), ty = anim.targetPos.at(1), tz = anim.targetPos.at(2);
      const arcY = anim.dropMode ? 0 : Math.sin(anim.t * Math.PI) * 1.25;
      mesh.position.set(sx + (tx - sx) * ease, sy + (ty - sy) * ease + arcY, sz + (tz - sz) * ease);
      mesh.rotation.set(
        anim.targetRot.at(0) + anim.spin.at(0) * rem,
        anim.targetRot.at(1) + anim.spin.at(1) * rem,
        anim.targetRot.at(2) + anim.spin.at(2) * rem
      );
    }
  });

  for (let i = hub3d.flyOutAnim.length - 1; i >= 0; i--) {
    const f = hub3d.flyOutAnim.at(i);
    f.t += dt / 0.45;
    if (f.t >= 1) {
      f.mesh.visible = false;
      hub3d.flyOutAnim.splice(i, 1);
    } else {
      f.mesh.position.x += f.vx * dt;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.z += f.vz * dt;
      f.mesh.rotation.x += 8 * dt;
      f.mesh.rotation.z += 8 * dt;
    }
  }

  if (typeof scene3d !== 'undefined' && scene3d.textureCache) {
    scene3d.textureCache.forEach(tex => {
      if (tex && tex.userData && tex.userData.isAnimated) tex.userData.updateFrame(sec);
    });
  }

  hub3d.renderer.render(hub3d.scene, hub3d.camera);
}

window.addEventListener('resize', resizeHubScene3D);



