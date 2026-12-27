function showToast(msg) {
  const layer = document.getElementById('toast-layer');
  if (!layer || !msg) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  layer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

function checkSpecialCombos() {
  state.previewIndices = [];
  if (!state.hasRolledThisTurn || typeof calculateScore !== 'function') {
    state.highlightedIndices = [];
    return;
  }

  const activePlayer = state.players[state.currentPlayerIndex];
  const scores = (activePlayer && activePlayer.scores) ? activePlayer.scores : {};
  const isAvailable = (catId) => typeof scores[catId] !== 'number';

  const priority = [
    'yahtzee', 'largeStraight', 'smallStraight', 'fullHouse', 'fourKind', 'threeKind',
    'sixes', 'fives', 'fours', 'threes', 'twos', 'ones', 'chance'
  ];

  if (calculateScore('yahtzee', state.dice) === 50 && (isAvailable('yahtzee') || scores.yahtzee === 50)) {
    state.highlightedIndices = Array.of(0, 1, 2, 3, 4);
    const key = 'yahtzee_' + state.dice.join('');
    if (state.lastAnnouncedKey !== key) {
      state.lastAnnouncedKey = key;
      if (typeof sound !== 'undefined' && sound.yahtzee) sound.yahtzee();
      launchConfetti();
      showToast(scores.yahtzee === 50 ? '🎉 БОНУСНАЯ ЯХТА! +100 ОЧКОВ!' : '🎉 ЯХТА! 50 ОЧКОВ!');
    }
    return;
  }

  for (let i = 0; i < priority.length; i++) {
    const catId = priority[i];
    if (!isAvailable(catId)) continue;
    const pts = calculateScore(catId, state.dice);
    if (pts > 0) {
      state.highlightedIndices = typeof getComboIndices === 'function' ? getComboIndices(catId, state.dice) : [];
      if (catId === 'largeStraight') {
        const key = 'ls_' + state.dice.join('');
        if (state.lastAnnouncedKey !== key) {
          state.lastAnnouncedKey = key;
          if (typeof sound !== 'undefined' && sound.combo) sound.combo();
        }
      }
      return;
    }
  }
  state.highlightedIndices = [];
}

function launchConfetti() {
  const layer = document.getElementById('confetti-layer');
  if (!layer) return;
  const colors = ['#EF4444', '#3B82F6', '#22C55E', '#FACC15', '#A855F7', '#EC4899'];
  for (let i = 0; i < 48; i++) {
    const piece = document.createElement('div');
    piece.style.position = 'absolute';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.top = '-14px';
    piece.style.width = (7 + Math.random() * 6) + 'px';
    piece.style.height = (7 + Math.random() * 6) + 'px';
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    piece.style.opacity = '0.95';
    piece.style.transition = 'transform ' + (1.4 + Math.random() * 1.1) + 's cubic-bezier(0.22, 1, 0.36, 1), opacity 1.8s ease';
    layer.appendChild(piece);

    requestAnimationFrame(() => {
      const dx = (Math.random() - 0.5) * 220;
      const dy = window.innerHeight + 60;
      const rot = Math.floor(Math.random() * 720);
      piece.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + rot + 'deg)';
      piece.style.opacity = '0';
    });
    setTimeout(() => piece.remove(), 2600);
  }
}

const HOW_TO_PLAY_STEPS = [
  {
    title: '1. Цель партии — 13 раундов',
    desc: 'В каждой партии ровно 13 раундов. За каждый ход вы обязаны записать результат в одну из 13 свободных строк таблицы. Если ни одна комбинация не подошла — придётся записать 0 в любую свободную ячейку.',
    sample: Array.of(2, 4, 5, 5, 6),
    active: Array.of(0, 1, 2, 3, 4)
  },
  {
    title: '2. До 3 бросков и «ХОЛД» костей',
    desc: 'В свой ход у вас есть 3 броска. После первого или второго броска нажмите на нужные кубики (подсветятся жёлтым «ХОЛД»), чтобы зафиксировать их, а остальные перебросить.',
    sample: Array.of(5, 5, 2, 1, 5),
    held: Array.of(0, 1, 4)
  },
  {
    title: '3. Бонус верхней секции (+35 очков)',
    desc: 'В верхних 6 строках («Единицы» — «Шестёрки») суммируются только кости нужного номинала. Если их общая сумма достигнет 63 или больше (в среднем по 3 кости каждого номинала), вы получите бонус +35 очков.',
    sample: Array.of(6, 6, 6, 2, 3),
    active: Array.of(0, 1, 2)
  },
  {
    title: '4. Повторная Яхта (+100 очков)',
    desc: 'Если вы уже закрыли «Яхту» на 50 очков и снова выбросили 5 одинаковых кубиков, вы получаете +100 бонусных очков и записываете текущий бросок в любую другую свободную строку (Джокер).',
    sample: Array.of(4, 4, 4, 4, 4),
    active: Array.of(0, 1, 2, 3, 4)
  },
  {
    title: '5. Режимы: Виртуальные, Живые и Онлайн',
    desc: 'Играйте компанией на одном экране, используйте «Живые кости» как умный блокнот для настольных кубиков (выставляя грани стрелками или колёсиком) или создайте онлайн-комнату по 4-значному коду.'
  }
];

function buildSampleDiceRow(sampleArr, activeArr = [], heldArr = []) {
  const row = document.createElement('div');
  row.className = 'mini-dice-row';
  const activeSet = new Set(activeArr);
  const heldSet = new Set(heldArr);

  sampleArr.forEach((val, idx) => {
    const md = document.createElement('div');
    let cls = 'mini-die';
    if (heldSet.has(idx)) cls += ' held-sample';
    else if (activeSet.size > 0 && !activeSet.has(idx)) cls += ' dimmed';
    md.className = cls;

    const pips = (typeof PIP_MAP !== 'undefined' && PIP_MAP[val]) ? PIP_MAP[val] : [];
    for (let c = 0; c < 9; c++) {
      const dot = document.createElement('span');
      if (pips.includes(c)) dot.className = 'pip';
      md.appendChild(dot);
    }
    row.appendChild(md);
  });
  return row;
}

function renderVisualRules() {
  const comboList = document.getElementById('visual-combos-list');
  if (comboList && typeof CATEGORIES !== 'undefined') {
    comboList.innerHTML = '';
    CATEGORIES.forEach(cat => {
      const card = document.createElement('div');
      card.className = 'combo-card';

      const textWrap = document.createElement('div');
      textWrap.className = 'combo-card-text';
      const title = document.createElement('strong');
      title.textContent = cat.name;
      const desc = document.createElement('span');
      desc.textContent = cat.desc || '';
      textWrap.append(title, desc);

      const sampleArr = String(cat.sample || '1,2,3,4,5').split(',').map(Number);
      const activeArr = String(cat.active || '').split(',').filter(Boolean).map(Number);
      card.append(textWrap, buildSampleDiceRow(sampleArr, activeArr));
      comboList.appendChild(card);
    });
  }

  const howList = document.getElementById('how-to-play-list');
  if (howList) {
    howList.innerHTML = '';
    HOW_TO_PLAY_STEPS.forEach(step => {
      const card = document.createElement('div');
      card.className = 'howto-card';

      const textWrap = document.createElement('div');
      textWrap.className = 'howto-card-text';
      const title = document.createElement('div');
      title.className = 'howto-card-title';
      title.textContent = step.title;
      const desc = document.createElement('div');
      desc.className = 'howto-card-desc';
      desc.textContent = step.desc;
      textWrap.append(title, desc);
      card.appendChild(textWrap);

      if (step.sample) {
        card.appendChild(buildSampleDiceRow(step.sample, step.active || [], step.held || []));
      }
      howList.appendChild(card);
    });
  }
}

function switchRulesSlide(idx) {
  const slideIdx = Number(idx) === 1 ? 1 : 0;
  const pill = document.getElementById('rules-slider-pill');
  if (pill) pill.style.transform = 'translateX(' + (slideIdx * 100) + '%)';

  document.querySelectorAll('.rules-slider-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.rulesSlide) === slideIdx);
  });
  document.getElementById('rules-slide-0')?.classList.toggle('active', slideIdx === 0);
  document.getElementById('rules-slide-1')?.classList.toggle('active', slideIdx === 1);
}

function renderReactionsGrid() {
  const grid = document.getElementById('reactions-grid');
  if (!grid || typeof REACTIONS === 'undefined') return;
  grid.innerHTML = '';

  REACTIONS.forEach(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'reaction-choice-btn';
    btn.textContent = item.emoji;
    btn.addEventListener('click', () => {
      if (state.reactionCooldown) return;
      state.reactionCooldown = true;
      const toggleBtn = document.getElementById('btn-reactions-toggle');
      if (toggleBtn) toggleBtn.classList.add('is-cooldown');
      document.getElementById('reactions-popover')?.classList.add('hidden');
      if (typeof sendOnlineReaction === 'function') sendOnlineReaction(item.id);
      setTimeout(() => {
        state.reactionCooldown = false;
        if (toggleBtn) toggleBtn.classList.remove('is-cooldown');
      }, 2200);
    });
    grid.appendChild(btn);
  });
}

function showFloatingReaction(reactionIdOrEmoji, senderName, colorHex, xPct = 50, yPct = 40) {
  const layer = document.getElementById('reactions-layer');
  if (!layer) return;

  const found = (typeof REACTIONS !== 'undefined')
    ? REACTIONS.find(r => r.id === reactionIdOrEmoji || r.emoji === reactionIdOrEmoji)
    : null;
  const displayEmoji = found ? found.emoji : reactionIdOrEmoji;
  const soundId = found ? found.id : reactionIdOrEmoji;

  const dir = Math.random() > 0.5 ? 1 : -1;
  const driftBase = dir * (24 + Math.floor(Math.random() * 24));
  const swayAmp = 10 + Math.floor(Math.random() * 7);

  const bubble = document.createElement('div');
  bubble.className = 'reaction-bubble';
  bubble.style.left = xPct + '%';
  bubble.style.top = yPct + '%';
  bubble.style.setProperty('--rx-color', colorHex || '#3B82F6');
  bubble.style.setProperty('--rx-dx1', Math.round(driftBase * 0.25 + dir * swayAmp) + 'px');
  bubble.style.setProperty('--rx-dx2', Math.round(driftBase * 0.5 - dir * swayAmp * 0.75) + 'px');
  bubble.style.setProperty('--rx-dx3', Math.round(driftBase * 0.75 + dir * swayAmp * 0.6) + 'px');
  bubble.style.setProperty('--rx-dx4', Math.round(driftBase * 0.9 - dir * swayAmp * 0.35) + 'px');
  bubble.style.setProperty('--rx-dx5', Math.round(driftBase * 1.15) + 'px');

  const swayWrap = document.createElement('div');
  swayWrap.className = 'reaction-sway-wrap';

  const circle = document.createElement('div');
  circle.className = 'reaction-circle';
  circle.textContent = displayEmoji;

  const tag = document.createElement('div');
  tag.className = 'reaction-sender-tag';
  tag.textContent = senderName || 'Игрок';

  swayWrap.append(circle, tag);
  bubble.appendChild(swayWrap);
  layer.appendChild(bubble);
  if (typeof sound !== 'undefined' && sound.reaction) sound.reaction(soundId);
  setTimeout(() => bubble.remove(), 2650);
}


const NEWS_CATEGORIES = {
  major: { label: 'Крупное обновление', cls: 'news-cat-major' },
  minor: { label: 'Обновление', cls: 'news-cat-minor' },
  patch: { label: 'Хотфикс / Патч', cls: 'news-cat-patch' },
  teaser: { label: 'Тизер / Новость', cls: 'news-cat-teaser' }
};

const NEWS_POSTS = [
  {
    id: 'upd_1_4',
    category: 'major',
    version: 'v1.4',
    date: '27.12.2026',
    image: '', // Путь к картинке: 'pics/update-1-4.webp' (1200x675 px, 16:9)
    title: 'Социальный сезон, Батлпасс и 3D-камера',
    summary: 'Крупное обновление с Батлпассом, ежедневными заданиями, системой друзей и зумом 3D-стола.',
    text: 'Мы обновили игру до версии 1.4! Теперь на ПК можно приближать и отдалять 3D-сцену колёсиком мыши прямо во время партии, выполнять ежедневные задания и прокачивать Батлпасс с пассивными бонусами.',
    changes: [
      'Добавлен зум 3D-сцены колёсиком мыши на ПК (от 2x приближения до 3x отдаления).',
      'В Магазине открыт Батлпасс с эксклюзивными наградами, бустером XP/$ и удачей в кейсах.',
      'Добавлены 3 ежедневных задания с таймером обновления и наградами.',
      'Появилась система друзей и обмен предметами из инвентаря (Трейды).'
    ]
  },
  {
    id: 'patch_1_3_2',
    category: 'patch',
    version: 'v1.3.2',
    date: '21.12.2026',
    image: '',
    title: 'Исправление анимаций профилей и оптимизация',
    summary: 'Устранили перезапуск эффектов никнейма при клике по кубикам во время хода.',
    text: 'Небольшой технический патч, исправляющий сброс CSS-анимаций эффектов вокруг ника в таблице очков и нижнем доке при взаимодействии с костями.',
    changes: [
      'Эффекты и статусы профилей в таблице больше не перезапускаются при каждом броске или холде.',
      'Улучшена проверка уникальности 4-значного кода при создании онлайн-комнаты.'
    ]
  },
  {
    id: 'teaser_winter',
    category: 'teaser',
    version: '',
    date: '15.12.2026',
    image: '',
    title: 'Скоро: Новые коллекции кейсов и турниры',
    summary: 'Делимся планами на будущие сезоны и новыми визуальными эффектами.',
    text: 'В следующих обновлениях мы планируем добавить новые тематические кейсы, сезонную таблицу лидеров и дополнительные 3D-арены для игры с друзьями.',
    changes: []
  }
];

let currentNewsFilter = 'all';


function openNewsDetailModal(post) {
  const modal = document.getElementById('modal-news-detail');
  const badgesEl = document.getElementById('news-modal-badges');
  const bodyEl = document.getElementById('news-modal-body');
  if (!modal || !badgesEl || !bodyEl || !post) return;

  const cat = NEWS_CATEGORIES[post.category] || NEWS_CATEGORIES.minor;
  badgesEl.innerHTML = '';

  const catPill = document.createElement('span');
  catPill.className = 'news-cat-pill ' + cat.cls;
  catPill.textContent = cat.label;
  badgesEl.appendChild(catPill);

  if (post.version) {
    const ver = document.createElement('span');
    ver.className = 'news-ver-tag';
    ver.textContent = post.version;
    badgesEl.appendChild(ver);
  }

  const dt = document.createElement('span');
  dt.className = 'news-date';
  dt.textContent = post.date;
  badgesEl.appendChild(dt);

  bodyEl.innerHTML = '';
  if (post.image) {
    const img = document.createElement('img');
    img.className = 'news-modal-cover';
    img.src = post.image;
    img.alt = post.title;
    img.onerror = () => img.remove();
    bodyEl.appendChild(img);
  }

  const h2 = document.createElement('h2');
  h2.className = 'news-modal-title';
  h2.textContent = post.title;
  bodyEl.appendChild(h2);

  if (post.text) {
    const p = document.createElement('p');
    p.className = 'news-modal-text';
    p.textContent = post.text;
    bodyEl.appendChild(p);
  }

  if (Array.isArray(post.changes) && post.changes.length > 0) {
    const ul = document.createElement('ul');
    ul.className = 'news-changes-list';
    post.changes.forEach(line => {
      const li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    });
    bodyEl.appendChild(ul);
  }

  modal.classList.add('active');
}

function renderNewsFeed(filterCat = currentNewsFilter) {
  currentNewsFilter = filterCat || 'all';
  const list = document.getElementById('news-feed-list');
  if (!list) return;

  document.querySelectorAll('.news-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.newsCat === currentNewsFilter);
  });

  const items = currentNewsFilter === 'all'
    ? NEWS_POSTS
    : NEWS_POSTS.filter(p => p.category === currentNewsFilter);

  list.innerHTML = '';
  items.forEach(post => {
    const cat = NEWS_CATEGORIES[post.category] || NEWS_CATEGORIES.minor;
    const card = document.createElement('article');
    card.className = 'news-card';
    card.addEventListener('click', () => openNewsDetailModal(post));

    if (post.image) {
      const img = document.createElement('img');
      img.className = 'news-card-cover';
      img.src = post.image;
      img.alt = post.title;
      img.loading = 'lazy';
      img.onerror = () => img.remove();
      card.appendChild(img);
    }

    const content = document.createElement('div');
    content.className = 'news-card-content';

    const top = document.createElement('div');
    top.className = 'news-card-top';
    const catPill = document.createElement('span');
    catPill.className = 'news-cat-pill ' + cat.cls;
    catPill.textContent = cat.label;
    top.appendChild(catPill);

    if (post.version) {
      const ver = document.createElement('span');
      ver.className = 'news-ver-tag';
      ver.textContent = post.version;
      top.appendChild(ver);
    }

    const dt = document.createElement('span');
    dt.className = 'news-date';
    dt.textContent = post.date;
    top.appendChild(dt);

    const title = document.createElement('h3');
    title.className = 'news-card-title';
    title.textContent = post.title;

    const summary = document.createElement('p');
    summary.className = 'news-card-summary';
    summary.textContent = post.summary;

    const more = document.createElement('span');
    more.className = 'news-read-more';
    more.textContent = 'Читать полностью →';

    content.append(top, title, summary, more);
    card.appendChild(content);
    list.appendChild(card);
  });
}


