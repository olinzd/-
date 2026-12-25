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
  { id: 'dice_diy', slot: 'diceSkin', rarity: 'base', theme: 'craft', name: 'Самоделка', desc: 'Деревянные кубики' },
  { id: 'dice_puzzle', slot: 'diceSkin', rarity: 'base', theme: 'craft', name: 'Головоломка', desc: 'Цвета кубика Рубика по числам 1–6' },
  { id: 'dice_origami', slot: 'diceSkin', rarity: 'base', theme: 'craft', name: 'Оригами', desc: 'Бумажные грани со сгибами' },
  { id: 'dice_plush', slot: 'diceSkin', rarity: 'base', theme: 'craft', name: 'Плюш', desc: 'Мягкая плюшевая текстура' },
  { id: 'fx_xmas', slot: 'nickEffect', rarity: 'base', theme: 'winter', name: 'Рождество', desc: 'Ёлочные огоньки и игрушки у ника' },
  { id: 'fx_wind', slot: 'nickEffect', rarity: 'base', theme: 'nature', name: 'Ветер', desc: 'Плавные потоки воздуха вокруг ника' },
  { id: 'em_whitedie', slot: 'nickEmoji', rarity: 'base', theme: 'craft', name: 'Белая кость', desc: 'Классический значок кубика' },
  { id: 'em_plane', slot: 'nickEmoji', rarity: 'base', theme: 'craft', name: 'Бумажный самолёт', desc: 'Лёгкий бумажный самолётик' },

  { id: 'dice_darkness', slot: 'diceSkin', rarity: 'rare', theme: 'storm', name: 'Темнота', desc: 'Почти чёрные угольные кости' },
  { id: 'dice_alloy', slot: 'diceSkin', rarity: 'rare', theme: 'cyber', name: 'Сплав', desc: 'Холодный металлический блеск' },
  { id: 'fx_sakura', slot: 'nickEffect', rarity: 'rare', theme: 'nature', name: 'Цветущая сакура', desc: 'Падающие розовые лепестки вишни' },
  { id: 'fx_snow', slot: 'nickEffect', rarity: 'rare', theme: 'winter', name: 'Снегопад', desc: 'Реалистичный мягкий снегопад' },
  { id: 'fx_flame', slot: 'nickEffect', rarity: 'rare', theme: 'inferno', name: 'Пламя', desc: 'Языки пламени снизу ника' },
  { id: 'em_clover', slot: 'nickEmoji', rarity: 'rare', theme: 'nature', name: 'Удача', desc: 'Четырёхлистный клевер' },

  { id: 'dice_vice', slot: 'diceSkin', rarity: 'elite', theme: 'cyber', name: 'Вайс', desc: 'Розово-бирюзовый неон заката' },
  { id: 'dice_dragster', slot: 'diceSkin', rarity: 'elite', theme: 'inferno', name: 'Драгстер', desc: 'Красно-белые гоночные полосы' },
  { id: 'fx_clouds', slot: 'nickEffect', rarity: 'elite', theme: 'storm', name: 'Тучи', desc: 'Грозовые тучи, дождь и вспышки' },
  { id: 'em_bolt', slot: 'nickEmoji', rarity: 'elite', theme: 'storm', name: 'Разряд', desc: 'Электрическая молния' },

  { id: 'dice_ice', slot: 'diceSkin', rarity: 'exceptional', theme: 'winter', name: 'Лёд', desc: 'Полупрозрачный морозный лёд' },
  { id: 'fx_treasure', slot: 'nickEffect', rarity: 'exceptional', theme: 'royal', name: 'Сокровище', desc: 'Медленно падающее золото и самоцветы' },

  { id: 'dice_crystal', slot: 'diceSkin', rarity: 'legendary', theme: 'royal', name: 'Кристалл', desc: 'Алмазные переливающиеся грани' },
  { id: 'dice_flame', slot: 'diceSkin', rarity: 'legendary', theme: 'inferno', name: 'Пламя', desc: 'Огненные пылающие кости' },
  { id: 'dice_spark', slot: 'diceSkin', rarity: 'legendary', theme: 'storm', name: 'Разряд', desc: 'Электрические дуги по граням' },
  { id: 'dice_neon', slot: 'diceSkin', rarity: 'legendary', theme: 'cyber', name: 'Неон', desc: 'Светящийся голубой неон' },
  { id: 'dice_smoke', slot: 'diceSkin', rarity: 'legendary', theme: 'inferno', name: 'Дым', desc: 'Полупрозрачный дым с искорками' },
  { id: 'dice_gamecore', slot: 'diceSkin', rarity: 'legendary', theme: 'cyber', name: 'Геймкор', desc: 'Голограммные голубые грани' },
  { id: 'dice_concrete', slot: 'diceSkin', rarity: 'legendary', theme: 'storm', name: 'Бетон', desc: 'Текстура мокрого асфальта' },
  { id: 'dice_python', slot: 'diceSkin', rarity: 'legendary', theme: 'nature', name: 'Альбино питон', desc: 'Белая змеиная кожа' },
  { id: 'fx_aurora', slot: 'nickEffect', rarity: 'legendary', theme: 'winter', name: 'Северное сияние', desc: 'Переливы полярного сияния' },
  { id: 'fx_lightning', slot: 'nickEffect', rarity: 'legendary', theme: 'storm', name: 'Разряд', desc: 'Молнии вокруг ника' },
  { id: 'fx_hearts', slot: 'nickEffect', rarity: 'legendary', theme: 'royal', name: 'Симпатия', desc: 'Парящие сердечки' },
  { id: 'em_fire', slot: 'nickEmoji', rarity: 'legendary', theme: 'inferno', name: 'Пламя', desc: 'Живой огонь у ника' },
  { id: 'em_meow', slot: 'nickEmoji', rarity: 'legendary', theme: 'nature', name: 'Мяу', desc: 'Милый котик' },
  { id: 'em_demon', slot: 'nickEmoji', rarity: 'legendary', theme: 'inferno', name: 'Демон', desc: 'Хитрый демон' },
  { id: 'em_death', slot: 'nickEmoji', rarity: 'legendary', theme: 'storm', name: 'Смерть', desc: 'Череп в чёрном капюшоне' }
];
const ICON_EXISTS_CACHE = {};

function checkIconAvailable(path) {
  if (path in ICON_EXISTS_CACHE) return ICON_EXISTS_CACHE[path];
  ICON_EXISTS_CACHE[path] = false;
  fetch(path, { method: 'HEAD' }).then(res => {
    if (res.ok) {
      ICON_EXISTS_CACHE[path] = true;
      if (typeof renderProfileShowcase === 'function') renderProfileShowcase(false);
    }
  }).catch(() => {});
  return false;
}

function getFullItemTitle(item) {
  if (!item) return '';
  return (SLOT_PREFIX[item.slot] || '') + item.name;
}

function getItemDropChance(item, isSpecial) {
  const rar = RARITIES[item.rarity] || RARITIES.base;
  const poolSize = COSMETIC_ITEMS.filter(it => it.rarity === item.rarity).length || 1;
  const baseChance = rar.weight / poolSize;
  return isSpecial ? (baseChance * 0.1) : (baseChance * 0.9);
}

function getStatusIconHtml(itemId) {
  const path = 'icons/' + itemId + '.svg';
  if (checkIconAvailable(path)) {
    return '<img src="' + path + '" class="status-svg-icon" alt="">';
  }
  return STATUS_SVGS[itemId] || '';
}

function buildNickEffectLayerHtml(fxId, specialVariant, count = 9) {
  if (!fxId || fxId === 'default') return '';
  const path = 'icons/' + fxId + '.svg';
  const useImg = checkIconAvailable(path);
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
    const inner = useImg ? '<img src="' + path + '" class="fx-p-icon" alt="">' : fallback;
    html += '<span class="fx-particle" style="left:' + p.l + '%;animation-delay:-' + p.d + 's;animation-duration:' + p.dur + 's;--p-scale:' + p.s + '">' + inner + '</span>';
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
