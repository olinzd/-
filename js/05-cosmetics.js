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

const SLOT_PREFIX = { diceSkin: 'Кости – ', nickEffect: 'Эффект – ', nickEmoji: 'Статус – ' };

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

const EFFECT_PARTICLE_SVGS = {
  fx_xmas: '<svg viewBox="0 0 20 20" width="12" height="12"><circle cx="10" cy="11" r="6" fill="#EF4444"/><rect x="8.5" y="3" width="3" height="3" fill="#FACC15"/></svg>',
  fx_wind: '<svg viewBox="0 0 24 12" width="16" height="8"><path d="M2 8 Q10 2 18 7 T23 5" fill="none" stroke="#BAE6FD" stroke-width="2" stroke-linecap="round"/></svg>',
  fx_sakura: '<svg viewBox="0 0 20 20" width="11" height="11"><path d="M10 2 C15 6 16 13 10 18 C4 13 5 6 10 2 Z" fill="#F472B6"/></svg>',
  fx_snow: '<svg viewBox="0 0 20 20" width="10" height="10"><path d="M10 2v16M2 10h16M4.5 4.5l11 11M15.5 4.5l-11 11" stroke="#E0F2FE" stroke-width="2" stroke-linecap="round"/></svg>',
  fx_flame: '<svg viewBox="0 0 20 20" width="12" height="12"><path d="M10 2c1 4-2 5-2 8 0 1.5 1 2.5 2.5 2.5S13 11 13 9.5c1.5 1.5 2.5 3.5 2.5 5.5a5.5 5.5 0 0 1-11 0c0-3.5 3-6.5 5.5-13z" fill="#F97316"/></svg>',
  fx_clouds: '<svg viewBox="0 0 20 20" width="11" height="11"><path d="M10 3 C13 8 15 11 15 14 A5 5 0 0 1 5 14 C5 11 7 8 10 3 Z" fill="#38BDF8"/></svg>',
  fx_treasure: '<svg viewBox="0 0 20 20" width="11" height="11"><polygon points="10,2 17,8 10,18 3,8" fill="#FACC15" stroke="#B45309" stroke-width="1.5"/></svg>',
  fx_aurora: '<svg viewBox="0 0 20 20" width="12" height="12"><circle cx="10" cy="10" r="5" fill="#34D399" opacity="0.8"/></svg>',
  fx_lightning: '<svg viewBox="0 0 20 20" width="13" height="13"><path d="M12 1L4 11h6l-1 8 8-10h-6l1-8z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1"/></svg>',
  fx_hearts: '<svg viewBox="0 0 20 20" width="11" height="11"><path d="M10 17s-6-4.2-6-8.5A3.5 3.5 0 0 1 10 6a3.5 3.5 0 0 1 6 2.5C16 12.8 10 17 10 17z" fill="#FB7185"/></svg>'
};
const COSMETIC_ITEMS = [
  { id: 'dice_diy', slot: 'diceSkin', rarity: 'base', name: 'Самоделка', desc: 'Деревянные кубики' },
  { id: 'dice_puzzle', slot: 'diceSkin', rarity: 'base', name: 'Головоломка', desc: 'Цвета кубика Рубика по числам 1–6' },
  { id: 'dice_origami', slot: 'diceSkin', rarity: 'base', name: 'Оригами', desc: 'Бумажные грани со сгибами' },
  { id: 'dice_plush', slot: 'diceSkin', rarity: 'base', name: 'Плюш', desc: 'Мягкая плюшевая текстура' },
  { id: 'fx_xmas', slot: 'nickEffect', rarity: 'base', name: 'Рождество', desc: 'Ёлочные огоньки и игрушки у ника' },
  { id: 'fx_wind', slot: 'nickEffect', rarity: 'base', name: 'Ветер', desc: 'Плавные потоки воздуха вокруг ника' },
  { id: 'em_whitedie', slot: 'nickEmoji', rarity: 'base', name: 'Белая кость', desc: 'Классический значок кубика' },
  { id: 'em_plane', slot: 'nickEmoji', rarity: 'base', name: 'Бумажный самолёт', desc: 'Лёгкий бумажный самолётик' },
  { id: 'dice_darkness', slot: 'diceSkin', rarity: 'rare', name: 'Темнота', desc: 'Почти чёрные угольные кости' },
  { id: 'dice_alloy', slot: 'diceSkin', rarity: 'rare', name: 'Сплав', desc: 'Холодный металлический блеск' },
  { id: 'fx_sakura', slot: 'nickEffect', rarity: 'rare', name: 'Цветущая сакура', desc: 'Падающие розовые лепестки вишни' },
  { id: 'fx_snow', slot: 'nickEffect', rarity: 'rare', name: 'Снегопад', desc: 'Реалистичный мягкий снегопад' },
  { id: 'fx_flame', slot: 'nickEffect', rarity: 'rare', name: 'Пламя', desc: 'Языки пламени снизу ника' },
  { id: 'em_clover', slot: 'nickEmoji', rarity: 'rare', name: 'Удача', desc: 'Четырёхлистный клевер' },
  { id: 'dice_vice', slot: 'diceSkin', rarity: 'elite', name: 'Вайс', desc: 'Розово-бирюзовый неон заката' },
  { id: 'dice_dragster', slot: 'diceSkin', rarity: 'elite', name: 'Драгстер', desc: 'Красно-белые гоночные полосы' },
  { id: 'fx_clouds', slot: 'nickEffect', rarity: 'elite', name: 'Тучи', desc: 'Грозовые тучи, дождь и вспышки' },
  { id: 'em_bolt', slot: 'nickEmoji', rarity: 'elite', name: 'Разряд', desc: 'Электрическая молния' },
  { id: 'dice_ice', slot: 'diceSkin', rarity: 'exceptional', name: 'Лёд', desc: 'Полупрозрачный морозный лёд' },
  { id: 'fx_treasure', slot: 'nickEffect', rarity: 'exceptional', name: 'Сокровище', desc: 'Медленно падающее золото и самоцветы' },
  { id: 'dice_crystal', slot: 'diceSkin', rarity: 'legendary', name: 'Кристалл', desc: 'Алмазные переливающиеся грани' },
  { id: 'dice_flame', slot: 'diceSkin', rarity: 'legendary', name: 'Пламя', desc: 'Огненные пылающие кости' },
  { id: 'dice_spark', slot: 'diceSkin', rarity: 'legendary', name: 'Разряд', desc: 'Электрические дуги по граням' },
  { id: 'dice_neon', slot: 'diceSkin', rarity: 'legendary', name: 'Неон', desc: 'Светящийся голубой неон' },
  { id: 'dice_smoke', slot: 'diceSkin', rarity: 'legendary', name: 'Дым', desc: 'Полупрозрачный дым с искорками' },
  { id: 'dice_gamecore', slot: 'diceSkin', rarity: 'legendary', name: 'Геймкор', desc: 'Голограммные голубые грани' },
  { id: 'dice_concrete', slot: 'diceSkin', rarity: 'legendary', name: 'Бетон', desc: 'Текстура мокрого асфальта' },
  { id: 'dice_python', slot: 'diceSkin', rarity: 'legendary', name: 'Альбино питон', desc: 'Белая змеиная кожа' },
  { id: 'fx_aurora', slot: 'nickEffect', rarity: 'legendary', name: 'Северное сияние', desc: 'Переливы полярного сияния' },
  { id: 'fx_lightning', slot: 'nickEffect', rarity: 'legendary', name: 'Разряд', desc: 'Молнии вокруг ника' },
  { id: 'fx_hearts', slot: 'nickEffect', rarity: 'legendary', name: 'Симпатия', desc: 'Парящие сердечки' },
  { id: 'em_fire', slot: 'nickEmoji', rarity: 'legendary', name: 'Пламя', desc: 'Живой огонь у ника' },
  { id: 'em_meow', slot: 'nickEmoji', rarity: 'legendary', name: 'Мяу', desc: 'Милый котик' },
  { id: 'em_demon', slot: 'nickEmoji', rarity: 'legendary', name: 'Демон', desc: 'Хитрый демон' },
  { id: 'em_death', slot: 'nickEmoji', rarity: 'legendary', name: 'Смерть', desc: 'Череп в чёрном капюшоне' }
];

const CASE_PRICE = 100;
let isCaseSpinning = false;
let currentPickerSlot = 'diceSkin';
let currentPickerSort = 'rarity';
let filterSpecialOnly = false;
let profilePreviewFace = 5;

function getFullItemTitle(item) { return item ? (SLOT_PREFIX[item.slot] || '') + item.name : ''; }
function getItemDropChance(item, isSpecial) {
  const rar = RARITIES[item.rarity] || RARITIES.base;
  const poolSize = COSMETIC_ITEMS.filter(it => it.rarity === item.rarity).length || 1;
  const baseChance = rar.weight / poolSize;
  return isSpecial ? (baseChance * 0.1) : (baseChance * 0.9);
}
function getStatusIconHtml(itemId) { return STATUS_SVGS[itemId] || ''; }
function buildNickEffectLayerHtml(fxId, specialVariant, count = 9) {
  if (!fxId || fxId === 'default') return '';
  const fallback = EFFECT_PARTICLE_SVGS[fxId] || '';
  const specCls = specialVariant ? (' special-fx-' + specialVariant) : '';
  const presets = [
    { l: 8, d: 0.0, dur: 2.6, s: 0.85 }, { l: 21, d: 1.1, dur: 3.3, s: 1.05 },
    { l: 34, d: 0.4, dur: 2.9, s: 0.75 }, { l: 47, d: 1.8, dur: 3.5, s: 1.0 },
    { l: 59, d: 0.7, dur: 2.7, s: 0.9 }, { l: 71, d: 2.1, dur: 3.2, s: 1.1 },
    { l: 83, d: 1.4, dur: 2.8, s: 0.8 }, { l: 15, d: 2.4, dur: 3.4, s: 0.95 },
    { l: 65, d: 0.2, dur: 3.1, s: 0.85 }
  ];
  let html = '<span class="nick-fx-layer fx-type-' + fxId + specCls + '">';
  for (let i = 0; i < Math.min(count, presets.length); i++) {
    const p = presets[i];
    html += '<span class="fx-particle" style="left:' + p.l + '%;animation-delay:-' + p.d + 's;animation-duration:' + p.dur + 's;--p-scale:' + p.s + '">' + fallback + '</span>';
  }
  return html + '</span>';
}

function buildMiniDieHtml(skinId, specialVariant) {
  const specCls = specialVariant ? (' special-' + specialVariant) : '';
  const dots = '<span class="md-pip p1"></span><span class="md-pip p3"></span><span class="md-pip p5"></span><span class="md-pip p7"></span><span class="md-pip p9"></span>';
  return '<div class="mini-skin-die-wrap dice-skin-' + skinId + specCls + '"><div class="mini-skin-die">' + dots + '</div></div>';
}

function getItemVisualHtml(item, specialVariant) {
  if (!item) return '';
  if (item.slot === 'diceSkin') return buildMiniDieHtml(item.id, specialVariant);
  if (item.slot === 'nickEmoji') {
    const specCls = specialVariant ? (' special-em-' + specialVariant) : '';
    return '<span class="status-preview-wrap' + specCls + '">' + getStatusIconHtml(item.id) + '</span>';
  }
  return '<div class="fx-mini-badge">' + buildNickEffectLayerHtml(item.id, specialVariant, 6) + '</div>';
}

function getCosmeticById(itemId) {
  if (!itemId) return null;
  return COSMETIC_ITEMS.find(it => it.id === itemId.split('__')[0]) || null;
}

function parseInventoryKey(invKey) {
  if (!invKey || invKey === 'classic' || invKey === 'default') return { baseId: invKey || '', isSpecial: false };
  const parts = invKey.split('__');
  return { baseId: parts[0], isSpecial: parts[1] === 'special' };
}

function getProfileSpecialVariant(profile, baseId) {
  return (profile && profile.specialVariants) ? (profile.specialVariants[baseId] || null) : null;
}

function getOwnedList(profile) {
  return (profile && Array.isArray(profile.ownedItems)) ? profile.ownedItems : [];
}

function rollRandomCaseDrop(profile) {
  const roll = Math.random() * 100;
  let acc = 0;
  let chosenRarity = 'base';
  for (const rKey of ['base', 'rare', 'elite', 'exceptional', 'legendary']) {
    acc += RARITIES[rKey].weight;
    if (roll < acc) { chosenRarity = rKey; break; }
  }
  const pool = COSMETIC_ITEMS.filter(it => it.rarity === chosenRarity);
  const item = pool[Math.floor(Math.random() * pool.length)];
  const isSpecial = Math.random() < 0.10;
  let specialVariant = null;
  if (isSpecial) {
    specialVariant = getProfileSpecialVariant(profile, item.id) || SPECIAL_VARIANTS[Math.floor(Math.random() * SPECIAL_VARIANTS.length)].id;
  }
  return { item, isSpecial, specialVariant, invKey: isSpecial ? (item.id + '__special') : item.id };
}
function renderCasePreviewGrid() {
  const grid = document.getElementById('case-preview-grid');
  if (!grid) return;
  grid.innerHTML = '';

  COSMETIC_ITEMS.filter(it => it.rarity !== 'legendary').forEach(it => {
    const rar = RARITIES[it.rarity];
    const card = document.createElement('div');
    card.className = 'case-preview-item rarity-' + it.rarity;
    card.style.borderColor = rar.color;
    card.innerHTML = '<div class="cpi-icon">' + getItemVisualHtml(it, null) + '</div><div class="cpi-name">' + getFullItemTitle(it) + '</div><div class="cpi-rar" style="color:' + rar.color + '">' + rar.name + '</div>';
    grid.appendChild(card);
  });

  const secretCard = document.createElement('div');
  secretCard.className = 'case-preview-item rarity-legendary secret-card';
  secretCard.style.borderColor = '#F59E0B';
  secretCard.innerHTML = '<div class="cpi-icon">❓</div><div class="cpi-name">Секретный предмет</div><div class="cpi-rar" style="color:#F59E0B">Легендарная</div>';
  grid.appendChild(secretCard);
}

function openCaseModal() {
  if (!isUserLoggedIn()) {
    showToast('Войдите через Google, чтобы открыть Магазин');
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

async function spinStarterCase() {
  if (isCaseSpinning || !isUserLoggedIn()) return;
  const p = authState.profile;
  if ((p.money || 0) < CASE_PRICE) {
    showToast('Недостаточно валюты (нужно ' + CASE_PRICE + ' $)');
    return;
  }

  isCaseSpinning = true;
  p.money -= CASE_PRICE;
  renderProfileUI();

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
  track.style.transform = 'translate3d(0px, 0, 0)';

  for (let i = 0; i < totalCards; i++) {
    const drop = i === winIndex ? winDrop : rollRandomCaseDrop(p);
    const rar = RARITIES[drop.item.rarity];
    const isSecret = drop.item.rarity === 'legendary' && i !== winIndex;
    const card = document.createElement('div');
    card.className = 'roulette-card rarity-' + drop.item.rarity + (drop.isSpecial && !isSecret ? (' special-' + drop.specialVariant) : '');
    card.style.borderColor = rar.color;
    card.innerHTML = '<div class="rc-icon">' + (isSecret ? '❓' : getItemVisualHtml(drop.item, drop.isSpecial ? drop.specialVariant : null)) + '</div><div class="rc-name">' + (isSecret ? 'Секретный предмет' : getFullItemTitle(drop.item)) + '</div><div class="rc-badge" style="color:' + rar.color + '">' + (drop.isSpecial && !isSecret ? '✦ ОСОБАЯ' : rar.name) + '</div>';
    track.appendChild(card);
  }

  // Точный расчёт координат по реальному DOM-элементу (не уедет ни на телефоне, ни на ПК)
  void track.offsetWidth;
  const winCardEl = track.children[winIndex];
  const stageRect = stage.getBoundingClientRect();
  const cardCenterOffset = winCardEl ? (winCardEl.offsetLeft + winCardEl.offsetWidth / 2) : (winIndex * 112 + 56);
  const jitter = Math.floor(Math.random() * 28) - 14;
  const targetX = Math.round((stageRect.width / 2) - cardCenterOffset + jitter);
  const stepWidth = winCardEl ? (winCardEl.offsetWidth + 8) : 112;

  let lastTickIdx = -1;
  const spinDuration = 4200;
  const startTs = performance.now();

  function tickLoop(now) {
    const progress = Math.min(1, (now - startTs) / spinDuration);
    const eased = 1 - Math.pow(1 - progress, 4);
    const curIdx = Math.floor(Math.abs(targetX * eased) / stepWidth);
    if (curIdx !== lastTickIdx) { lastTickIdx = curIdx; sound.tick(); }
    if (progress < 1) requestAnimationFrame(tickLoop);
  }

  requestAnimationFrame(() => {
    track.style.transition = 'transform ' + spinDuration + 'ms cubic-bezier(0.12, 0.85, 0.18, 1)';
    track.style.transform = 'translate3d(' + targetX + 'px, 0, 0)';
    requestAnimationFrame(tickLoop);
  });

  setTimeout(async () => {
    const rar = RARITIES[winDrop.item.rarity];
    let compMoney = 0, compXp = 0;
    if (isDuplicate) {
      const mult = winDrop.isSpecial ? 2 : 1;
      compMoney = rar.compMoney * mult;
      compXp = rar.compXp * mult;
      p.money = (p.money || 0) + compMoney;
      p.xp = (p.xp || 0) + compXp;
      sound.score();
    } else {
      p.ownedItems = [...owned, winDrop.invKey];
      if (winDrop.isSpecial && winDrop.specialVariant) {
        p.specialVariants = Object.assign({}, p.specialVariants, { [winDrop.item.id]: winDrop.specialVariant });
      }
      if (typeof sound.caseDrop === 'function') sound.caseDrop();
      else sound.combo();
      if (winDrop.item.rarity === 'legendary' || winDrop.item.rarity === 'exceptional') launchConfetti();
    }

    await rtdb.ref('users/' + authState.user.uid).update({
      money: p.money, xp: p.xp || 0, ownedItems: p.ownedItems || [], specialVariants: p.specialVariants || {}
    }).catch(() => {});
    renderProfileUI();

    const overlay = document.getElementById('case-result-overlay');
    const resBox = document.getElementById('case-result-box');
    if (overlay && resBox) {
      const specObj = winDrop.isSpecial ? SPECIAL_VARIANTS.find(s => s.id === winDrop.specialVariant) : null;
      resBox.className = 'case-result-box rarity-' + winDrop.item.rarity + (winDrop.isSpecial ? (' special-' + winDrop.specialVariant) : '');
      resBox.style.borderColor = rar.color;
      resBox.innerHTML = '<div class="cr-icon">' + getItemVisualHtml(winDrop.item, winDrop.isSpecial ? winDrop.specialVariant : null) + '</div><div class="cr-title" style="color:' + rar.color + '">' + getFullItemTitle(winDrop.item) + (specObj ? (' (' + specObj.badge + ')') : '') + '</div><div class="cr-desc">' + winDrop.item.desc + '</div>' + (isDuplicate ? '<div class="cr-dup-banner">♻️ ДУБЛИКАТ РАСПЫЛЁН: <strong>+' + compMoney + ' $</strong> и <strong>+' + compXp + ' XP</strong></div>' : '<div class="cr-new-banner">✨ ДОБАВЛЕНО В ИНВЕНТАРЬ!</div>');
      overlay.classList.remove('hidden');
    }

    isCaseSpinning = false;
    if (spinBtn) { spinBtn.disabled = (p.money || 0) < CASE_PRICE; spinBtn.textContent = 'ОТКРЫТЬ ЕЩЁ (' + CASE_PRICE + ' $)'; }
    if (closeBtn) closeBtn.disabled = false;
  }, spinDuration + 180);
}
function renderProfileShowcase(animate = false) {
  if (!isUserLoggedIn()) return;
  const p = authState.profile;
  const eq = p.equipped || {};
  const dParts = (eq.diceSkin || 'classic').split('__');
  const diceSkin = dParts[0];
  const diceSpec = dParts[1] === 'special' ? (getProfileSpecialVariant(p, diceSkin) || 'gold') : '';

  const previewWrap = document.getElementById('profile-dice-preview');
  const dieEl = document.getElementById('profile-demo-die');
  if (previewWrap && dieEl) {
    previewWrap.className = 'profile-dice-preview dice-skin-' + diceSkin + (diceSpec ? (' special-' + diceSpec) : '');
    dieEl.innerHTML = '';
    dieEl.dataset.face = String(profilePreviewFace);
    const pips = PIP_MAP[profilePreviewFace] || [];
    for (let c = 0; c < 9; c++) {
      const span = document.createElement('span');
      if (pips.includes(c)) span.className = 'pip';
      dieEl.appendChild(span);
    }
    if (animate) { dieEl.classList.remove('rolling'); void dieEl.offsetWidth; dieEl.classList.add('rolling'); }
  }

  const fParts = (eq.nickEffect || eq.nickBg || 'default').split('__');
  const nickEffect = fParts[0];
  const fxSpec = fParts[1] === 'special' ? (getProfileSpecialVariant(p, nickEffect) || 'gold') : '';
  const eParts = (eq.nickEmoji || '').split('__');
  const emBaseId = eParts[0];
  const emSpec = eParts[1] === 'special' ? (getProfileSpecialVariant(p, emBaseId) || 'gold') : '';

  const displayNick = p.nickname || authState.user.displayName || 'Игрок';
  const nickBadge = document.getElementById('profile-nick-badge');
  if (nickBadge) {
    nickBadge.className = 'profile-nick-badge nick-fx-' + nickEffect + (fxSpec ? (' special-' + fxSpec) : '');
    nickBadge.innerHTML = '';
    if (nickEffect && nickEffect !== 'default') nickBadge.insertAdjacentHTML('beforeend', buildNickEffectLayerHtml(nickEffect, fxSpec, 7));

    // Эмодзи статуса строго СЛЕВА от ника
    if (emBaseId) {
      const stSpan = document.createElement('span');
      stSpan.className = 'nick-status-emoji' + (emSpec ? (' special-em-' + emSpec) : '');
      stSpan.style.position = 'relative';
      stSpan.style.zIndex = '2';
      stSpan.innerHTML = getStatusIconHtml(emBaseId);
      nickBadge.appendChild(stSpan);
    }

    const strongEl = document.createElement('strong');
    strongEl.id = 'profile-nickname-text';
    strongEl.className = 'profile-nick-val';
    strongEl.style.position = 'relative';
    strongEl.style.zIndex = '2';
    strongEl.textContent = displayNick;
    nickBadge.appendChild(strongEl);
  }
  const mobDie = document.getElementById('mob-shop-mini-die');
  const mobNick = document.getElementById('mob-shop-nick');
  if (mobDie) mobDie.innerHTML = buildMiniDieHtml(diceSkin, diceSpec);
  if (mobNick) mobNick.textContent = displayNick;
}

function rollProfilePreviewDie() {
  sound.roll();
  let next = Math.floor(Math.random() * 6) + 1;
  if (next === profilePreviewFace) next = (next % 6) + 1;
  profilePreviewFace = next;
  renderProfileShowcase(true);
}

function renderEquipPickerItems() {
  if (!isUserLoggedIn()) return;
  const grid = document.getElementById('hotbar-picker-grid');
  if (!grid) return;
  const slot = currentPickerSlot;
  const p = authState.profile;
  const owned = getOwnedList(p);
  const currentVal = (p.equipped || {})[slot] || (slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '');

  document.querySelectorAll('.picker-sort-btn[data-sort]').forEach(btn => btn.classList.toggle('active', btn.dataset.sort === currentPickerSort));

  const defaultId = slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '';
  const defaultName = slot === 'diceSkin' ? 'Кости – Классика' : slot === 'nickEffect' ? 'Без эффекта' : 'Без статуса';
  const defaultPreview = slot === 'diceSkin' ? buildMiniDieHtml('classic', null) : '◻️';

  const ownedEntries = [];
  owned.forEach((invKey, orderIdx) => {
    const parsed = parseInventoryKey(invKey);
    if (filterSpecialOnly && !parsed.isSpecial) return;
    const meta = getCosmeticById(parsed.baseId);
    if (meta && meta.slot === slot) {
      const rarObj = RARITIES[meta.rarity] || RARITIES.base;
      const specVar = parsed.isSpecial ? getProfileSpecialVariant(p, parsed.baseId) : null;
      ownedEntries.push({
        invKey, orderIdx, dropChance: getItemDropChance(meta, parsed.isSpecial), rarityId: meta.rarity,
        name: getFullItemTitle(meta), previewHtml: getItemVisualHtml(meta, specVar),
        rarityColor: rarObj.color, isSpecial: parsed.isSpecial, variant: specVar
      });
    }
  });

  if (currentPickerSort === 'rarity') ownedEntries.sort((a, b) => a.dropChance - b.dropChance || b.orderIdx - a.orderIdx);
  else ownedEntries.sort((a, b) => b.orderIdx - a.orderIdx);

  const allEntries = filterSpecialOnly
    ? ownedEntries
    : [{ invKey: defaultId, name: defaultName, previewHtml: defaultPreview, rarityId: 'base', rarityColor: 'var(--border-color)', isSpecial: false, variant: null }, ...ownedEntries];

  grid.innerHTML = '';
  if (allEntries.length === 0) {
    grid.innerHTML = '<p class="dice-hint" style="grid-column:1/-1;padding:12px;">Особых предметов в этой категории пока нет</p>';
    return;
  }

  allEntries.forEach(ent => {
    const isEquipped = ent.invKey === currentVal;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-item-btn rarity-' + ent.rarityId + (ent.isSpecial ? (' special-' + ent.variant) : '');
    btn.style.borderColor = ent.rarityColor;
    btn.innerHTML = (isEquipped ? '<span class="picker-check-badge">✓</span>' : '') + '<div class="pi-icon">' + ent.previewHtml + '</div><span class="pi-name">' + ent.name + (ent.isSpecial ? ' ✦' : '') + '</span>';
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
  if (!isUserLoggedIn()) return;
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
  if (!isUserLoggedIn()) return;
  const eq = authState.profile.equipped || {};
  const map = { diceSkin: eq.diceSkin || 'classic', nickEffect: eq.nickEffect || eq.nickBg || 'default', nickEmoji: eq.nickEmoji || '' };
  Object.keys(map).forEach(slot => {
    const lbl = document.getElementById('hotbar-lbl-' + slot);
    if (!lbl) return;
    const val = map[slot];
    if (!val || val === 'classic' || val === 'default') { lbl.textContent = slot === 'diceSkin' ? 'Классика' : 'Нет'; return; }
    const parsed = parseInventoryKey(val);
    const meta = getCosmeticById(parsed.baseId);
    lbl.textContent = meta ? (meta.name + (parsed.isSpecial ? ' ✦' : '')) : 'Классика';
  });
  renderProfileShowcase(false);
}
