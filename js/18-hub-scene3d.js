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
  camLerpSpeed: 7.5,
  previewActive: false,
  previewZoom: 1.0,
  previewTargetZoom: 1.0,
  previewDice: Array.of(),
  previewValues: Array.of(5, 3, 6, 2, 4),
  exitFlying: false,
  lastTime: 0,
  skinCache: new Map(),
  lastSkinKey: ''
};

const HUB_CAM_TARGETS = {
  play: { pos: Array.of(0, 3.1, 4.8), look: Array.of(0, 1.1, 0) },
  shop: { pos: Array.of(-11.5, 4.6, 9.2), look: Array.of(-15.0, 1.8, 3.5) },
  profile: { pos: Array.of(16.0, 4.2, 6.2), look: Array.of(16.0, 1.1, 0) },
  preview: { pos: Array.of(16.0, 5.2, 4.4), look: Array.of(16.0, 0.8, 0.2) }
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

function buildHubPlayZone() {
  const g = new THREE.Group();
  const seaGeo = new THREE.PlaneGeometry(60, 40);
  seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
  sea.position.set(0, -1.2, -12);

  const horizonGeo = new THREE.PlaneGeometry(60, 14);
  const horizon = new THREE.Mesh(horizonGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  horizon.position.set(0, 5.5, -26);

  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.3, 4.2),
    new THREE.MeshBasicMaterial({ color: 0x78350f })
  );
  tableTop.position.set(0, 0.35, 0);

  const legGeo = new THREE.BoxGeometry(0.28, 1.5, 0.28);
  const legMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
  Array.of(Array.of(-3.0, -1.7), Array.of(3.0, -1.7), Array.of(-3.0, 1.7), Array.of(3.0, 1.7)).forEach(pt => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(pt.at(0), -0.5, pt.at(1));
    g.add(leg);
  });

  const pedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.9, 0.22, 8),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  pedBase.position.set(0, 0.61, 0);

  const pedTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.68, 0.14, 8),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  pedTop.position.set(0, 0.78, 0);

  const heroDie = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.95),
    getHubCubeMaterials('classic', 'dark')
  );
  heroDie.position.set(0, 1.48, 0);
  heroDie.rotation.set(0.35, 0.6, 0.2);

  g.add(sea, horizon, tableTop, pedBase, pedTop, heroDie);
  g.userData.heroDie = heroDie;
  g.userData.sea = sea;
  return g;
}

function buildHubShopZone() {
  const g = new THREE.Group();
  const dock = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.35, 5.2),
    new THREE.MeshBasicMaterial({ color: 0x92400e })
  );
  dock.position.set(-15.0, 0.0, 3.5);

  for (let i = -2; i <= 2; i += 2) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.8, 6),
      new THREE.MeshBasicMaterial({ color: 0x451a03 })
    );
    post.position.set(-15.0 + i * 1.4, -0.7, 5.8);
    g.add(post);
  }

  const boothBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 2.2, 2.4),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  boothBody.position.set(-15.0, 1.25, 2.6);

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.25, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  counter.position.set(-15.0, 1.15, 3.9);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.7, 1.1, 4),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  roof.position.set(-15.0, 2.9, 2.6);
  roof.rotation.y = Math.PI / 4;

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.85, 0.85),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  crate.position.set(-13.8, 1.7, 3.9);
  crate.rotation.y = 0.4;

  g.add(dock, boothBody, counter, roof, crate);
  g.userData.crate = crate;
  return g;
}

function buildHubProfileZone() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.2, 8.0),
    new THREE.MeshBasicMaterial({ color: 0x1e1b4b })
  );
  floor.position.set(16.0, -0.8, 0);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 5.0, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x312e81 })
  );
  backWall.position.set(16.0, 1.6, -3.9);

  const board = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.6, 0.28, 8),
    new THREE.MeshBasicMaterial({ color: 0x1b202e })
  );
  board.position.set(16.0, 0.4, 0.2);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.75, 3.9, 0.34, 8),
    new THREE.MeshBasicMaterial({ color: 0x3b496b })
  );
  rim.position.set(16.0, 0.34, 0.2);

  g.add(floor, backWall, rim, board);

  const positions = Array.of(-1.8, -0.9, 0, 0.9, 1.8);
  const boxGeo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
  hub3d.previewDice = Array.of();

  for (let i = 0; i < 5; i++) {
    const px = 16.0 + positions.at(i);
    const mesh = new THREE.Mesh(boxGeo, getHubCubeMaterials('classic', 'dark'));
    const isMain = i === 2;
    mesh.position.set(px, isMain ? 0.94 : 6.5, 0.2);
    mesh.visible = isMain;
    g.add(mesh);
    hub3d.previewDice.push({
      mesh,
      baseX: px,
      baseZ: 0.2,
      active: false,
      t: 0,
      startPos: Array.of(px, 0.94, 0.2),
      targetPos: Array.of(px, 0.94, 0.2),
      startRot: Array.of(0, 0, 0),
      targetRot: Array.of(0, 0, 0),
      spin: Array.of(0, 0, 0)
    });
  }
  return g;
}

function initHubScene3D() {
  if (hub3d.ready || typeof THREE === 'undefined') return;
  const host = document.getElementById('hub-3d-bg');
  if (!host) return;

  hub3d.scene = new THREE.Scene();
  hub3d.scene.background = new THREE.Color(0x0f172a);
  hub3d.camera = new THREE.PerspectiveCamera(45, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 120);
  hub3d.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  hub3d.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  hub3d.renderer.setSize(window.innerWidth, window.innerHeight, false);

  host.innerHTML = '';
  host.appendChild(hub3d.renderer.domElement);

  hub3d.groups.play = buildHubPlayZone();
  hub3d.groups.shop = buildHubShopZone();
  hub3d.groups.profile = buildHubProfileZone();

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
    hub3d.camera.updateProjectionMatrix();
    hub3d.renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  window.addEventListener('wheel', (e) => {
    if (!hub3d.previewActive) return;
    if (document.querySelector('.modal-backdrop.active')) return;
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    hub3d.previewTargetZoom = Math.max(0.55, Math.min(2.4, hub3d.previewTargetZoom * factor));
  }, { passive: false });

  hub3d.ready = true;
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
  hub3d.camLerpSpeed = z === 'preview' ? 8.0 : 12.0;
}

function enterScenePreviewMode() {
  if (!hub3d.ready) initHubScene3D();
  hub3d.previewActive = true;
  hub3d.exitFlying = false;
  hub3d.previewZoom = 1.0;
  hub3d.previewTargetZoom = 1.0;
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
      d.mesh.position.set(d.baseX, 0.94, d.baseZ);
      d.mesh.rotation.set(eul.at(0), eul.at(1), eul.at(2));
    } else {
      d.active = true;
      d.t = 0;
      d.startPos = Array.of(d.baseX + (Math.random() - 0.5) * 1.2, 5.8 + i * 0.5, d.baseZ + (Math.random() - 0.5) * 1.2);
      d.targetPos = Array.of(d.baseX, 0.94, d.baseZ);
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
    d.startPos = Array.of(d.mesh.position.x, 0.94, d.mesh.position.z);
    d.targetPos = Array.of(d.baseX + (Math.random() - 0.5) * 0.18, 0.94, d.baseZ + (Math.random() - 0.5) * 0.24);
    d.startRot = Array.of(d.mesh.rotation.x, d.mesh.rotation.y, d.mesh.rotation.z);
    d.targetRot = eul;
    d.spin = Array.of((Math.random() > 0.5 ? 1 : -1) * Math.PI * 4, Math.PI * 2, (Math.random() > 0.5 ? 1 : -1) * Math.PI * 4);
  });
}

function exitScenePreviewMode() {
  if (!hub3d.previewActive) return;
  hub3d.previewActive = false;
  hub3d.exitFlying = true;
  document.body.classList.remove('scene-preview-mode');
  document.getElementById('scene-preview-hud')?.classList.add('hidden');
  setHubSceneZone('profile');

  hub3d.previewDice.forEach((d, i) => {
    if (i === 2) return;
    const side = i < 2 ? -1 : 1;
    d.active = true;
    d.t = 0;
    d.startPos = Array.of(d.mesh.position.x, d.mesh.position.y, d.mesh.position.z);
    d.targetPos = Array.of(d.baseX + side * 9.5, 4.5 + Math.random() * 2, d.baseZ + (Math.random() - 0.5) * 5);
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
  const skinKey = getHubEquippedSkinKey();
  const mats = getHubCubeMaterials(skinKey, theme);
  if (hub3d.groups.play?.userData.heroDie) {
    hub3d.groups.play.userData.heroDie.material = mats;
    hub3d.groups.play.userData.heroDie.rotation.y += dt * 0.55;
  }
  hub3d.previewDice.forEach(d => { d.mesh.material = mats; });

  hub3d.skinCache.forEach(arr => {
    arr.forEach(m => { if (m.map && m.map.userData && m.map.userData.isAnimated) m.map.userData.updateFrame(sec); });
  });

  hub3d.previewZoom += (hub3d.previewTargetZoom - hub3d.previewZoom) * Math.min(1, dt * 10);
  const lerpAlpha = Math.min(1, dt * hub3d.camLerpSpeed);
  if (hub3d.previewActive) {
    const cfg = HUB_CAM_TARGETS.preview;
    const lx = cfg.look.at(0), ly = cfg.look.at(1), lz = cfg.look.at(2);
    const z = hub3d.previewZoom;
    hub3d.targetCamPos.set(lx + (cfg.pos.at(0) - lx) * z, ly + (cfg.pos.at(1) - ly) * z, lz + (cfg.pos.at(2) - lz) * z);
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
