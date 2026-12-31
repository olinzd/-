const RARITIES = {
  base: { id: 'base', name: 'Базовая', color: '#3B82F6', weight: 70, compMoney: 40, compXp: 50 },
  rare: { id: 'rare', name: 'Редкая', color: '#A855F7', weight: 20, compMoney: 80, compXp: 120 },
  elite: { id: 'elite', name: 'Элитная', color: '#EC4899', weight: 7.5, compMoney: 150, compXp: 250 },
  exceptional: { id: 'exceptional', name: 'Исключительная', color: '#EF4444', weight: 2.0, compMoney: 300, compXp: 500 },
  legendary: { id: 'legendary', name: 'Легендарная', color: '#F59E0B', weight: 0.5, compMoney: 600, compXp: 1000 },
  exclusive: { id: 'exclusive', name: 'Эксклюзивная', color: '#FF7A59', weight: 0, compMoney: 1000, compXp: 1500 }
};

const LUCK_TIERS = Array.of(
  {
    id: 'rare',
    name: 'Удача на редкие',
    icon: '🔮',
    desc: 'Убирает базовые (синие) предметы. Остальные шансы растут пропорционально.',
    allowedRarities: Array.of('rare', 'elite', 'exceptional', 'legendary')
  },
  {
    id: 'elite',
    name: 'Удача на элитные',
    icon: '💖',
    desc: 'Убирает базовые и редкие. Только элитные, исключительные и секретные.',
    allowedRarities: Array.of('elite', 'exceptional', 'legendary')
  },
  {
    id: 'exceptional',
    name: 'Удача на исключительные',
    icon: '🔥',
    desc: 'Только исключительные (красные) и секретные предметы.',
    allowedRarities: Array.of('exceptional', 'legendary')
  },
  {
    id: 'legendary',
    name: 'Удача на секретный',
    icon: '👑',
    desc: '100% гарант выпадения секретного легендарного предмета.',
    allowedRarities: Array.of('legendary')
  }
);

const SPECIAL_VARIANTS = Array.of(
  { id: 'gold', name: 'Особая • Золото', badge: '✦ ЗОЛОТАЯ' },
  { id: 'shadow', name: 'Особая • Тень', badge: '✦ ТЕНЕВАЯ' },
  { id: 'rainbow', name: 'Особая • Радуга', badge: '✦ РАДУЖНАЯ' }
);

const SLOT_PREFIX = { diceSkin: 'Кости – ', nickEffect: 'Эффект – ', nickEmoji: 'Статус – ' };

const TESTER_GIRL_SVG = '<svg class="status-svg-icon" viewBox="0 0 24 24" width="20" height="20">' +
  '<circle cx="12" cy="12" r="11" fill="#FEF08A" stroke="#F59E0B" stroke-width="1.4"/>' +
  '<path d="M5 12c0-5 3.2-8.5 7-8.5s7 3.5 7 8.5c0 2.5-.8 4.8-2 6.2l-1.2-3.5H8.2L7 18.2C5.8 16.8 5 14.5 5 12z" fill="#EA580C"/>' +
  '<circle cx="12" cy="13.2" r="5.6" fill="#FFEDD5"/>' +
  '<path d="M6.4 12.2c1.2-2.8 3.2-4.2 5.6-4.2s4.4 1.4 5.6 4.2c-1.5-1.2-3.5-1.8-5.6-1.8s-4.1.6-5.6 1.8z" fill="#F97316"/>' +
  '<path d="M8.6 13.4c.5-.8 1.5-.8 2 0M13.4 13.4c.5-.8 1.5-.8 2 0" fill="none" stroke="#7C2D12" stroke-width="1.4" stroke-linecap="round"/>' +
  '<ellipse cx="8.4" cy="15.1" rx="1.3" ry="0.7" fill="#FB7185" opacity="0.75"/>' +
  '<ellipse cx="15.6" cy="15.1" rx="1.3" ry="0.7" fill="#FB7185" opacity="0.75"/>' +
  '<path d="M11 16.2c.5.5 1.5.5 2 0" fill="none" stroke="#9A3412" stroke-width="1.3" stroke-linecap="round"/>' +
  '</svg>';

const STATUS_SVGS = {
  em_whitedie: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><rect x="3" y="3" width="18" height="18" rx="4" fill="#F8FAFC" stroke="#475569" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.6" fill="#0F172A"/><circle cx="15.5" cy="8.5" r="1.6" fill="#0F172A"/><circle cx="12" cy="12" r="1.6" fill="#0F172A"/><circle cx="8.5" cy="15.5" r="1.6" fill="#0F172A"/><circle cx="15.5" cy="15.5" r="1.6" fill="#0F172A"/></svg>',
  em_plane: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="#E0F2FE" stroke="#0284C7" stroke-width="1.8" stroke-linejoin="round" d="M21 3L3 10.5l6.5 2.5L18 6.5l-6.5 8.5v5.5l3.5-3.5 4.5 2L21 3z"/></svg>',
  em_clover: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="#22C55E" stroke="#15803D" stroke-width="1.5" d="M12 11c-2-4-7-4-7 0s5 3 7 1c2 2 7 3 7-1s-5-4-7 0zm0 2c-2 2-7 1-7 5s5 4 7 0c2 4 7 4 7 0s-5-3-7-5z"/><path stroke="#15803D" stroke-width="2" stroke-linecap="round" d="M12 13v8"/></svg>',
  em_bolt: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M13 5L8 12h5l-2 7 6-8h-5l1-6z"/><path fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" d="M13 5L8 12h5l-2 7 6-8h-5l1-6z"/></svg>'
};

Object.assign(STATUS_SVGS, {
  em_fire: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="#EA580C" d="M12 2c1.4 4.2-2.2 6.2-2.2 9.4 0 1.6 1.1 2.6 2.5 2.6 1.5 0 2.6-1.1 2.6-2.7 2.2 2.1 3.4 4.6 3.4 7.1A6.3 6.3 0 0 1 5.7 18c0-4.6 3.7-8.8 6.3-16z"/><path fill="#FACC15" d="M12 9c1 2.6-1.2 4.1-1.2 6.2 0 1.1.8 1.9 1.8 1.9s1.9-.8 1.9-2c1.2 1.3 1.8 2.8 1.8 4.2a4.3 4.3 0 0 1-8.6 0c0-3 2.3-5.8 4.3-10.3z"/><path fill="#FEF9C3" d="M12 14.5c.5 1.3-.4 2.2-.4 3.2a1.6 1.6 0 0 0 3.2 0c0-1.3-1.2-2.3-2.8-3.2z"/></svg>',
  em_meow: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="#FDE68A" stroke="#B45309" stroke-width="1.6" stroke-linejoin="round" d="M5 9L4 3l5 3h6l5-3-1 6c1.5 1.8 2 3.8 2 6 0 4-4 6-9 6s-9-2-9-6c0-2.2.5-4.2 2-6z"/><circle cx="9" cy="13" r="1.4" fill="#1E293B"/><circle cx="15" cy="13" r="1.4" fill="#1E293B"/><path fill="#F43F5E" d="M11 15.5h2l-1 1.3z"/></svg>',
  em_demon: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="#DC2626" stroke="#7F1D1D" stroke-width="1.5" d="M6.5 6.5C4.5 5 4 2.5 4.5 1.5 6 3 7.5 4 8.5 4.5A8 8 0 0 1 15.5 4.5C16.5 4 18 3 19.5 1.5 20 2.5 19.5 5 17.5 6.5A8 8 0 1 1 6.5 6.5z"/><path fill="#FEF08A" d="M8 11.5l3.2 1.6-2.7 1.1zm8 0l-3.2 1.6 2.7 1.1z"/><path stroke="#FEF08A" stroke-width="1.7" stroke-linecap="round" fill="none" d="M8.5 16.8c2 1.7 5 1.7 7 0"/></svg>',
  em_death: '<svg class="status-svg-icon" viewBox="0 0 24 24" width="18" height="18"><path fill="#0F172A" stroke="#334155" stroke-width="1.3" d="M12 2C6.8 2 4 6.6 4 12.2V21l2.8-2 2.4 2 2.8-2 2.8 2 2.4-2 2.8 2v-8.8C20 6.6 17.2 2 12 2z"/><path fill="#F8FAFC" d="M12 6.5c-2.6 0-4.5 2-4.5 4.4 0 1.6.9 3 2.2 3.7V16h4.6v-1.4c1.3-.7 2.2-2.1 2.2-3.7 0-2.4-1.9-4.4-4.5-4.4z"/><circle cx="10.3" cy="10.8" r="1.2" fill="#0F172A"/><circle cx="13.7" cy="10.8" r="1.2" fill="#0F172A"/></svg>',
  em_tester_girl: TESTER_GIRL_SVG
});

const EFFECT_PARTICLE_SVGS = {
  fx_xmas: '<svg viewBox="0 0 20 20" width="13" height="13"><line x1="10" y1="0" x2="10" y2="5" stroke="#FACC15" stroke-width="1.5"/><circle cx="10" cy="11" r="5.5" fill="#EF4444"/><circle cx="8" cy="9" r="1.6" fill="#FCA5A5"/></svg>',
  fx_wind: '<svg viewBox="0 0 28 12" width="20" height="9"><path d="M2 8 Q11 2 20 7 T26 5" fill="none" stroke="rgba(224,242,254,0.65)" stroke-width="1.8" stroke-linecap="round"/></svg>',
  fx_sakura: '<svg viewBox="0 0 20 20" width="11" height="11"><path d="M10 2 C15 6 16 13 10 18 C4 13 5 6 10 2 Z" fill="#F9A8D4"/></svg>',
  fx_snow: '<svg viewBox="0 0 20 20" width="10" height="10"><path d="M10 2v16M2 10h16M4.5 4.5l11 11M15.5 4.5l-11 11" stroke="#E0F2FE" stroke-width="1.8" stroke-linecap="round"/></svg>',
  fx_flame: '<svg viewBox="0 0 20 20" width="12" height="12"><path d="M10 2c1 4-2 5-2 8 0 1.5 1 2.5 2.5 2.5S13 11 13 9.5c1.5 1.5 2.5 3.5 2.5 5.5a5.5 5.5 0 0 1-11 0c0-3.5 3-6.5 5.5-13z" fill="#F97316"/><path d="M10 9c.6 1.8-.4 2.8-.4 4.2a1.8 1.8 0 0 0 3.6 0c0-1.6-1.4-2.8-3.2-4.2z" fill="#FACC15"/></svg>',
  fx_clouds: '<svg viewBox="0 0 26 16" width="18" height="11"><path d="M6 12h14a4 4 0 0 0 .5-7.9A5.5 5.5 0 0 0 10 3a4.5 4.5 0 0 0-4 9z" fill="#64748B"/><line x1="9" y1="13" x2="8" y2="16" stroke="#38BDF8" stroke-width="1.4"/><line x1="15" y1="13" x2="14" y2="16" stroke="#38BDF8" stroke-width="1.4"/></svg>',
  fx_treasure: '<svg viewBox="0 0 20 20" width="11" height="11"><circle cx="10" cy="10" r="6" fill="#FACC15" stroke="#B45309" stroke-width="1.5"/><circle cx="10" cy="10" r="3" fill="none" stroke="#FEF08A" stroke-width="1"/></svg>',
  fx_aurora: '<svg viewBox="0 0 20 20" width="12" height="12"><circle cx="10" cy="10" r="5" fill="#34D399" opacity="0.8"/></svg>',
  fx_lightning: '<svg viewBox="0 0 20 20" width="14" height="14"><path d="M12 1L5 11h5l-1 8 7-10h-5l1-8z" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1"/></svg>',
  fx_hearts: '<svg viewBox="0 0 20 20" width="11" height="11"><path d="M10 17s-6-4.2-6-8.5A3.5 3.5 0 0 1 10 6a3.5 3.5 0 0 1 6 2.5C16 12.8 10 17 10 17z" fill="#F472B6"/></svg>',
  fx_tester_girl: TESTER_GIRL_SVG
};

const COSMETIC_ITEMS = Array.of(
  { id: 'dice_diy', slot: 'diceSkin', rarity: 'base', name: 'Самоделка', desc: 'Деревянные кубики из внутренней древесины' },
  { id: 'dice_puzzle', slot: 'diceSkin', rarity: 'base', name: 'Головоломка', desc: 'Цвета кубика Рубика по числам 1–6' },
  { id: 'dice_origami', slot: 'diceSkin', rarity: 'base', name: 'Оригами', desc: 'Мятая сероватая бумага со сгибами и чернилами' },
  { id: 'dice_plush', slot: 'diceSkin', rarity: 'base', name: 'Плюш', desc: 'Мягкая плюшевая шерсть' },
  { id: 'fx_xmas', slot: 'nickEffect', rarity: 'base', name: 'Рождество', desc: 'Покачивающиеся игрушки и блики вокруг ника' },
  { id: 'fx_wind', slot: 'nickEffect', rarity: 'base', name: 'Ветер', desc: 'Полупрозрачные порывы ветра вокруг ника' },
  { id: 'em_whitedie', slot: 'nickEmoji', rarity: 'base', name: 'Белая кость', desc: 'Классический значок кубика' },
  { id: 'em_plane', slot: 'nickEmoji', rarity: 'base', name: 'Бумажный самолёт', desc: 'Бумажный самолётик у ника' },
  { id: 'dice_darkness', slot: 'diceSkin', rarity: 'rare', name: 'Темнота', desc: 'Тёмный куб с ещё более тёмными точками' },
  { id: 'dice_alloy', slot: 'diceSkin', rarity: 'rare', name: 'Сплав', desc: 'Шероховатый металл с микроцарапками' },
  { id: 'fx_sakura', slot: 'nickEffect', rarity: 'rare', name: 'Цветущая сакура', desc: 'Медленно падающие розовые лепестки' },
  { id: 'fx_snow', slot: 'nickEffect', rarity: 'rare', name: 'Снегопад', desc: 'Бело-синеватые снежинки вокруг ника' },
  { id: 'fx_flame', slot: 'nickEffect', rarity: 'rare', name: 'Пламя', desc: 'Живой огонь вокруг ника' },
  { id: 'em_clover', slot: 'nickEmoji', rarity: 'rare', name: 'Удача', desc: 'Четырёхлистный клевер' },
  { id: 'dice_vice', slot: 'diceSkin', rarity: 'elite', name: 'Вайс', desc: 'Виниловый бирюзово-розовый чёт/нечет' },
  { id: 'dice_dragster', slot: 'diceSkin', rarity: 'elite', name: 'Драгстер', desc: 'Переливающийся красный гоночный цвет' },
  { id: 'fx_clouds', slot: 'nickEffect', rarity: 'elite', name: 'Тучи', desc: 'Тучи, дождь и периодические грозы' },
  { id: 'em_bolt', slot: 'nickEmoji', rarity: 'elite', name: 'Разряд', desc: 'Короткая электрическая молния у ника' },
  { id: 'dice_ice', slot: 'diceSkin', rarity: 'exceptional', name: 'Лёд', desc: 'Полупрозрачный морозный лёд' },
  { id: 'fx_treasure', slot: 'nickEffect', rarity: 'exceptional', name: 'Сокровище', desc: 'Медленно падающие монеты и самоцветы' }
);

COSMETIC_ITEMS.push(
  { id: 'dice_crystal', slot: 'diceSkin', rarity: 'legendary', name: 'Кристалл', desc: 'Белый драгоценный камень с дисперсией и бликами' },
  { id: 'dice_flame', slot: 'diceSkin', rarity: 'legendary', name: 'Пламя', desc: 'Анимированная текстура огня' },
  { id: 'dice_spark', slot: 'diceSkin', rarity: 'legendary', name: 'Разряд', desc: 'Яркие синие молнии с белой сердцевиной' },
  { id: 'dice_neon', slot: 'diceSkin', rarity: 'legendary', name: 'Неон', desc: 'Желтовато-белый неон на чёрных гранях' },
  { id: 'dice_smoke', slot: 'diceSkin', rarity: 'legendary', name: 'Дым', desc: 'Анимированная текстура дыма' },
  { id: 'dice_gamecore', slot: 'diceSkin', rarity: 'legendary', name: 'Геймкор', desc: 'Голубые голографические глитчи' },
  { id: 'dice_concrete', slot: 'diceSkin', rarity: 'legendary', name: 'Бетон', desc: 'Текстура мокрого асфальта' },
  { id: 'dice_python', slot: 'diceSkin', rarity: 'legendary', name: 'Альбино питон', desc: 'Белая змеиная кожа' },
  { id: 'fx_aurora', slot: 'nickEffect', rarity: 'legendary', name: 'Северное сияние', desc: 'Переливы полярного сияния' },
  { id: 'fx_lightning', slot: 'nickEffect', rarity: 'legendary', name: 'Разряд', desc: 'Сильное электричество вокруг ника' },
  { id: 'fx_hearts', slot: 'nickEffect', rarity: 'legendary', name: 'Симпатия', desc: 'Медленно падающие розовые сердечки' },
  { id: 'em_fire', slot: 'nickEmoji', rarity: 'legendary', name: 'Пламя', desc: 'Реалистичный огонь рядом с ником' },
  { id: 'em_meow', slot: 'nickEmoji', rarity: 'legendary', name: 'Мяу', desc: 'Котик рядом с ником' },
  { id: 'em_demon', slot: 'nickEmoji', rarity: 'legendary', name: 'Демон', desc: 'Красный рогатый демон' },
  { id: 'em_death', slot: 'nickEmoji', rarity: 'legendary', name: 'Смерть', desc: 'Смерть в капюшоне без косы' },
  { id: 'dice_tester_girl', slot: 'diceSkin', rarity: 'exclusive', name: 'Рыжуля', desc: 'Эксклюзивный набор тестера на тёплом жёлтом фоне' },
  { id: 'fx_tester_girl', slot: 'nickEffect', rarity: 'exclusive', name: 'Рыжуля', desc: 'Эксклюзивный фон и частицы для тестера' },
  { id: 'em_tester_girl', slot: 'nickEmoji', rarity: 'exclusive', name: 'Рыжуля', desc: 'Эксклюзивный статус тестера рядом с ником' }
);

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
  const presets = Array.of(
    { l: 8, d: 0.0, dur: 2.8, s: 0.85 }, { l: 21, d: 1.1, dur: 3.5, s: 1.05 },
    { l: 34, d: 0.4, dur: 3.1, s: 0.78 }, { l: 47, d: 1.8, dur: 3.7, s: 1.0 },
    { l: 59, d: 0.7, dur: 2.9, s: 0.9 }, { l: 71, d: 2.1, dur: 3.4, s: 1.1 },
    { l: 83, d: 1.4, dur: 3.0, s: 0.82 }, { l: 15, d: 2.4, dur: 3.6, s: 0.95 },
    { l: 65, d: 0.2, dur: 3.3, s: 0.85 }
  );
  let html = '<span class="nick-fx-layer fx-type-' + fxId + specCls + '">';
  for (let i = 0; i < Math.min(count, presets.length); i++) {
    const p = presets.at(i);
    html += '<span class="fx-particle" style="left:' + p.l + '%;animation-delay:-' + p.d + 's;animation-duration:' + p.dur + 's;--p-scale:' + p.s + '">' + fallback + '</span>';
  }
  return html + '</span>';
}

function buildMiniDieHtml(skinId, specialVariant, sizePx = 32, faceNum = 5) {
  const isAnim = (typeof ANIMATED_SKINS !== 'undefined' && ANIMATED_SKINS.has(skinId)) || specialVariant === 'gold' || specialVariant === 'rainbow';
  const specCls = specialVariant ? (' special-die-' + specialVariant) : '';
  return '<canvas class="skin-2d-canvas' + specCls + '" width="128" height="128" data-skin="' + skinId + '" data-spec="' + (specialVariant || '') + '" data-face="' + faceNum + '" data-anim="' + (isAnim ? '1' : '0') + '" style="width:' + sizePx + 'px;height:' + sizePx + 'px;border-radius:6px;display:block;"></canvas>';
}

function getItemVisualHtml(item, specialVariant) {
  if (!item) return '';
  if (item.slot === 'diceSkin') return buildMiniDieHtml(item.id, specialVariant, 34, 5);
  if (item.slot === 'nickEmoji') {
    const specCls = specialVariant ? (' special-em-' + specialVariant) : '';
    return '<span class="status-preview-wrap' + specCls + '">' + getStatusIconHtml(item.id) + '</span>';
  }
  return '<div class="fx-mini-badge">' + buildNickEffectLayerHtml(item.id, specialVariant, 6) + '</div>';
}

function getCosmeticById(itemId) {
  if (!itemId) return null;
  return COSMETIC_ITEMS.find(it => it.id === itemId.split('__').at(0)) || null;
}

function parseInventoryKey(invKey) {
  if (!invKey || invKey === 'classic' || invKey === 'default') return { baseId: invKey || '', isSpecial: false };
  const parts = invKey.split('__');
  return { baseId: parts.at(0), isSpecial: parts.at(1) === 'special' };
}

function getProfileSpecialVariant(profile, baseId) {
  return (profile && profile.specialVariants) ? (profile.specialVariants[baseId] || null) : null;
}

function getOwnedList(profile) {
  return (profile && Array.isArray(profile.ownedItems)) ? profile.ownedItems : Array.of();
}

function getLuckCharges(profile = authState.profile) {
  const lc = (profile && profile.luckCharges) ? profile.luckCharges : {};
  return {
    rare: Math.max(0, Number(lc.rare) || 0),
    elite: Math.max(0, Number(lc.elite) || 0),
    exceptional: Math.max(0, Number(lc.exceptional) || 0),
    legendary: Math.max(0, Number(lc.legendary) || 0)
  };
}

function rollRandomCaseDrop(profile, luckTierId = null) {
  const tierCfg = luckTierId ? LUCK_TIERS.find(t => t.id === luckTierId) : null;
  const allowedKeys = tierCfg ? tierCfg.allowedRarities : Array.of('base', 'rare', 'elite', 'exceptional', 'legendary');

  const totalWeight = allowedKeys.reduce((sum, key) => sum + (RARITIES[key] ? RARITIES[key].weight : 0), 0);
  const roll = Math.random() * totalWeight;
  let acc = 0;
  let chosenRarity = allowedKeys.at(-1) || 'base';

  for (const rKey of allowedKeys) {
    acc += RARITIES[rKey].weight;
    if (roll < acc) { chosenRarity = rKey; break; }
  }

  const pool = COSMETIC_ITEMS.filter(it => it.rarity === chosenRarity);
  const item = pool.at(Math.floor(Math.random() * pool.length));
  const isSpecial = Math.random() < 0.10;
  let specialVariant = null;
  if (isSpecial) {
    specialVariant = getProfileSpecialVariant(profile, item.id) || SPECIAL_VARIANTS.at(Math.floor(Math.random() * SPECIAL_VARIANTS.length)).id;
  }
  return { item, isSpecial, specialVariant, invKey: isSpecial ? (item.id + '__special') : item.id };
}

function renderCasePreviewGrid() {
  const grid = document.getElementById('case-preview-grid');
  if (!grid) return;
  grid.innerHTML = '';

  COSMETIC_ITEMS.filter(it => it.rarity !== 'legendary' && it.rarity !== 'exclusive').forEach(it => {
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
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(grid);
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

  const hasMoney = (authState.profile.money || 0) >= CASE_PRICE;
  const spinBtn = document.getElementById('btn-spin-case');
  const luckBtn = document.getElementById('btn-open-luck-picker');
  if (spinBtn) {
    spinBtn.disabled = !hasMoney || isCaseSpinning;
    spinBtn.textContent = 'ОТКРЫТЬ ЗА ' + CASE_PRICE + ' $';
  }
  if (luckBtn) {
    luckBtn.disabled = !hasMoney || isCaseSpinning;
    luckBtn.textContent = '🍀 С УДАЧЕЙ • ' + CASE_PRICE + ' $';
  }
  renderCasePreviewGrid();
  modal.classList.add('active');
}

function openCaseLuckModal() {
  if (isCaseSpinning || !isUserLoggedIn()) return;
  const p = authState.profile;
  if ((p.money || 0) < CASE_PRICE) {
    showToast('Недостаточно валюты (нужно ' + CASE_PRICE + ' $)');
    return;
  }

  const modal = document.getElementById('modal-case-luck');
  const grid = document.getElementById('case-luck-options-grid');
  if (!modal || !grid) return;

  const charges = getLuckCharges(p);
  grid.innerHTML = '';

  LUCK_TIERS.forEach(tier => {
    const qty = charges[tier.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'luck-option-card';
    btn.disabled = qty <= 0;
    btn.innerHTML =
      '<span class="luck-count-badge">x' + qty + '</span>' +
      '<div class="luck-opt-icon">' + tier.icon + '</div>' +
      '<div class="luck-opt-title">' + tier.name + '</div>' +
      '<div class="luck-opt-desc">' + tier.desc + '</div>';

    btn.addEventListener('click', () => {
      if (qty <= 0) return;
      modal.classList.remove('active');
      spinStarterCase(tier.id);
    });
    grid.appendChild(btn);
  });

  modal.classList.add('active');
}

async function spinStarterCase(luckTierId = null) {
  if (isCaseSpinning || !isUserLoggedIn()) return;
  const p = authState.profile;
  if ((p.money || 0) < CASE_PRICE) {
    showToast('Недостаточно валюты (нужно ' + CASE_PRICE + ' $)');
    return;
  }

  const charges = getLuckCharges(p);
  if (luckTierId && (charges[luckTierId] || 0) <= 0) {
    showToast('Нет зарядов выбранной удачи');
    return;
  }

  isCaseSpinning = true;
  p.money -= CASE_PRICE;
  if (luckTierId) {
    p.luckCharges = Object.assign({}, charges, { [luckTierId]: Math.max(0, charges[luckTierId] - 1) });
  }
  renderProfileUI();

  const spinBtn = document.getElementById('btn-spin-case');
  const luckBtn = document.getElementById('btn-open-luck-picker');
  const closeBtn = document.getElementById('btn-close-case');
  if (spinBtn) spinBtn.disabled = true;
  if (luckBtn) luckBtn.disabled = true;
  if (closeBtn) closeBtn.disabled = true;

  document.getElementById('case-result-overlay')?.classList.add('hidden');
  const stage = document.getElementById('case-roulette-stage');
  const track = document.getElementById('case-roulette-track');
  stage?.classList.remove('hidden');

  const winDrop = rollRandomCaseDrop(p, luckTierId);
  const owned = getOwnedList(p);
  const isDuplicate = owned.includes(winDrop.invKey);

  const totalCards = 38;
  const winIndex = 32;
  track.innerHTML = '';
  track.style.transition = 'none';
  track.style.transform = 'translate3d(0px, 0, 0)';

  for (let i = 0; i < totalCards; i++) {
    const drop = i === winIndex ? winDrop : rollRandomCaseDrop(p, luckTierId);
    const rar = RARITIES[drop.item.rarity];
    const isSecret = drop.item.rarity === 'legendary';
    const isSpecCard = drop.isSpecial && !isSecret;
    const card = document.createElement('div');
    card.className = 'roulette-card rarity-' + drop.item.rarity + (isSpecCard ? (' special-card-' + drop.specialVariant) : '');
    card.style.setProperty('--rarity-color', rar.color);
    card.style.borderColor = rar.color;
    card.innerHTML = '<div class="rc-icon">' + (isSecret ? '❓' : getItemVisualHtml(drop.item, isSpecCard ? drop.specialVariant : null)) + '</div><div class="rc-name">' + (isSecret ? 'Секретный предмет' : getFullItemTitle(drop.item)) + '</div><div class="rc-badge" style="color:' + rar.color + '">' + (isSpecCard ? '✦ ОСОБАЯ' : rar.name) + '</div>';
    track.appendChild(card);
  }
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(track);

  void track.offsetWidth;
  const winCardEl = track.children.item(winIndex);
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
      money: p.money,
      xp: p.xp || 0,
      ownedItems: p.ownedItems || Array.of(),
      specialVariants: p.specialVariants || {},
      luckCharges: p.luckCharges || { rare: 0, elite: 0, exceptional: 0, legendary: 0 }
    }).catch(() => {});
    renderProfileUI();

    const overlay = document.getElementById('case-result-overlay');
    const resBox = document.getElementById('case-result-box');
    if (overlay && resBox) {
      const specObj = winDrop.isSpecial ? SPECIAL_VARIANTS.find(s => s.id === winDrop.specialVariant) : null;
      resBox.className = 'case-result-box rarity-' + winDrop.item.rarity + (winDrop.isSpecial ? (' special-card-' + winDrop.specialVariant) : '');
      resBox.style.setProperty('--rarity-color', rar.color);
      resBox.style.borderColor = rar.color;
      resBox.innerHTML = '<div class="cr-icon">' + getItemVisualHtml(winDrop.item, winDrop.isSpecial ? winDrop.specialVariant : null) + '</div><div class="cr-title" style="color:' + rar.color + '">' + getFullItemTitle(winDrop.item) + (specObj ? (' (' + specObj.badge + ')') : '') + '</div><div class="cr-desc">' + winDrop.item.desc + '</div>' + (isDuplicate ? '<div class="cr-dup-banner">♻️ ДУБЛИКАТ РАСПЫЛЁН: <strong>+' + compMoney + ' $</strong> и <strong>+' + compXp + ' XP</strong></div>' : '<div class="cr-new-banner">✨ ДОБАВЛЕНО В ИНВЕНТАРЬ!</div>');
      overlay.classList.remove('hidden');
      if (typeof attachCanvasSkins === 'function') attachCanvasSkins(resBox);
    }

    isCaseSpinning = false;
    const canAfford = (p.money || 0) >= CASE_PRICE;
    if (spinBtn) { spinBtn.disabled = !canAfford; spinBtn.textContent = 'ОТКРЫТЬ ЕЩЁ (' + CASE_PRICE + ' $)'; }
    if (luckBtn) { luckBtn.disabled = !canAfford; }
    if (closeBtn) closeBtn.disabled = false;
  }, spinDuration + 180);
}

function renderProfileShowcase(animate = false) {
  if (!isUserLoggedIn()) return;
  const p = authState.profile;
  const eq = p.equipped || {};
  const dParts = (eq.diceSkin || 'classic').split('__');
  const diceSkin = dParts.at(0);
  const diceSpec = dParts.at(1) === 'special' ? (getProfileSpecialVariant(p, diceSkin) || 'gold') : '';

  const previewWrap = document.getElementById('profile-dice-preview');
  if (previewWrap) {
    previewWrap.innerHTML = buildMiniDieHtml(diceSkin, diceSpec, 48, profilePreviewFace);
    if (typeof attachCanvasSkins === 'function') attachCanvasSkins(previewWrap);
    const cvs = previewWrap.querySelector('canvas');
    if (animate && cvs) {
      cvs.classList.remove('die-wobble', 'rolling');
      void cvs.offsetWidth;
      cvs.classList.add('die-wobble');
    }
  }

  const fParts = (eq.nickEffect || eq.nickBg || 'default').split('__');
  const nickEffect = fParts.at(0);
  const fxSpec = fParts.at(1) === 'special' ? (getProfileSpecialVariant(p, nickEffect) || 'gold') : '';
  const eParts = (eq.nickEmoji || '').split('__');
  const emBaseId = eParts.at(0);
  const emSpec = eParts.at(1) === 'special' ? (getProfileSpecialVariant(p, emBaseId) || 'gold') : '';

  const displayNick = p.nickname || authState.user.displayName || 'Игрок';
  const nickBadge = document.getElementById('profile-nick-badge');
  if (nickBadge) {
    const nextCls = 'profile-nick-badge nick-fx-' + nickEffect + (fxSpec ? (' special-' + fxSpec) : '');
    const sig = nextCls + '|' + displayNick + '|' + emBaseId + '|' + emSpec;
    if (nickBadge.dataset.renderSig !== sig) {
      nickBadge.dataset.renderSig = sig;
      nickBadge.className = nextCls;
      nickBadge.innerHTML = '';
      if (nickEffect && nickEffect !== 'default') nickBadge.insertAdjacentHTML('beforeend', buildNickEffectLayerHtml(nickEffect, fxSpec, 7));

      const strongEl = document.createElement('strong');
      strongEl.id = 'profile-nickname-text';
      strongEl.className = 'profile-nick-val';
      strongEl.style.position = 'relative';
      strongEl.style.zIndex = '2';
      strongEl.textContent = displayNick;
      nickBadge.appendChild(strongEl);

      if (emBaseId) {
        const stSpan = document.createElement('span');
        stSpan.className = 'nick-status-emoji' + (emSpec ? (' special-em-' + emSpec) : '');
        stSpan.style.position = 'relative';
        stSpan.style.zIndex = '2';
        stSpan.innerHTML = getStatusIconHtml(emBaseId);
        nickBadge.appendChild(stSpan);
      }
    }
  }
  const mobDie = document.getElementById('mob-shop-mini-die');
  const mobNick = document.getElementById('mob-shop-nick');
  if (mobDie) {
    mobDie.innerHTML = buildMiniDieHtml(diceSkin, diceSpec, 22, 5);
    if (typeof attachCanvasSkins === 'function') attachCanvasSkins(mobDie);
  }
  if (mobNick) mobNick.textContent = displayNick;
}

function rollProfilePreviewDie() {
  sound.roll();
  let next = Math.floor(Math.random() * 6) + 1;
  if (next === profilePreviewFace) next = (next % 6) + 1;
  profilePreviewFace = next;

  const previewWrap = document.getElementById('profile-dice-preview');
  const cvs = previewWrap ? previewWrap.querySelector('canvas.skin-2d-canvas') : null;
  if (cvs) {
    cvs.dataset.face = String(next);
    if (typeof attachCanvasSkins === 'function') attachCanvasSkins(previewWrap);
    cvs.classList.remove('die-wobble', 'rolling');
    void cvs.offsetWidth;
    cvs.classList.add('die-wobble');
  } else {
    renderProfileShowcase(true);
  }
}

function renderEquipPickerItems() {
  if (!isUserLoggedIn()) return;
  const grid = document.getElementById('hotbar-picker-grid');
  if (!grid) return;
  const isScenePreview = typeof hub3d !== 'undefined' && hub3d.previewActive;
  const slot = isScenePreview ? 'diceSkin' : currentPickerSlot;
  currentPickerSlot = slot;

  const slotTabs = document.getElementById('inv-slot-tabs');
  if (slotTabs) slotTabs.classList.toggle('hidden', isScenePreview);

  const p = authState.profile;
  const owned = getOwnedList(p);
  const currentVal = (p.equipped || {})[slot] || (slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '');

  document.querySelectorAll('.picker-sort-btn[data-sort]').forEach(btn => btn.classList.toggle('active', btn.dataset.sort === currentPickerSort));
  document.querySelectorAll('[data-inv-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.invTab === slot));

  const defaultId = slot === 'diceSkin' ? 'classic' : slot === 'nickEffect' ? 'default' : '';
  const defaultName = slot === 'diceSkin' ? 'Кости – Классика' : slot === 'nickEffect' ? 'Без эффекта' : 'Без статуса';
  const defaultPreview = slot === 'diceSkin' ? buildMiniDieHtml('classic', null, 34, 5) : '◻️';

  const ownedEntries = Array.of();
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
    : Array.of({ invKey: defaultId, name: defaultName, previewHtml: defaultPreview, rarityId: 'base', rarityColor: 'var(--border-color)', isSpecial: false, variant: null }, ...ownedEntries);

  grid.innerHTML = '';
  if (allEntries.length === 0) {
    grid.innerHTML = '<p class="dice-hint" style="grid-column:1/-1;padding:12px;">Особых предметов в этой категории пока нет</p>';
    return;
  }

  allEntries.forEach(ent => {
    const isEquipped = ent.invKey === currentVal;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-item-btn rarity-' + ent.rarityId + (ent.isSpecial ? (' special-card-' + ent.variant) : '');
    btn.style.setProperty('--rarity-color', ent.rarityColor);
    btn.style.borderColor = ent.rarityColor;
    btn.innerHTML = (isEquipped ? '<span class="picker-check-badge">✓</span>' : '') + '<div class="pi-icon">' + ent.previewHtml + '</div><span class="pi-name">' + ent.name + (ent.isSpecial ? ' ✦' : '') + '</span>';
    btn.addEventListener('click', async () => {
      p.equipped = Object.assign({}, p.equipped, { [slot]: ent.invKey });
      await rtdb.ref('users/' + authState.user.uid + '/equipped/' + slot).set(ent.invKey).catch(() => {});
      updateHotbarLabels();
      renderEquipPickerItems();
      if (typeof renderDice === 'function') renderDice(false);
      showToast('Экипировано: ' + ent.name);
    });
    grid.appendChild(btn);
  });
  if (typeof attachCanvasSkins === 'function') attachCanvasSkins(grid);
}

function openEquipPicker(slot = 'diceSkin') {
  if (!isUserLoggedIn()) return;
  const modal = document.getElementById('modal-inventory');
  const titleEl = document.getElementById('hotbar-picker-title');
  if (!modal) return;
  const isScenePreview = typeof hub3d !== 'undefined' && hub3d.previewActive;
  currentPickerSlot = isScenePreview ? 'diceSkin' : slot;
  const titles = { diceSkin: 'ИНВЕНТАРЬ: КОСТИ', nickEffect: 'ИНВЕНТАРЬ: ЭФФЕКТЫ', nickEmoji: 'ИНВЕНТАРЬ: СТАТУСЫ' };
  if (titleEl) titleEl.textContent = titles[currentPickerSlot] || 'ИНВЕНТАРЬ';
  renderEquipPickerItems();
  modal.classList.add('active');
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
