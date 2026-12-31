const CHAOS_EVENTS = Array.of(
  { id: 'no_hold', name: 'Нет холда', icon: '🚫', desc: '3 броска без возможности фиксировать кости' },
  { id: 'red_cell', name: 'Красная клетка', icon: '🟥', desc: 'Закрытие подсвеченной строки даёт x1.5 очков' },
  { id: 'flipped', name: 'Перевёрнутый экран', icon: '🙃', desc: 'Камера повёрнута случайно и дрожит' },
  { id: 'tiny_dice', name: 'Маленькие кости', icon: '🔬', desc: 'Кубики уменьшены в размерах' },
  { id: 'dancing', name: 'Танцующие кости', icon: '💃', desc: 'Кубики крутятся и меняют направление' },
  { id: 'swarm', name: 'Рой костей', icon: '🐝', desc: '7–9 фейковых кубиков летают по экрану' },
  { id: 'plus_minus', name: '+1 / -1 кубик', icon: '🎲', desc: '6 кубиков или 4 кубика на этот ход' }
);

const chaosRuntime = {
  introInterval: null,
  turnInterval: null,
  swarmMeshes: Array.of(),
  danceTimers: Array.of(0, 0, 0, 0, 0, 0),
  danceDirs: Array.of(1, -1, 1, -1, 1, -1),
  autoZeroLock: '',
  classicAutoLock: '',
  introFlyActive: false,
  introEndAt: 0,
  introVotesCount: 0,
  introMembersCount: 2,
  introMyVoted: false,
  introSkipShortened: false,
  lastBeepKey: ''
};

function isChaosGame() {
  return state.mode === 'online' && state.gameVariant === 'chaos';
}

function getChaosMaxRounds() {
  return isChaosGame() ? 7 : 13;
}

function hasChaosEvent(evId) {
  if (!isChaosGame() || !Array.isArray(state.chaosEvents)) return false;
  return state.chaosEvents.includes(evId);
}

function getChaosDieScale() {
  if (!hasChaosEvent('tiny_dice')) return 1.0;
  return (window.innerWidth <= 820) ? 0.5 : (1 / 3);
}

function playCountdownBeep(secVal) {
  if (secVal !== 3 && secVal !== 2 && secVal !== 1) return;
  if (typeof sound !== 'undefined' && sound.playTone) {
    sound.playTone(secVal === 1 ? 880 : 620, 'sine', 0.14, 0.22);
    if (sound.vibrate) sound.vibrate(25);
  }
}

function rollChaosTurnEvents(roundNum, activePlayer) {
  const pool = Array.of(...CHAOS_EVENTS);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool.at(i);
    pool[i] = pool.at(j);
    pool[j] = tmp;
  }

  let count = 1;
  if (roundNum >= 7) {
    const r = Math.random();
    if (r < 0.66) count = 1;
    else if (r < 0.88) count = 2;
    else count = 3;
  }

  const picked = pool.slice(0, count).map(e => e.id);
  let redCat = '';
  if (picked.includes('red_cell') && activePlayer) {
    const burned = Array.isArray(activePlayer.burnedCats) ? activePlayer.burnedCats : Array.of();
    const scores = activePlayer.scores || {};
    const avail = CATEGORIES.filter(c => typeof scores[c.id] !== 'number' && !burned.includes(c.id));
    if (avail.length > 0) {
      redCat = avail.at(Math.floor(Math.random() * avail.length)).id;
    }
  }

  let diceCount = 5;
  if (picked.includes('plus_minus')) {
    diceCount = Math.random() < 0.5 ? 6 : 4;
  }

  const angles = Array.of(45, 90, 180, -45, -90);
  const flipDeg = picked.includes('flipped') ? angles.at(Math.floor(Math.random() * angles.length)) : 0;

  return { events: picked, redCell: redCat, diceCount, flipDeg };
}

function clearChaosTimers() {
  if (chaosRuntime.introInterval) { clearInterval(chaosRuntime.introInterval); chaosRuntime.introInterval = null; }
  if (chaosRuntime.turnInterval) { clearInterval(chaosRuntime.turnInterval); chaosRuntime.turnInterval = null; }
  chaosRuntime.introFlyActive = false;
  chaosRuntime.introSkipShortened = false;
  chaosRuntime.lastBeepKey = '';
  clearChaosSwarm();
}

function clearChaosSwarm() {
  if (!scene3d.scene || !chaosRuntime.swarmMeshes.length) return;
  chaosRuntime.swarmMeshes.forEach(item => {
    scene3d.scene.remove(item.mesh);
    item.mesh.geometry.dispose();
  });
  chaosRuntime.swarmMeshes = Array.of();
}

function ensureChaosSwarm() {
  if (!scene3d.ready || !scene3d.scene) return;
  if (!hasChaosEvent('swarm') || !document.getElementById('screen-game')?.classList.contains('active')) {
    clearChaosSwarm();
    return;
  }
  if (chaosRuntime.swarmMeshes.length > 0) return;

  const isMob = window.innerWidth <= 820;
  const sz = isMob ? 0.52 : 0.92;
  const geo = new THREE.BoxGeometry(sz, sz, sz);
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const mats = buildCubeMaterials('classic', theme);
  const count = 7 + Math.floor(Math.random() * 3);

  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mats);
    const angle = Math.random() * Math.PI * 2;
    const spd = 4.2 + Math.random() * 3.8;
    mesh.position.set((Math.random() - 0.5) * 9, 0.8 + Math.random() * 2.4, (Math.random() - 0.5) * 7);
    scene3d.scene.add(mesh);
    chaosRuntime.swarmMeshes.push({
      mesh,
      vx: Math.cos(angle) * spd,
      vz: Math.sin(angle) * spd,
      ry: (Math.random() - 0.5) * 10,
      rx: (Math.random() - 0.5) * 10
    });
  }
}

function tickChaosScene3DEffects(dt, sec) {
  if (!scene3d || !scene3d.ready || !scene3d.camera) return;

  if (chaosRuntime.introFlyActive) {
    const remMs = Math.max(0, chaosRuntime.introEndAt - Date.now());
    const progress = Math.min(1, Math.max(0, (10000 - remMs) / 7000));
    const ease = 1 - Math.pow(1 - progress, 2.4);
    const ang = -1.15 + ease * 1.15;
    const radius = 17.5 - ease * 10.2;
    const height = 14.5 - ease * 7.2;
    scene3d.camera.position.set(Math.sin(ang) * radius, height, Math.cos(ang) * radius);
    scene3d.camera.lookAt(0, 0.2, 0.2);
    return;
  }

  if (!isChaosGame()) {
    clearChaosSwarm();
    return;
  }

  scene3d.camTimer += dt * 1.15;
  scene3d.camera.position.x += Math.sin(sec * 31.0) * 0.024;
  scene3d.camera.position.y += Math.cos(sec * 27.5) * 0.02;

  ensureChaosSwarm();
  chaosRuntime.swarmMeshes.forEach(item => {
    item.mesh.position.x += item.vx * dt;
    item.mesh.position.z += item.vz * dt;
    item.mesh.rotation.x += item.rx * dt;
    item.mesh.rotation.y += item.ry * dt;
    if (item.mesh.position.x > 5.8 || item.mesh.position.x < -5.8) item.vx *= -1;
    if (item.mesh.position.z > 4.8 || item.mesh.position.z < -4.8) item.vz *= -1;
  });

  if (hasChaosEvent('dancing')) {
    scene3d.diceMeshes.forEach((slot, i) => {
      if (!slot.mesh.visible) return;
      chaosRuntime.danceTimers[i] = (chaosRuntime.danceTimers.at(i) || 0) - dt;
      if (chaosRuntime.danceTimers.at(i) <= 0) {
        chaosRuntime.danceTimers[i] = 0.55 + Math.random() * 0.85;
        chaosRuntime.danceDirs[i] = Math.random() > 0.5 ? 1 : -1;
      }
      slot.mesh.rotation.y += chaosRuntime.danceDirs.at(i) * 4.8 * dt;
    });
  }

  if (hasChaosEvent('flipped')) {
    const rad = ((state.chaosFlipDeg || 180) * Math.PI) / 180;
    const shake = Math.sin(sec * 34) * 0.055;
    scene3d.camera.rotation.z += rad + shake;
  }
}

function renderChaosHudAndTimers() {
  const hud = document.getElementById('chaos-hud-bar');
  const timerPill = document.getElementById('chaos-turn-timer');
  const inGame = Boolean(document.getElementById('screen-game')?.classList.contains('active'));

  if (!inGame) {
    hud?.classList.add('hidden');
    timerPill?.classList.add('hidden');
    return;
  }

  if (isChaosGame()) {
    if (hud) {
      hud.classList.remove('hidden');
      const evIds = Array.isArray(state.chaosEvents) ? state.chaosEvents : Array.of();
      hud.innerHTML = '';
      evIds.forEach(id => {
        const meta = CHAOS_EVENTS.find(e => e.id === id);
        if (!meta) return;
        const badge = document.createElement('div');
        badge.className = 'chaos-event-chip';
        badge.innerHTML = '<span>' + meta.icon + '</span><strong>' + meta.name + '</strong><small>' + meta.desc + '</small>';
        hud.appendChild(badge);
      });
    }
    timerPill?.classList.remove('hidden');
    updateMatchCountdownTick();
    return;
  }

  hud?.classList.add('hidden');
  const hasClassicTimer = state.mode === 'online' && Number(state.turnTimeLimit) > 0 && state.classicTurnDeadline > 0;
  if (timerPill) {
    timerPill.classList.toggle('hidden', !hasClassicTimer);
    if (hasClassicTimer) updateMatchCountdownTick();
  }
}

function updateMatchCountdownTick() {
  const timerPill = document.getElementById('chaos-turn-timer');
  const burnOverlay = document.getElementById('chaos-burn-overlay');
  const burnTitle = document.getElementById('chaos-burn-title');
  const burnFill = document.getElementById('chaos-burn-bar-fill');
  if (!timerPill) return;

  if (isChaosGame()) {
    const pauseUntil = state.chaosBurnPauseUntil || 0;
    const now = Date.now();
    if (pauseUntil > now) {
      const remMs = pauseUntil - now;
      const elapsed = 2000 - remMs;
      const pct = Math.max(0, Math.min(100, (remMs / 2000) * 100));
      timerPill.textContent = '🔥 СГОРАНИЕ...';
      timerPill.classList.add('is-urgent');

      if (burnOverlay) {
        burnOverlay.classList.remove('hidden');
        burnOverlay.classList.toggle('is-burning-phase', elapsed < 500);
        if (burnTitle) {
          burnTitle.textContent = elapsed < 500
            ? '🔥 СГОРАНИЕ ЯЧЕЕК...'
            : '⚡ СЛУЧАЙНАЯ ЯЧЕЙКА УДАЛЕНА!';
        }
        if (burnFill) burnFill.style.width = pct + '%';
      }
      return;
    }

    if (burnOverlay) burnOverlay.classList.add('hidden');

    const deadline = state.chaosTurnDeadline || 0;
    const remSec = Math.max(0, Math.ceil((deadline - now) / 1000));
    timerPill.textContent = '⏱ ' + remSec + ' с';
    timerPill.classList.toggle('is-urgent', remSec <= 3);

    if (remSec >= 1 && remSec <= 3 && deadline > 0 && state.round <= 7) {
      const beepKey = 'ch_' + state.round + '_' + state.currentPlayerIndex + '_' + deadline + '_' + remSec;
      if (chaosRuntime.lastBeepKey !== beepKey) {
        chaosRuntime.lastBeepKey = beepKey;
        playCountdownBeep(remSec);
      }
    }

    if (remSec <= 0 && deadline > 0 && isMyTurn() && !state.chaosBurnPauseUntil) {
      const lockKey = state.round + '_' + state.currentPlayerIndex + '_' + deadline;
      if (chaosRuntime.autoZeroLock !== lockKey) {
        chaosRuntime.autoZeroLock = lockKey;
        triggerChaosTimeoutZero();
      }
    }
    return;
  }

  if (burnOverlay) burnOverlay.classList.add('hidden');

  if (state.mode === 'online' && Number(state.turnTimeLimit) > 0 && state.classicTurnDeadline > 0) {
    const deadline = state.classicTurnDeadline;
    const remSec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    timerPill.textContent = '⏱ ' + remSec + ' с';
    timerPill.classList.toggle('is-urgent', remSec <= 3);

    if (remSec >= 1 && remSec <= 3 && state.round <= 13) {
      const beepKey = 'cl_' + state.round + '_' + state.currentPlayerIndex + '_' + deadline + '_' + remSec;
      if (chaosRuntime.lastBeepKey !== beepKey) {
        chaosRuntime.lastBeepKey = beepKey;
        playCountdownBeep(remSec);
      }
    }

    if (remSec <= 0 && isMyTurn() && state.round <= 13) {
      const lockKey = 'cl_' + state.round + '_' + state.currentPlayerIndex + '_' + deadline;
      if (chaosRuntime.classicAutoLock !== lockKey) {
        chaosRuntime.classicAutoLock = lockKey;
        triggerClassicTimeoutAutoPick();
      }
    }
  }
}

function triggerClassicTimeoutAutoPick() {
  if (isChaosGame() || !isMyTurn()) return;
  const player = state.players.at(state.currentPlayerIndex);
  if (!player) return;

  if (!state.hasRolledThisTurn) {
    sound.roll();
    state.rollsLeft = Math.max(0, state.rollsLeft - 1);
    state.hasRolledThisTurn = true;
    for (let i = 0; i < state.dice.length; i++) {
      state.dice[i] = Math.floor(Math.random() * 6) + 1;
    }
  }

  const bestCatId = typeof pickBestAvailableCategory === 'function'
    ? pickBestAvailableCategory(player, state.dice)
    : null;
  if (!bestCatId) return;

  const catObj = CATEGORIES.find(c => c.id === bestCatId);
  showToast('⏰ Время вышло! Авто-выбор: «' + (catObj ? catObj.name : bestCatId) + '»');
  selectCategory(bestCatId, false);
}

function triggerChaosTimeoutZero() {
  if (!isChaosGame() || !isMyTurn()) return;
  const player = state.players.at(state.currentPlayerIndex);
  if (!player) return;
  if (!player.scores) player.scores = {};
  const burned = Array.isArray(player.burnedCats) ? player.burnedCats : Array.of();

  const emptyCats = CATEGORIES.filter(c => typeof player.scores[c.id] !== 'number' && !burned.includes(c.id));
  if (!emptyCats.length) return;

  const picked = emptyCats.at(Math.floor(Math.random() * emptyCats.length));
  state.hasRolledThisTurn = true;
  showToast('⏰ Время вышло! Записан 0 в «' + picked.name + '»');
  selectCategory(picked.id, true);
}

function applyChaosBurnStep(playersArr) {
  playersArr.forEach(pl => {
    if (!pl.scores) pl.scores = {};
    if (!Array.isArray(pl.burnedCats)) pl.burnedCats = Array.of();
    const remaining = CATEGORIES.filter(c => !pl.burnedCats.includes(c.id));
    if (remaining.length <= 7) return;

    const victim = remaining.at(Math.floor(Math.random() * remaining.length));
    pl.burnedCats.push(victim.id);
    if (typeof pl.scores[victim.id] === 'number') {
      delete pl.scores[victim.id];
    }
  });
}

function startMatchTimersLoop() {
  if (chaosRuntime.turnInterval) clearInterval(chaosRuntime.turnInterval);
  chaosRuntime.turnInterval = setInterval(() => {
    if (!document.getElementById('screen-game')?.classList.contains('active')) return;
    updateMatchCountdownTick();
  }, 200);
}

async function voteSkipChaosIntro() {
  if (!net.roomCode || !net.myId) return;
  chaosRuntime.introMyVoted = true;
  const btn = document.getElementById('btn-chaos-skip-intro');
  if (btn) {
    btn.disabled = true;
    const nextCnt = Math.min(chaosRuntime.introMembersCount, chaosRuntime.introVotesCount + 1);
    btn.textContent = '⏩ ПРОПУСТИТЬ (' + nextCnt + '/' + chaosRuntime.introMembersCount + ')';
  }
  try {
    await rtdb.ref('rooms/' + net.roomCode + '/chaosIntro/votes/' + net.myId).set(true);
    await rtdb.ref('rooms/' + net.roomCode + '/updatedAt').set(firebase.database.ServerValue.TIMESTAMP);
  } catch (e) {
    chaosRuntime.introMyVoted = false;
    if (btn) btn.disabled = false;
  }
}

function handleChaosIntroSync(roomData) {
  const banner = document.getElementById('chaos-intro-banner');
  if (!banner) return;

  const intro = roomData.chaosIntro;
  const wasIntroActive = document.body.classList.contains('chaos-intro-active');
  if (!intro || roomData.status !== 'chaos_intro') {
    banner.classList.add('hidden');
    chaosRuntime.introFlyActive = false;
    chaosRuntime.introSkipShortened = false;
    document.body.classList.remove('chaos-intro-active');
    if (wasIntroActive && typeof syncScene3DDice === 'function') syncScene3DDice(false);
    if (chaosRuntime.introInterval) {
      clearInterval(chaosRuntime.introInterval);
      chaosRuntime.introInterval = null;
    }
    return;
  }

  document.getElementById('modal-mode-setup')?.classList.remove('active');
  document.getElementById('modal-invite-friends')?.classList.remove('active');
  document.getElementById('modal-gameover')?.classList.remove('active');
  document.getElementById('screen-setup')?.classList.remove('active');
  const gameEl = document.getElementById('screen-game');
  gameEl?.classList.remove('is-physical-mode');
  gameEl?.classList.add('active');
  document.body.classList.add('in-game-mode', 'chaos-intro-active');

  if (typeof syncScene3DDice === 'function') syncScene3DDice(false);

  const nowTs = Date.now();
  const activeMembers = Object.values(roomData.members || {}).filter(m => {
    if (!m) return false;
    if (typeof isMemberActive === 'function') return isMemberActive(m, nowTs);
    return !m.disconnectedAt;
  });
  const activeIds = new Set(activeMembers.map(m => m.id));
  const membersCount = Math.max(2, activeMembers.length);

  const votesMap = intro.votes || {};
  const votesCount = Object.keys(votesMap).filter(uid => votesMap[uid] && (activeIds.size === 0 || activeIds.has(uid))).length;
  const myVoted = Boolean(votesMap[net.myId]);

  chaosRuntime.introFlyActive = true;
  chaosRuntime.introEndAt = Number(intro.endAt) || (nowTs + 10000);
  chaosRuntime.introVotesCount = votesCount;
  chaosRuntime.introMembersCount = membersCount;
  chaosRuntime.introMyVoted = myVoted;
  banner.classList.remove('hidden');

  if (votesCount >= membersCount && (chaosRuntime.introEndAt - nowTs) > 3200 && !chaosRuntime.introSkipShortened) {
    chaosRuntime.introSkipShortened = true;
    const shortenedEnd = nowTs + 3000;
    chaosRuntime.introEndAt = shortenedEnd;
    rtdb.ref('rooms/' + net.roomCode + '/chaosIntro/endAt').set(shortenedEnd).catch(() => {});
  }

  const skipBtn = document.getElementById('btn-chaos-skip-intro');
  const cdEl = document.getElementById('chaos-intro-countdown');
  const subEl = document.getElementById('chaos-intro-sub');

  const updateIntroFrame = () => {
    const now = Date.now();
    const remMs = Math.max(0, chaosRuntime.introEndAt - now);
    const remSec = Math.ceil(remMs / 1000);
    const inFinalThree = remSec <= 3;

    if (inFinalThree && remSec >= 1 && remSec <= 3) {
      const introBeep = 'intro_' + chaosRuntime.introEndAt + '_' + remSec;
      if (chaosRuntime.lastBeepKey !== introBeep) {
        chaosRuntime.lastBeepKey = introBeep;
        playCountdownBeep(remSec);
      }
    }

    if (skipBtn) {
      skipBtn.disabled = chaosRuntime.introMyVoted || inFinalThree;
      skipBtn.textContent = inFinalThree
        ? 'ОТМЕНА НЕДОСТУПНА'
        : ('⏩ ПРОПУСТИТЬ (' + chaosRuntime.introVotesCount + '/' + chaosRuntime.introMembersCount + ')');
    }

    if (cdEl) {
      if (inFinalThree && remSec > 0) {
        cdEl.textContent = String(remSec);
        cdEl.classList.remove('hidden');
      } else {
        cdEl.classList.add('hidden');
      }
    }

    if (subEl) {
      subEl.textContent = inFinalThree
        ? 'Приготовьтесь! Старт через...'
        : '7 раундов • 10 сек на ход • Сгорание ячеек и ивенты!';
    }

    if (net.isHost && remMs <= 0 && !net.restarting) {
      net.restarting = true;
      launchChaosMatchAfterIntro().finally(() => { net.restarting = false; });
    }
  };

  updateIntroFrame();
  if (!chaosRuntime.introInterval) {
    chaosRuntime.introInterval = setInterval(updateIntroFrame, 200);
  }
}

async function launchChaosMatchAfterIntro() {
  if (!net.isHost || !net.roomCode) return;
  const roomRef = rtdb.ref('rooms/' + net.roomCode);
  const data = (await roomRef.get()).val();
  if (!data || !data.members) return;

  const now = Date.now();
  const entries = Object.values(data.members).filter(m => isMemberActive(m, now)).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  if (entries.length < 2) return;

  const colors = assignRandomColors(entries.length);
  const players = entries.map((m, i) => ({
    peerId: m.id,
    name: m.name,
    color: colors.at(i),
    equipped: m.equipped || { diceSkin: 'classic', diceVariant: '', nickEffect: 'default', fxVariant: '', nickEmoji: '', emVariant: '' },
    stats: m.stats || null,
    scores: {},
    burnedCats: Array.of(),
    yahtzeeBonus: 0
  }));

  const turnRoll = rollChaosTurnEvents(1, players.at(0));
  const initDice = Array.from({ length: turnRoll.diceCount }, () => 1);
  const initHeld = Array.from({ length: turnRoll.diceCount }, () => false);

  await roomRef.update({
    status: 'playing',
    chaosIntro: null,
    updatedAt: firebase.database.ServerValue.TIMESTAMP,
    rematchVotes: null,
    reaction: null,
    gameState: {
      gameId: 'chaos_' + Date.now(),
      gameVariant: 'chaos',
      players,
      currentPlayerIndex: 0,
      round: 1,
      dice: initDice,
      held: initHeld,
      rollsLeft: 3,
      hasRolledThisTurn: false,
      chaosEvents: turnRoll.events,
      chaosRedCell: turnRoll.redCell,
      chaosFlipDeg: turnRoll.flipDeg,
      chaosTurnDeadline: Date.now() + 10000,
      chaosBurnPauseUntil: 0,
      lastScoredCell: '',
      lastMoveCell: '',
      lastScoredPlayerIdx: -1,
      animate: false,
      toastMsg: '🌀 ХАОС НАЧАЛСЯ! Ходит ' + players.at(0).name
    }
  });
}

async function grantChaosDailyBonusIfEligible(boxEl) {
  if (!isChaosGame() || !isUserLoggedIn()) return;
  const today = new Date().toISOString().slice(0, 10);
  const p = authState.profile;
  if (p.chaosDailyBonusDate === today) return;

  await rtdb.ref('users/' + authState.user.uid).update({
    money: (p.money || 0) + 250,
    xp: (p.xp || 0) + 250,
    chaosDailyBonusDate: today
  }).catch(() => {});

  if (boxEl) {
    boxEl.classList.remove('hidden');
    boxEl.insertAdjacentHTML(
      'beforeend',
      '<div class="match-rewards-row" style="color:#FACC15;margin-top:4px;"><span>🌀 Ежедневный бонус Хаоса:</span><strong>+250 $ • +250 XP</strong></div>'
    );
  }
}

