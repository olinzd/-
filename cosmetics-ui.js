const CASE_PRICE = 100;
let isCaseSpinning = false;
let currentPickerSlot = 'diceSkin';
let currentPickerSort = 'rarity';
let profilePreviewFace = 5;

function playCaseSound(type) {
  if (typeof sound !== 'undefined' && !sound.enabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!window._caseAudioCtx) window._caseAudioCtx = new Ctx();
    const ctx = window._caseAudioCtx;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const masterVol = (typeof sound !== 'undefined' ? sound.volume : 0.8) * 0.35;

    if (type === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.035);
      gain.gain.setValueAtTime(masterVol * 0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (type === 'drop_new') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(masterVol, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.46);
      });
    } else if (type === 'drop_dup') {
      [440, 554.37, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(masterVol * 0.8, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    }
  } catch (e) {}
}

function getCosmeticById(itemId) {
  if (!itemId) return null;
  const baseId = itemId.split('__')[0];
  return COSMETIC_ITEMS.find(it => it.id === baseId) || null;
}

function parseInventoryKey(invKey) {
  if (!invKey || invKey === 'classic' || invKey === 'default') {
    return { baseId: invKey || '', isSpecial: false };
  }
  const parts = invKey.split('__');
  return { baseId: parts[0], isSpecial: parts[1] === 'special' };
}

function getProfileSpecialVariant(profile, baseId) {
  if (!profile || !profile.specialVariants) return null;
  return profile.specialVariants[baseId] || null;
}

function getOwnedList(profile) {
  if (!profile) return [];
  return Array.isArray(profile.ownedItems) ? profile.ownedItems : [];
}
function rollRandomCaseDrop(profile) {
  const roll = Math.random() * 100;
  let acc = 0;
  let chosenRarity = 'base';
  for (const rKey of ['base', 'rare', 'elite', 'exceptional', 'legendary']) {
    acc += RARITIES[rKey].weight;
    if (roll < acc) {
      chosenRarity = rKey;
      break;
    }
  }

  const pool = COSMETIC_ITEMS.filter(it => it.rarity === chosenRarity);
  const item = pool[Math.floor(Math.random() * pool.length)];
  const isSpecial = Math.random() < 0.10;

  let specialVariant = null;
  if (isSpecial) {
    const locked = getProfileSpecialVariant(profile, item.id);
    specialVariant = locked || SPECIAL_VARIANTS[Math.floor(Math.random() * SPECIAL_VARIANTS.length)].id;
  }

  const invKey = isSpecial ? (item.id + '__special') : item.id;
  return { item, isSpecial, specialVariant, invKey };
}

function renderCasePreviewGrid() {
  const grid = document.getElementById('case-preview-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const visibleItems = COSMETIC_ITEMS.filter(it => it.rarity !== 'legendary');
  visibleItems.forEach(it => {
    const rar = RARITIES[it.rarity];
    const card = document.createElement('div');
    card.className = 'case-preview-item rarity-' + it.rarity;
    card.style.borderColor = rar.color;
    card.innerHTML =
      '<div class="cpi-icon">' + getItemVisualHtml(it, null) + '</div>' +
      '<div class="cpi-name">' + getFullItemTitle(it) + '</div>' +
      '<div class="cpi-rar" style="color:' + rar.color + '">' + rar.name + '</div>';
    grid.appendChild(card);
  });

  const secretCard = document.createElement('div');
  secretCard.className = 'case-preview-item rarity-legendary secret-card';
  secretCard.style.borderColor = '#F59E0B';
  secretCard.innerHTML =
    '<div class="cpi-icon">❓</div>' +
    '<div class="cpi-name">Секретный предмет</div>' +
    '<div class="cpi-rar" style="color:#F59E0B">Легендарная</div>';
  grid.appendChild(secretCard);
}

function openCaseModal() {
  if (!authState || !authState.user || !authState.profile) {
    if (typeof switchHubTab === 'function') switchHubTab('profile');
    return;
  }
  const modal = document.getElementById('modal-case');
  if (!modal) return;
  document.getElementById('case-roulette-stage')?.classList.add('hidden');
  document.getElementById('case-result-overlay')?.classList.add('hidden');
  const spinBtn = document.getElementById('btn-spin-case');
  if (spinBtn) {
    spinBtn.disabled = (authState.profile.money || 0) < CASE_PRICE || isCaseSpinning;
    spinBtn.textContent = 'ОТКРЫТЬ ЗА ' + CASE_PRICE + ' $';
  }
  renderCasePreviewGrid();
  modal.classList.add('active');
}

function spawnDissolveSparks(containerEl) {
  if (!containerEl) return;
  for (let i = 0; i < 18; i++) {
    const spark = document.createElement('span');
    spark.className = 'dissolve-spark';
    const angle = (Math.PI * 2 * i) / 18;
    const dist = 45 + Math.random() * 55;
    spark.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
    spark.style.setProperty('--dy', Math.round(Math.sin(angle) * dist) + 'px');
    containerEl.appendChild(spark);
    setTimeout(() => spark.remove(), 850);
  }
}

async function spinStarterCase() {
  if (isCaseSpinning || !authState || !authState.user || !authState.profile) return;
  const p = authState.profile;
  if ((p.money || 0) < CASE_PRICE) {
    showToast('Недостаточно валюты (нужно ' + CASE_PRICE + ' $)');
    return;
  }

  isCaseSpinning = true;
  p.money -= CASE_PRICE;
  if (typeof renderProfileUI === 'function') renderProfileUI();

  const spinBtn = document.getElementById('btn-spin-case');
  const closeBtn = document.getElementById('btn-close-case');
  if (spinBtn) spinBtn.disabled = true;
  if (closeBtn) closeBtn.disabled = true;

  document.getElementById('case-result-overlay')?.classList.add('hidden');
  const stage = document.getElementById('case-roulette-stage');
  const track = document.getElementById('case-roulette-track');
  stage?.classList.remove('hidden');

  const winDrop = rollRandomCaseDrop(p);
  const owned = getOwnedList(p);
  const isDuplicate = owned.includes(winDrop.invKey);

  const totalCards = 38;
  const winIndex = 32;
  track.innerHTML = '';
  track.style.transition = 'none';
  track.style.transform = 'translateX(0px)';

  for (let i = 0; i < totalCards; i++) {
    const drop = i === winIndex ? winDrop : rollRandomCaseDrop(p);
    const rar = RARITIES[drop.item.rarity];
    const isSecret = drop.item.rarity === 'legendary' && i !== winIndex;
    const card = document.createElement('div');
    card.className = 'roulette-card rarity-' + drop.item.rarity + (drop.isSpecial && !isSecret ? (' special-' + drop.specialVariant) : '');
    card.style.borderColor = rar.color;
    card.innerHTML =
      '<div class="rc-icon">' + (isSecret ? '❓' : getItemVisualHtml(drop.item, drop.isSpecial ? drop.specialVariant : null)) + '</div>' +
      '<div class="rc-name">' + (isSecret ? 'Секретный предмет' : getFullItemTitle(drop.item)) + '</div>' +
      '<div class="rc-badge" style="color:' + rar.color + '">' + (drop.isSpecial && !isSecret ? '✦ ОСОБАЯ' : rar.name) + '</div>';
    track.appendChild(card);
  }

  const cardWidth = 132;
  const viewportW = stage.clientWidth || 320;
  const jitter = Math.floor(Math.random() * 50) - 25;
  const targetX = -(winIndex * cardWidth - (viewportW / 2) + (cardWidth / 2) + jitter);

  let lastTickIdx = -1;
  const spinDuration = 4200;
  const startTs = performance.now();

  function tickSoundLoop(now) {
    const elapsed = now - startTs;
    const progress = Math.min(1, elapsed / spinDuration);
    const eased = 1 - Math.pow(1 - progress, 4);
    const curX = targetX * eased;
    const curIdx = Math.floor(Math.abs(curX) / cardWidth);
    if (curIdx !== lastTickIdx) {
      lastTickIdx = curIdx;
      playCaseSound('tick');
    }
    if (progress < 1) requestAnimationFrame(tickSoundLoop);
  }

  requestAnimationFrame(() => {
    track.style.transition = 'transform ' + spinDuration + 'ms cubic-bezier(0.12, 0.85, 0.18, 1)';
    track.style.transform = 'translateX(' + targetX + 'px)';
    requestAnimationFrame(tickSoundLoop);
  });

  setTimeout(async () => {
    const rar = RARITIES[winDrop.item.rarity];
    let compMoney = 0;
    let compXp = 0;

    if (isDuplicate) {
      const mult = winDrop.isSpecial ? 2 : 1;
      compMoney = rar.compMoney * mult;
      compXp = rar.compXp * mult;
      p.money = (p.money || 0) + compMoney;
      p.xp = (p.xp || 0) + compXp;
      playCaseSound('drop_dup');
    } else {
      p.ownedItems = [...owned, winDrop.invKey];
      if (winDrop.isSpecial && winDrop.specialVariant) {
        p.specialVariants = Object.assign({}, p.specialVariants, { [winDrop.item.id]: winDrop.specialVariant });
      }
      playCaseSound('drop_new');
      if (winDrop.item.rarity === 'legendary' || winDrop.item.rarity === 'exceptional') {
        if (typeof launchConfetti === 'function') launchConfetti();
      }
    }

    await rtdb.ref('users/' + authState.user.uid).update({
      money: p.money,
      xp: p.xp || 0,
      ownedItems: p.ownedItems || [],
      specialVariants: p.specialVariants || {}
    }).catch(() => {});

    if (typeof renderProfileUI === 'function') renderProfileUI();

    const overlay = document.getElementById('case-result-overlay');
    const resBox = document.getElementById('case-result-box');
    if (overlay && resBox) {
      const specObj = winDrop.isSpecial ? SPECIAL_VARIANTS.find(s => s.id === winDrop.specialVariant) : null;
      const specClass = winDrop.isSpecial ? (' special-' + winDrop.specialVariant) : '';
      resBox.className = 'case-result-box rarity-' + winDrop.item.rarity + specClass + (isDuplicate ? ' is-duplicate' : '');
      resBox.style.borderColor = rar.color;
      resBox.innerHTML =
        '<div class="cr-icon">' + getItemVisualHtml(winDrop.item, winDrop.isSpecial ? winDrop.specialVariant : null) + '</div>' +
        '<div class="cr-title" style="color:' + rar.color + '">' + getFullItemTitle(winDrop.item) + (specObj ? (' (' + specObj.badge + ')') : '') + '</div>' +
        '<div class="cr-desc">' + winDrop.item.desc + '</div>' +
        (isDuplicate
          ? '<div class="cr-dup-banner">♻️ ДУБЛИКАТ РАСПЫЛЁН: <strong>+' + compMoney + ' $</strong> и <strong>+' + compXp + ' XP</strong></div>'
          : '<div class="cr-new-banner">✨ ДОБАВЛЕНО В ИНВЕНТАРЬ!</div>');
      overlay.classList.remove('hidden');
      if (isDuplicate) spawnDissolveSparks(resBox);
    }

    isCaseSpinning = false;
    if (spinBtn) {
      spinBtn.disabled = (p.money || 0) < CASE_PRICE;
      spinBtn.textContent = 'ОТКРЫТЬ ЕЩЁ (' + CASE_PRICE + ' $)';
    }
    if (closeBtn) closeBtn.disabled = false;
  }, spinDuration + 180);
}
function renderProfileShowcase(animate = false) {
  if (!authState || !authState.profile) return;
  const p = authState.profile;
  const eq = p.equipped || {};

  const dRaw = eq.diceSkin || 'classic';
  const dParts = dRaw.split('__');
  const diceSkin = dParts[0];
  const diceSpec = dParts[1] === 'special' ? (getProfileSpecialVariant(p, diceSkin) || 'gold') : '';

  const previewWrap = document.getElementById('profile-dice-preview');
  const dieEl = document.getElementById('profile-demo-die');
  if (previewWrap && dieEl) {
    previewWrap.className = 'profile-dice-preview dice-skin-' + diceSkin + (diceSpec ? (' special-' + diceSpec) : '');
    dieEl.innerHTML = '';
    dieEl.dataset.face = String(profilePreviewFace);

    const pips = (typeof PIP_MAP !== 'undefined' && PIP_MAP[profilePreviewFace])
      ? PIP_MAP[profilePreviewFace]
      : new Array(profilePreviewFace).fill(4);
    for (let c = 0; c < 9; c++) {
      const span = document.createElement('span');
      if (pips.includes(c)) span.className = 'pip';
      dieEl.appendChild(span);
    }
    if (animate) {
      dieEl.classList.remove('rolling');
      void dieEl.offsetWidth;
      dieEl.classList.add('rolling');
    }
  }

  const fRaw = eq.nickEffect || eq.nickBg || 'default';
  const fParts = fRaw.split('__');
  const nickEffect = fParts[0];
  const fxSpec = fParts[1] === 'special' ? (getProfileSpecialVariant(p, nickEffect) || 'gold') : '';

  const eRaw = eq.nickEmoji || '';
  const eParts = eRaw.split('__');
  const emBaseId = eParts[0];
  const emSpec = eParts[1] === 'special' ? (getProfileSpecialVariant(p, emBaseId) || 'gold') : '';

  const displayNick = p.nickname || (authState.user && authState.user.displayName) || 'Игрок';
  const nickBadge = document.getElementById('profile-nick-badge');
  if (nickBadge) {
    nickBadge.className = 'profile-nick-badge nick-fx-' + nickEffect + (fxSpec ? (' special-' + fxSpec) : '');
    nickBadge.innerHTML = '';

    if (nickEffect && nickEffect !== 'default') {
      nickBadge.insertAdjacentHTML('beforeend', buildNickEffectLayerHtml(nickEffect, fxSpec, 7));
    }

    const strongEl = document.createElement('strong');
    strongEl.id = 'profile-nickname-text';
    strongEl.className = 'profile-nick-val';
    strongEl.style.position = 'relative';
    strongEl.style.zIndex = '2';
    strongEl.textContent = displayNick;
    nickBadge.appendChild(strongEl);

    if (emBaseId) {
      const stSpan = document.createElement('span');
      stSpan.className = 'nick-status-emoji inline-right' + (emSpec ? (' special-em-' + emSpec) : '');
      stSpan.style.position = 'relative';
      stSpan.style.zIndex = '2';
      stSpan.innerHTML = getStatusIconHtml(emBaseId);
      nickBadge.appendChild(stSpan);
    }
  }

  const mobDie = document.getElementById('mob-shop-mini-die');
  const mobNick = document.getElementById('mob-shop-nick');
  if (mobDie) mobDie.innerHTML = buildMiniDieHtml(diceSkin, diceSpec);
  if (mobNick) mobNick.textContent = displayNick;
}

function rollProfilePreviewDie() {
  if (typeof sound !== 'undefined') sound.roll();
  let next = Math.floor(Math.random() * 6) + 1;
  if (next === profilePreviewFace) next = (next % 6) + 1;
  profilePreviewFace = next;
  renderProfileShowcase(true);
}

function renderEquipPickerItems() {
  if (!authState || !authState.user || !authState.profile) return;
  const grid = document.getElementById('hotbar-picker-grid');
  if (!grid) return;

  const slot = currentPickerSlot;
  const p = authState.profile;
  const owned = getOwnedList(p);
  const equipped = p.equipped || {};
  const currentVal = equipped[slot] || (slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '');

  document.querySelectorAll('.picker-sort-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sort === currentPickerSort);
  });

  const defaultId = slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '';
  const defaultName = slot === 'diceSkin' ? 'Кости – Классика' : slot === 'nickEffect' ? 'Без эффекта' : 'Без статуса';
  const defaultPreview = slot === 'diceSkin' ? buildMiniDieHtml('classic', null) : '◻️';

  const ownedEntries = [];
  owned.forEach((invKey, orderIdx) => {
    const parsed = parseInventoryKey(invKey);
    const meta = getCosmeticById(parsed.baseId);
    if (meta && meta.slot === slot) {
      const rarObj = RARITIES[meta.rarity] || RARITIES.base;
      const specVar = parsed.isSpecial ? getProfileSpecialVariant(p, parsed.baseId) : null;
      const dropChance = getItemDropChance(meta, parsed.isSpecial);
      ownedEntries.push({
        invKey,
        orderIdx,
        dropChance,
        rarityId: meta.rarity,
        name: getFullItemTitle(meta),
        previewHtml: getItemVisualHtml(meta, specVar),
        rarityColor: rarObj.color,
        isSpecial: parsed.isSpecial,
        variant: specVar
      });
    }
  });

  if (currentPickerSort === 'rarity') {
    ownedEntries.sort((a, b) => a.dropChance - b.dropChance || b.orderIdx - a.orderIdx);
  } else {
    ownedEntries.sort((a, b) => b.orderIdx - a.orderIdx);
  }

  const allEntries = [
    { invKey: defaultId, name: defaultName, previewHtml: defaultPreview, rarityId: 'base', rarityColor: 'var(--border-color)', isSpecial: false, variant: null },
    ...ownedEntries
  ];

  grid.innerHTML = '';
  allEntries.forEach(ent => {
    const isEquipped = ent.invKey === currentVal;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-item-btn rarity-' + ent.rarityId + (ent.isSpecial ? (' special-' + ent.variant) : '');
    btn.style.borderColor = ent.rarityColor;
    btn.innerHTML =
      (isEquipped ? '<span class="picker-check-badge">✓</span>' : '') +
      '<div class="pi-icon">' + ent.previewHtml + '</div>' +
      '<span class="pi-name">' + ent.name + (ent.isSpecial ? ' ✦' : '') + '</span>';
    btn.addEventListener('click', async () => {
      p.equipped = Object.assign({}, p.equipped, { [slot]: ent.invKey });
      await rtdb.ref('users/' + authState.user.uid + '/equipped/' + slot).set(ent.invKey).catch(() => {});
      updateHotbarLabels();
      if (typeof renderDice === 'function') renderDice(false);
      document.getElementById('hotbar-picker-popover')?.classList.add('hidden');
      showToast('Экипировано: ' + ent.name);
    });
    grid.appendChild(btn);
  });
}

function openEquipPicker(slot) {
  if (!authState || !authState.user || !authState.profile) return;
  const picker = document.getElementById('hotbar-picker-popover');
  const titleEl = document.getElementById('hotbar-picker-title');
  if (!picker) return;

  currentPickerSlot = slot;
  const titles = { diceSkin: 'ИНВЕНТАРЬ: КОСТИ', nickEffect: 'ИНВЕНТАРЬ: ЭФФЕКТЫ', nickEmoji: 'ИНВЕНТАРЬ: СТАТУСЫ' };
  if (titleEl) titleEl.textContent = titles[slot] || 'ИНВЕНТАРЬ';

  renderEquipPickerItems();
  picker.classList.remove('hidden');
}

function updateHotbarLabels() {
  if (!authState || !authState.profile) return;
  const eq = authState.profile.equipped || {};
  const map = {
    diceSkin: eq.diceSkin || 'classic',
    nickEffect: eq.nickEffect || eq.nickBg || 'default',
    nickEmoji: eq.nickEmoji || ''
  };

  Object.keys(map).forEach(slot => {
    const lbl = document.getElementById('hotbar-lbl-' + slot);
    if (!lbl) return;
    const val = map[slot];
    if (!val || val === 'classic' || val === 'default') {
      lbl.textContent = slot === 'diceSkin' ? 'Классика' : 'Нет';
      return;
    }
    const parsed = parseInventoryKey(val);
    const meta = getCosmeticById(parsed.baseId);
    lbl.textContent = meta ? (meta.name + (parsed.isSpecial ? ' ✦' : '')) : 'Классика';
  });
  renderProfileShowcase(false);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-buy-case-1')?.addEventListener('click', openCaseModal);
  document.getElementById('btn-close-case')?.addEventListener('click', () => document.getElementById('modal-case')?.classList.remove('active'));
  document.getElementById('btn-spin-case')?.addEventListener('click', spinStarterCase);
  document.getElementById('btn-close-picker')?.addEventListener('click', () => document.getElementById('hotbar-picker-popover')?.classList.add('hidden'));
  document.getElementById('profile-dice-preview')?.addEventListener('click', rollProfilePreviewDie);

  document.getElementById('case-result-overlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'case-result-overlay') {
      e.currentTarget.classList.add('hidden');
    }
  });

  document.querySelectorAll('.picker-sort-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentPickerSort = btn.dataset.sort;
      renderEquipPickerItems();
    });
  });

  document.querySelectorAll('.hotbar-slot').forEach(btn => {
    btn.addEventListener('click', () => openEquipPicker(btn.dataset.slot));
  });
});
