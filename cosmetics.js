const RARITIES = {
  base: { id: 'base', name: 'Базовая', color: '#3B82F6', weight: 70, compMoney: 40, compXp: 50 },
  rare: { id: 'rare', name: 'Редкая', color: '#A855F7', weight: 20, compMoney: 80, compXp: 120 },
  elite: { id: 'elite', name: 'Элитная', color: '#EC4899', weight: 7.5, compMoney: 150, compXp: 250 },
  exceptional: { id: 'exceptional', name: 'Исключительная', color: '#EF4444', weight: 2.0, compMoney: 300, compXp: 500 },
  legendary: { id: 'legendary', name: 'Легендарная', color: '#F59E0B', weight: 0.5, compMoney: 600, compXp: 1000 }
};

const SPECIAL_VARIANTS = [
  { id: 'gold', name: 'Особая • Золото', badge: '✦ ЗОЛОТАЯ' },
  { id: 'shadow', name: 'Особая • Тень', badge: '✦ ТЕНЕВАЯ' },
  { id: 'rainbow', name: 'Особая • Радуга', badge: '✦ РАДУЖНАЯ' }
];

const DEATH_HOOD_SVG = '<svg class="custom-death-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="#1E293B" d="M12 2C7 2 4 6.5 4 12v8l3-2 2 2 3-2 3 2 2-2 3 2v-8c0-5.5-3-10-8-10z"/><circle cx="12" cy="11" r="4.5" fill="#F8FAFC"/><circle cx="10.4" cy="10.5" r="1.1" fill="#0F172A"/><circle cx="13.6" cy="10.5" r="1.1" fill="#0F172A"/><path fill="#0F172A" d="M10.5 13.5h3v1.2h-3z"/></svg>';

const COSMETIC_ITEMS = [
  // Базовые (8)
  { id: 'dice_diy', slot: 'diceSkin', rarity: 'base', name: 'Самоделка', preview: '🪵', desc: 'Деревянные кубики' },
  { id: 'dice_puzzle', slot: 'diceSkin', rarity: 'base', name: 'Головоломка', preview: '🟥', desc: 'Яркий пластик в стиле кубика Рубика' },
  { id: 'dice_origami', slot: 'diceSkin', rarity: 'base', name: 'Оригами', preview: '📄', desc: 'Бумажные грани со сгибами' },
  { id: 'dice_plush', slot: 'diceSkin', rarity: 'base', name: 'Плюш', preview: '🧸', desc: 'Мягкая плюшевая текстура' },
  { id: 'fx_xmas', slot: 'nickEffect', rarity: 'base', name: 'Рождество', preview: '🎄', desc: 'Ёлочные огоньки и игрушки у ника' },
  { id: 'fx_wind', slot: 'nickEffect', rarity: 'base', name: 'Ветер', preview: '🍃', desc: 'Плавные потоки воздуха вокруг ника' },
  { id: 'em_whitedie', slot: 'nickEmoji', rarity: 'base', name: 'Белая кость', preview: '🎲', icon: '🎲', desc: 'Классический значок кубика' },
  { id: 'em_plane', slot: 'nickEmoji', rarity: 'base', name: 'Бумажный самолёт', preview: '🛩️', icon: '🛩️', desc: 'Лёгкий бумажный самолётик' },

  // Редкие (6)
  { id: 'dice_darkness', slot: 'diceSkin', rarity: 'rare', name: 'Темнота', preview: '🌑', desc: 'Почти чёрные угольные кости' },
  { id: 'dice_alloy', slot: 'diceSkin', rarity: 'rare', name: 'Сплав', preview: '⚙️', desc: 'Холодный металлический блеск' },
  { id: 'fx_sakura', slot: 'nickEffect', rarity: 'rare', name: 'Цветущая сакура', preview: '🌸', desc: 'Падающие розовые лепестки вишни' },
  { id: 'fx_snow', slot: 'nickEffect', rarity: 'rare', name: 'Снегопад', preview: '❄️', desc: 'Мягкие снежинки на нике' },
  { id: 'fx_flame', slot: 'nickEffect', rarity: 'rare', name: 'Пламя', preview: '🔥', desc: 'Языки пламени позади ника' },
  { id: 'em_clover', slot: 'nickEmoji', rarity: 'rare', name: 'Удача', preview: '🍀', icon: '🍀', desc: 'Четырёхлистный клевер' },

  // Элитные (4)
  { id: 'dice_vice', slot: 'diceSkin', rarity: 'elite', name: 'Вайс', preview: '🌴', desc: 'Розово-бирюзовый неон заката' },
  { id: 'dice_dragster', slot: 'diceSkin', rarity: 'elite', name: 'Драгстер', preview: '🏎️', desc: 'Красно-белые гоночные полосы' },
  { id: 'fx_clouds', slot: 'nickEffect', rarity: 'elite', name: 'Тучи', preview: '⛈️', desc: 'Грозовые тучи, дождь и вспышки' },
  { id: 'em_bolt', slot: 'nickEmoji', rarity: 'elite', name: 'Разряд', preview: '⚡', icon: '⚡', desc: 'Электрическая молния' },

  // Исключительные (2)
  { id: 'dice_ice', slot: 'diceSkin', rarity: 'exceptional', name: 'Лёд', preview: '🧊', desc: 'Полупрозрачный морозный лёд' },
  { id: 'fx_treasure', slot: 'nickEffect', rarity: 'exceptional', name: 'Сокровище', preview: '💰', desc: 'Медленно падающее золото и самоцветы' },

  // Легендарные — скрыты в превью кейса за ? (15)
  { id: 'dice_crystal', slot: 'diceSkin', rarity: 'legendary', name: 'Кристалл', preview: '💎', desc: 'Алмазные переливающиеся грани' },
  { id: 'dice_flame', slot: 'diceSkin', rarity: 'legendary', name: 'Пламя', preview: '🔥', desc: 'Огненные пылающие кости' },
  { id: 'dice_spark', slot: 'diceSkin', rarity: 'legendary', name: 'Разряд', preview: '⚡', desc: 'Электрические дуги по граням' },
  { id: 'dice_neon', slot: 'diceSkin', rarity: 'legendary', name: 'Неон', preview: '💠', desc: 'Светящийся голубой неон' },
  { id: 'dice_smoke', slot: 'diceSkin', rarity: 'legendary', name: 'Дым', preview: '🌫️', desc: 'Полупрозрачный дым с искорками' },
  { id: 'dice_gamecore', slot: 'diceSkin', rarity: 'legendary', name: 'Геймкор', preview: '🕹️', desc: 'Голограммные голубые грани' },
  { id: 'dice_concrete', slot: 'diceSkin', rarity: 'legendary', name: 'Бетон', preview: '🛣️', desc: 'Текстура мокрого асфальта' },
  { id: 'dice_python', slot: 'diceSkin', rarity: 'legendary', name: 'Альбино питон', preview: '🐍', desc: 'Белая змеиная кожа' },
  { id: 'fx_aurora', slot: 'nickEffect', rarity: 'legendary', name: 'Северное сияние', preview: '🌌', desc: 'Переливы полярного сияния' },
  { id: 'fx_lightning', slot: 'nickEffect', rarity: 'legendary', name: 'Разряд', preview: '🌩️', desc: 'Молнии вокруг ника' },
  { id: 'fx_hearts', slot: 'nickEffect', rarity: 'legendary', name: 'Симпатия', preview: '💖', desc: 'Парящие сердечки' },
  { id: 'em_fire', slot: 'nickEmoji', rarity: 'legendary', name: 'Пламя', preview: '🔥', icon: '🔥', desc: 'Живой огонь у ника' },
  { id: 'em_meow', slot: 'nickEmoji', rarity: 'legendary', name: 'Мяу', preview: '🐱', icon: '🐱', desc: 'Милый котик' },
  { id: 'em_demon', slot: 'nickEmoji', rarity: 'legendary', name: 'Демон', preview: '😈', icon: '😈', desc: 'Хитрый демон' },
  { id: 'em_death', slot: 'nickEmoji', rarity: 'legendary', name: 'Смерть', preview: '💀', htmlIcon: DEATH_HOOD_SVG, desc: 'Череп в чёрном капюшоне' }
];
const CASE_PRICE = 100;
let isCaseSpinning = false;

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
      '<div class="cpi-icon">' + (it.htmlIcon || it.preview) + '</div>' +
      '<div class="cpi-name">' + it.name + '</div>' +
      '<div class="cpi-rar" style="color:' + rar.color + '">' + rar.name + '</div>';
    grid.appendChild(card);
  });

  const secretCard = document.createElement('div');
  secretCard.className = 'case-preview-item rarity-legendary secret-card';
  secretCard.innerHTML =
    '<div class="cpi-icon">❓</div>' +
    '<div class="cpi-name">Секретный предмет</div>' +
    '<div class="cpi-rar" style="color:#F59E0B">Легендарная • 0.5%</div>';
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

  document.getElementById('case-preview-stage')?.classList.add('hidden');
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
      '<div class="rc-icon">' + (isSecret ? '❓' : (drop.item.htmlIcon || drop.item.preview)) + '</div>' +
      '<div class="rc-name">' + (isSecret ? '???' : drop.item.name) + '</div>' +
      '<div class="rc-badge" style="color:' + rar.color + '">' + (drop.isSpecial && !isSecret ? '✦ ОСОБАЯ' : rar.name) + '</div>';
    track.appendChild(card);
  }

  const cardWidth = 128;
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
      if (typeof sound !== 'undefined') sound.tick();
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
      if (typeof sound !== 'undefined') sound.score();
    } else {
      const nextOwned = [...owned, winDrop.invKey];
      p.ownedItems = nextOwned;
      if (winDrop.isSpecial && winDrop.specialVariant) {
        p.specialVariants = Object.assign({}, p.specialVariants, { [winDrop.item.id]: winDrop.specialVariant });
      }
      if (typeof sound !== 'undefined') sound.win();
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
        '<div class="cr-icon">' + (winDrop.item.htmlIcon || winDrop.item.preview) + '</div>' +
        '<div class="cr-title" style="color:' + rar.color + '">' + winDrop.item.name + (specObj ? (' (' + specObj.badge + ')') : '') + '</div>' +
        '<div class="cr-desc">' + winDrop.item.desc + '</div>' +
        (isDuplicate
          ? '<div class="cr-dup-banner">♻️ ДУБЛИКАТ РАСПЫЛЁН: <strong>+' + compMoney + ' $</strong> и <strong>+' + compXp + ' XP</strong></div>'
          : '<div class="cr-new-banner">✨ НОВЫЙ ПРЕДМЕТ ДОБАВЛЕН В ИНВЕНТАРЬ!</div>');
      resBox.classList.remove('hidden');
    }

    isCaseSpinning = false;
    if (spinBtn) {
      spinBtn.disabled = (p.money || 0) < CASE_PRICE;
      spinBtn.textContent = 'ОТКРЫТЬ ЕЩЁ (' + CASE_PRICE + ' $)';
    }
    if (closeBtn) closeBtn.disabled = false;
  }, spinDuration + 180);
}

function openEquipPicker(slot) {
  if (!authState || !authState.user || !authState.profile) return;
  const picker = document.getElementById('hotbar-picker-popover');
  const grid = document.getElementById('hotbar-picker-grid');
  const titleEl = document.getElementById('hotbar-picker-title');
  if (!picker || !grid) return;

  const titles = { diceSkin: 'ВЫБЕРИТЕ СКИН КУБИКОВ', nickEffect: 'ВЫБЕРИТЕ ЭФФЕКТ НИКА', nickEmoji: 'ВЫБЕРИТЕ ЭМОДЗИ НИКА' };
  if (titleEl) titleEl.textContent = titles[slot] || 'ИНВЕНТАРЬ';

  const p = authState.profile;
  const owned = getOwnedList(p);
  const equipped = p.equipped || {};
  const currentVal = equipped[slot] || (slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '');

  grid.innerHTML = '';
  const defaultId = slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '';
  const defaultName = slot === 'diceSkin' ? 'Классика' : slot === 'nickEffect' ? 'Без эффекта' : 'Без эмодзи';

  const entries = [{ invKey: defaultId, name: defaultName, preview: '◻️', rarity: 'base', isSpecial: false, variant: null }];
  owned.forEach(invKey => {
    const parsed = parseInventoryKey(invKey);
    const meta = getCosmeticById(parsed.baseId);
    if (meta && meta.slot === slot) {
      entries.push({
        invKey,
        name: meta.name,
        preview: meta.htmlIcon || meta.preview,
        rarity: meta.rarity,
        isSpecial: parsed.isSpecial,
        variant: parsed.isSpecial ? getProfileSpecialVariant(p, parsed.baseId) : null
      });
    }
  });

  entries.forEach(ent => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-item-btn' + (ent.invKey === currentVal ? ' equipped' : '') + (ent.isSpecial ? (' special-' + ent.variant) : '');
    btn.innerHTML =
      '<span class="pi-icon">' + ent.preview + '</span>' +
      '<span class="pi-name">' + ent.name + (ent.isSpecial ? ' ✦' : '') + '</span>';
    btn.addEventListener('click', async () => {
      p.equipped = Object.assign({}, p.equipped, { [slot]: ent.invKey });
      await rtdb.ref('users/' + authState.user.uid + '/equipped/' + slot).set(ent.invKey).catch(() => {});
      updateHotbarLabels();
      if (typeof renderDice === 'function') renderDice(false);
      picker.classList.add('hidden');
      showToast('Экипировано: ' + ent.name);
    });
    grid.appendChild(btn);
  });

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
      lbl.textContent = slot === 'diceSkin' ? 'Классика' : slot === 'nickEffect' ? 'Нет' : 'Нет';
      return;
    }
    const parsed = parseInventoryKey(val);
    const meta = getCosmeticById(parsed.baseId);
    lbl.textContent = meta ? (meta.name + (parsed.isSpecial ? ' ✦' : '')) : 'Классика';
  });
}
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-buy-case-1')?.addEventListener('click', openCaseModal);
  document.getElementById('btn-close-case')?.addEventListener('click', () => document.getElementById('modal-case')?.classList.remove('active'));
  document.getElementById('btn-spin-case')?.addEventListener('click', spinStarterCase);
  document.getElementById('btn-close-picker')?.addEventListener('click', () => document.getElementById('hotbar-picker-popover')?.classList.add('hidden'));
  document.querySelectorAll('.hotbar-slot').forEach(btn => btn.addEventListener('click', () => openEquipPicker(btn.dataset.slot)));
});
