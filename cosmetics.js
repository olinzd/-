const RARITIES = {
  base: { id: 'base', name: 'Базовая', rank: 1, color: '#3B82F6', weight: 70, compMoney: 40, compXp: 50 },
  rare: { id: 'rare', name: 'Редкая', rank: 2, color: '#A855F7', weight: 20, compMoney: 80, compXp: 120 },
  elite: { id: 'elite', name: 'Элитная', rank: 3, color: '#EC4899', weight: 7.5, compMoney: 150, compXp: 250 },
  exceptional: { id: 'exceptional', name: 'Исключительная', rank: 4, color: '#EF4444', weight: 2.0, compMoney: 300, compXp: 500 },
  legendary: { id: 'legendary', name: 'Легендарная', rank: 5, color: '#F59E0B', weight: 0.5, compMoney: 600, compXp: 1000 }
};

const SPECIAL_VARIANTS = [
  { id: 'gold', name: 'Особая • Золото', badge: '✦ ЗОЛОТАЯ' },
  { id: 'shadow', name: 'Особая • Тень', badge: '✦ ТЕНЕВАЯ' },
  { id: 'rainbow', name: 'Особая • Радуга', badge: '✦ РАДУЖНАЯ' }
];

const SLOT_PREFIX = {
  diceSkin: 'Кости – ',
  nickEffect: 'Эффект – ',
  nickEmoji: 'Статус – '
};

const STATUS_SVGS = {
  em_whitedie: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><rect x="3" y="3" width="18" height="18" rx="4" fill="#F8FAFC" stroke="#475569" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.6" fill="#0F172A"/><circle cx="15.5" cy="8.5" r="1.6" fill="#0F172A"/><circle cx="12" cy="12" r="1.6" fill="#EF4444"/><circle cx="8.5" cy="15.5" r="1.6" fill="#0F172A"/><circle cx="15.5" cy="15.5" r="1.6" fill="#0F172A"/></svg>',
  em_plane: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><path fill="#E0F2FE" stroke="#0284C7" stroke-width="1.8" stroke-linejoin="round" d="M21 3L3 10.5l6.5 2.5L18 6.5l-6.5 8.5v5.5l3.5-3.5 4.5 2L21 3z"/></svg>',
  em_clover: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><path fill="#22C55E" stroke="#15803D" stroke-width="1.5" d="M12 11c-2-4-7-4-7 0s5 3 7 1c2 2 7 3 7-1s-5-4-7 0zm0 2c-2 2-7 1-7 5s5 4 7 0c2 4 7 4 7 0s-5-3-7-5z"/><path stroke="#15803D" stroke-width="2" stroke-linecap="round" d="M12 13v8"/></svg>',
  em_bolt: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><path fill="#FACC15" stroke="#CA8A04" stroke-width="1.5" stroke-linejoin="round" d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>',
  em_fire: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><path fill="#F97316" stroke="#C2410C" stroke-width="1.4" d="M12 2c1 4-2 6-2 9 0 1.5 1 2.5 2.5 2.5S15 12 15 10c2 2 3 4.5 3 7a6 6 0 0 1-12 0c0-4.5 3.5-8.5 6-15z"/><path fill="#FEF08A" d="M12 12c.8 1.8-.5 3-.5 4.5a2.5 2.5 0 0 0 5 0c0-2-1.8-3.5-4.5-4.5z"/></svg>',
  em_meow: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><path fill="#FDE68A" stroke="#B45309" stroke-width="1.6" stroke-linejoin="round" d="M5 9L4 3l5 3h6l5-3-1 6c1.5 1.8 2 3.8 2 6 0 4-4 6-9 6s-9-2-9-6c0-2.2.5-4.2 2-6z"/><circle cx="9" cy="13" r="1.4" fill="#1E293B"/><circle cx="15" cy="13" r="1.4" fill="#1E293B"/><path fill="#F43F5E" d="M11 15.5h2l-1 1.3z"/></svg>',
  em_demon: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><path fill="#DC2626" stroke="#7F1D1D" stroke-width="1.5" d="M6 6L4 2l4 2.5A8 8 0 0 1 16 4.5L20 2l-2 4a8 8 0 1 1-12 0z"/><path fill="#FEF08A" d="M8 12l3 1.5-2.5 1zm8 0l-3 1.5 2.5 1z"/><path stroke="#FEF08A" stroke-width="1.6" stroke-linecap="round" fill="none" d="M9 17c1.8 1.5 4.2 1.5 6 0"/></svg>',
  em_death: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="17" height="17"><path fill="#1E293B" stroke="#0F172A" stroke-width="1.2" d="M12 2C7 2 4 6.5 4 12v8l3-2 2 2 3-2 3 2 2-2 3 2v-8c0-5.5-3-10-8-10z"/><circle cx="12" cy="11" r="4.5" fill="#F8FAFC"/><circle cx="10.4" cy="10.5" r="1.1" fill="#0F172A"/><circle cx="13.6" cy="10.5" r="1.1" fill="#0F172A"/><path fill="#0F172A" d="M10.5 13.5h3v1.2h-3z"/></svg>'
};

const COSMETIC_ITEMS = [
  { id: 'dice_diy', slot: 'diceSkin', rarity: 'base', name: 'Самоделка', desc: 'Деревянные кубики' },
  { id: 'dice_puzzle', slot: 'diceSkin', rarity: 'base', name: 'Головоломка', desc: 'Разноцветные грани кубика Рубика' },
  { id: 'dice_origami', slot: 'diceSkin', rarity: 'base', name: 'Оригами', desc: 'Бумажные грани со сгибами' },
  { id: 'dice_plush', slot: 'diceSkin', rarity: 'base', name: 'Плюш', desc: 'Мягкая плюшевая текстура' },
  { id: 'fx_xmas', slot: 'nickEffect', rarity: 'base', name: 'Рождество', preview: '🎄', desc: 'Ёлочные огоньки и игрушки у ника' },
  { id: 'fx_wind', slot: 'nickEffect', rarity: 'base', name: 'Ветер', preview: '🍃', desc: 'Плавные потоки воздуха вокруг ника' },
  { id: 'em_whitedie', slot: 'nickEmoji', rarity: 'base', name: 'Белая кость', htmlIcon: STATUS_SVGS.em_whitedie, desc: 'Классический значок кубика' },
  { id: 'em_plane', slot: 'nickEmoji', rarity: 'base', name: 'Бумажный самолёт', htmlIcon: STATUS_SVGS.em_plane, desc: 'Лёгкий бумажный самолётик' },

  { id: 'dice_darkness', slot: 'diceSkin', rarity: 'rare', name: 'Темнота', desc: 'Почти чёрные угольные кости' },
  { id: 'dice_alloy', slot: 'diceSkin', rarity: 'rare', name: 'Сплав', desc: 'Холодный металлический блеск' },
  { id: 'fx_sakura', slot: 'nickEffect', rarity: 'rare', name: 'Цветущая сакура', preview: '🌸', desc: 'Падающие розовые лепестки вишни' },
  { id: 'fx_snow', slot: 'nickEffect', rarity: 'rare', name: 'Снегопад', preview: '❄️', desc: 'Мягкие снежинки на нике' },
  { id: 'fx_flame', slot: 'nickEffect', rarity: 'rare', name: 'Пламя', preview: '🔥', desc: 'Языки пламени позади ника' },
  { id: 'em_clover', slot: 'nickEmoji', rarity: 'rare', name: 'Удача', htmlIcon: STATUS_SVGS.em_clover, desc: 'Четырёхлистный клевер' },

  { id: 'dice_vice', slot: 'diceSkin', rarity: 'elite', name: 'Вайс', desc: 'Розово-бирюзовый неон заката' },
  { id: 'dice_dragster', slot: 'diceSkin', rarity: 'elite', name: 'Драгстер', desc: 'Красно-белые гоночные полосы' },
  { id: 'fx_clouds', slot: 'nickEffect', rarity: 'elite', name: 'Тучи', preview: '⛈️', desc: 'Грозовые тучи, дождь и вспышки' },
  { id: 'em_bolt', slot: 'nickEmoji', rarity: 'elite', name: 'Разряд', htmlIcon: STATUS_SVGS.em_bolt, desc: 'Электрическая молния' },

  { id: 'dice_ice', slot: 'diceSkin', rarity: 'exceptional', name: 'Лёд', desc: 'Полупрозрачный морозный лёд' },
  { id: 'fx_treasure', slot: 'nickEffect', rarity: 'exceptional', name: 'Сокровище', preview: '💰', desc: 'Медленно падающее золото и самоцветы' },

  { id: 'dice_crystal', slot: 'diceSkin', rarity: 'legendary', name: 'Кристалл', desc: 'Алмазные переливающиеся грани' },
  { id: 'dice_flame', slot: 'diceSkin', rarity: 'legendary', name: 'Пламя', desc: 'Огненные пылающие кости' },
  { id: 'dice_spark', slot: 'diceSkin', rarity: 'legendary', name: 'Разряд', desc: 'Электрические дуги по граням' },
  { id: 'dice_neon', slot: 'diceSkin', rarity: 'legendary', name: 'Неон', desc: 'Светящийся голубой неон' },
  { id: 'dice_smoke', slot: 'diceSkin', rarity: 'legendary', name: 'Дым', desc: 'Полупрозрачный дым с искорками' },
  { id: 'dice_gamecore', slot: 'diceSkin', rarity: 'legendary', name: 'Геймкор', desc: 'Голограммные голубые грани' },
  { id: 'dice_concrete', slot: 'diceSkin', rarity: 'legendary', name: 'Бетон', desc: 'Текстура мокрого асфальта' },
  { id: 'dice_python', slot: 'diceSkin', rarity: 'legendary', name: 'Альбино питон', desc: 'Белая змеиная кожа' },
  { id: 'fx_aurora', slot: 'nickEffect', rarity: 'legendary', name: 'Северное сияние', preview: '🌌', desc: 'Переливы полярного сияния' },
  { id: 'fx_lightning', slot: 'nickEffect', rarity: 'legendary', name: 'Разряд', preview: '🌩️', desc: 'Молнии вокруг ника' },
  { id: 'fx_hearts', slot: 'nickEffect', rarity: 'legendary', name: 'Симпатия', preview: '💖', desc: 'Парящие сердечки' },
  { id: 'em_fire', slot: 'nickEmoji', rarity: 'legendary', name: 'Пламя', htmlIcon: STATUS_SVGS.em_fire, desc: 'Живой огонь у ника' },
  { id: 'em_meow', slot: 'nickEmoji', rarity: 'legendary', name: 'Мяу', htmlIcon: STATUS_SVGS.em_meow, desc: 'Милый котик' },
  { id: 'em_demon', slot: 'nickEmoji', rarity: 'legendary', name: 'Демон', htmlIcon: STATUS_SVGS.em_demon, desc: 'Хитрый демон' },
  { id: 'em_death', slot: 'nickEmoji', rarity: 'legendary', name: 'Смерть', htmlIcon: STATUS_SVGS.em_death, desc: 'Череп в чёрном капюшоне' }
];

function getFullItemTitle(item) {
  if (!item) return '';
  return (SLOT_PREFIX[item.slot] || '') + item.name;
}

function buildMiniDieHtml(skinId, specialVariant) {
  const specCls = specialVariant ? (' special-' + specialVariant) : '';
  const dots = '<span class="md-pip p1"></span><span class="md-pip p3"></span><span class="md-pip p5"></span><span class="md-pip p7"></span><span class="md-pip p9"></span>';
  return '<div class="mini-skin-die-wrap dice-skin-' + skinId + specCls + '"><div class="mini-skin-die">' + dots + '</div></div>';
}

function getItemVisualHtml(item, specialVariant) {
  if (!item) return '';
  if (item.slot === 'diceSkin') {
    return buildMiniDieHtml(item.id, specialVariant);
  }
  if (item.slot === 'nickEmoji') {
    const specCls = specialVariant ? (' special-em-' + specialVariant) : '';
    return '<span class="status-preview-wrap' + specCls + '">' + (item.htmlIcon || '') + '</span>';
  }
  const specCls = specialVariant ? (' special-' + specialVariant) : '';
  return '<div class="fx-mini-badge nick-fx-' + item.id + specCls + '"><span>' + (item.preview || '✨') + '</span></div>';
}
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
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, idx) => {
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
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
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
  if (Array.isArray(profile.ownedItems)) return profile.ownedItems;
  const legacy = [];
  if (profile.inventory) {
    (profile.inventory.diceSkins || []).forEach(id => id !== 'classic' && legacy.push(id));
    (profile.inventory.nickEffects || profile.inventory.nickBgs || []).forEach(id => id !== 'default' && legacy.push(id));
    (profile.inventory.nickEmojis || []).forEach(id => id && legacy.push(id));
  }
  return legacy;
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
    if (locked) {
      specialVariant = locked;
    } else {
      const rnd = SPECIAL_VARIANTS[Math.floor(Math.random() * SPECIAL_VARIANTS.length)];
      specialVariant = rnd.id;
    }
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
  secretCard.innerHTML =
    '<div class="cpi-icon">❓</div>' +
    '<div class="cpi-name">Секретный предмет</div>' +
    '<div class="cpi-rar" style="color:#F59E0B">Легендарная</div>';
  grid.appendChild(secretCard);
}

function openCaseModal() {
  if (!authState || !authState.user || !authState.profile) {
    document.getElementById('modal-login')?.classList.add('active');
    return;
  }
  const modal = document.getElementById('modal-case');
  if (!modal) return;
  document.getElementById('case-roulette-stage')?.classList.add('hidden');
  document.getElementById('case-result-box')?.classList.add('hidden');
  document.getElementById('case-preview-stage')?.classList.remove('hidden');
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

  document.getElementById('case-result-box')?.classList.add('hidden');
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

  const cardWidth = 136;
  const viewportW = stage.clientWidth || 320;
  const jitter = Math.floor(Math.random() * 54) - 27;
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
      const nextOwned = [...owned, winDrop.invKey];
      p.ownedItems = nextOwned;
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

    const resBox = document.getElementById('case-result-box');
    if (resBox) {
      const specObj = winDrop.isSpecial ? SPECIAL_VARIANTS.find(s => s.id === winDrop.specialVariant) : null;
      const specClass = winDrop.isSpecial ? (' special-' + winDrop.specialVariant) : '';
      resBox.className = 'case-result-box' + specClass + (isDuplicate ? ' is-duplicate' : '');
      resBox.innerHTML =
        '<div class="cr-icon">' + getItemVisualHtml(winDrop.item, winDrop.isSpecial ? winDrop.specialVariant : null) + '</div>' +
        '<div class="cr-title" style="color:' + rar.color + '">' + getFullItemTitle(winDrop.item) + (specObj ? (' (' + specObj.badge + ')') : '') + '</div>' +
        '<div class="cr-desc">' + winDrop.item.desc + '</div>' +
        (isDuplicate
          ? '<div class="cr-dup-banner">♻️ ДУБЛИКАТ РАСПЫЛЁН: <strong>+' + compMoney + ' $</strong> и <strong>+' + compXp + ' XP</strong></div>'
          : '<div class="cr-new-banner">✨ НОВЫЙ ПРЕДМЕТ ДОБАВЛЕН В ИНВЕНТАРЬ!</div>');
      resBox.classList.remove('hidden');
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
    if (diceSkin === 'dice_puzzle') {
      dieEl.dataset.puzzleFace = String(profilePreviewFace);
    } else {
      delete dieEl.dataset.puzzleFace;
    }
    const pips = (typeof PIP_MAP !== 'undefined' && PIP_MAP[profilePreviewFace]) ? PIP_MAP[profilePreviewFace] : new Array(profilePreviewFace).fill(4);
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

  const nickBadge = document.getElementById('profile-nick-badge');
  const nickText = document.getElementById('profile-nickname-text');
  if (nickBadge && nickText) {
    const displayNick = p.nickname || (authState.user && authState.user.displayName) || 'Игрок';
    nickBadge.className = 'profile-nick-badge nick-fx-' + nickEffect + (fxSpec ? (' special-' + fxSpec) : '');
    nickBadge.innerHTML = '';

    const strongEl = document.createElement('strong');
    strongEl.id = 'profile-nickname-text';
    strongEl.className = 'profile-nick-val';
    strongEl.textContent = displayNick;
    nickBadge.appendChild(strongEl);

    if (emBaseId) {
      const meta = getCosmeticById(emBaseId);
      const html = meta ? (meta.htmlIcon || '') : '';
      if (html) {
        const stSpan = document.createElement('span');
        stSpan.className = 'nick-status-emoji inline-right' + (emSpec ? (' special-em-' + emSpec) : '');
        stSpan.innerHTML = html;
        nickBadge.appendChild(stSpan);
      }
    }
  }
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
ownedEntries.push({
invKey,
orderIdx,
rarityRank: rarObj.rank + (parsed.isSpecial ? 0.5 : 0),
name: getFullItemTitle(meta),
previewHtml: getItemVisualHtml(meta, specVar),
rarityColor: rarObj.color,
isSpecial: parsed.isSpecial,
variant: specVar
});
}
});
if (currentPickerSort === 'rarity') {
ownedEntries.sort((a, b) => b.rarityRank - a.rarityRank || b.orderIdx - a.orderIdx);
} else {
ownedEntries.sort((a, b) => b.orderIdx - a.orderIdx);
}
const allEntries = [
{ invKey: defaultId, name: defaultName, previewHtml: defaultPreview, rarityColor: 'var(--border-color)', isSpecial: false, variant: null },
...ownedEntries
];
grid.innerHTML = '';
allEntries.forEach(ent => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'picker-item-btn' + (ent.invKey === currentVal ? ' equipped' : '') + (ent.isSpecial ? (' special-' + ent.variant) : '');
btn.style.borderColor = ent.invKey === currentVal ? 'var(--accent-primary)' : ent.rarityColor;
btn.innerHTML =
'' + ent.previewHtml + '' +
'' + ent.name + (ent.isSpecial ? ' ✦' : '') + '';
btn.addEventListener('click', async () => {
p.equipped = Object.assign({}, p.equipped, { [slot]: ent.invKey });
await rtdb.ref('users/' + authState.user.uid + '/equipped/' + slot).set(ent.invKey).catch(() => {});
updateHotbarLabels();
renderProfileShowcase(false);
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
