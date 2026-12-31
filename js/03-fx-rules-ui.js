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
  state.previewIndices = Array.of();
  if (!state.hasRolledThisTurn || typeof calculateScore !== 'function') {
    state.highlightedIndices = Array.of();
    return;
  }

  const activePlayer = state.players.at(state.currentPlayerIndex);
  const scores = (activePlayer && activePlayer.scores) ? activePlayer.scores : {};
  const burned = (activePlayer && Array.isArray(activePlayer.burnedCats)) ? activePlayer.burnedCats : Array.of();
  const isAvailable = (catId) => typeof scores[catId] !== 'number' && !burned.includes(catId);

  const priority = Array.of(
    'yahtzee', 'largeStraight', 'smallStraight', 'fullHouse', 'fourKind', 'threeKind',
    'sixes', 'fives', 'fours', 'threes', 'twos', 'ones', 'chance'
  );

  if (calculateScore('yahtzee', state.dice) === 50 && (isAvailable('yahtzee') || (scores.yahtzee === 50 && state.jokerRule))) {
    state.highlightedIndices = Array.from({ length: state.dice.length }, (_, i) => i);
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
    const catId = priority.at(i);
    if (!isAvailable(catId)) continue;
    const pts = calculateScore(catId, state.dice);
    if (pts > 0) {
      state.highlightedIndices = typeof getComboIndices === 'function' ? getComboIndices(catId, state.dice) : Array.of();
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
  state.highlightedIndices = Array.of();
}

function launchConfetti() {
  const layer = document.getElementById('confetti-layer');
  if (!layer) return;
  const colors = Array.of('#EF4444', '#3B82F6', '#22C55E', '#FACC15', '#A855F7', '#EC4899');
  for (let i = 0; i < 48; i++) {
    const piece = document.createElement('div');
    piece.style.position = 'absolute';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.top = '-14px';
    piece.style.width = (7 + Math.random() * 6) + 'px';
    piece.style.height = (7 + Math.random() * 6) + 'px';
    piece.style.backgroundColor = colors.at(i % colors.length);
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

const HOW_TO_PLAY_STEPS = Array.of(
  {
    title: '1. Цель партии — 13 раундов',
    desc: 'В классической партии ровно 13 раундов. За каждый ход вы обязаны записать результат в одну из свободных строк таблицы. Если ни одна комбинация не подошла — придётся записать 0 в любую свободную ячейку.',
    sample: Array.of(2, 4, 5, 5, 6),
    active: Array.of(0, 1, 2, 3, 4)
  },
  {
    title: '2. До 3 бросков и «ХОЛД» костей',
    desc: 'В свой ход у вас есть 3 броска. После первого или второго броска нажмите на нужные кубики (подсветятся «ХОЛД»), чтобы зафиксировать их, а остальные перебросить.',
    sample: Array.of(5, 5, 2, 1, 5),
    held: Array.of(0, 1, 4)
  },
  {
    title: '3. Бонус верхней секции (+35 очков)',
    desc: 'В верхних 6 строках («Единицы» — «Шестёрки») суммируются только кости нужного номинала. Если их общая сумма достигнет 63 или больше, вы получите бонус +35 очков.',
    sample: Array.of(6, 6, 6, 2, 3),
    active: Array.of(0, 1, 2)
  },
  {
    title: '4. Правило Джокера (+100 очков)',
    desc: 'Если правило Джокера включено (по умолчанию вкл.) и вы выбросили повторную Яхту после закрытой на 50 очков, вы получаете +100 бонусных очков. Сначала нужно закрыть соответствующую верхнюю ячейку; если она занята — можно закрыть любую свободную строку нижней секции (включая Фулл-хаус и Стриты) по полным очкам.',
    sample: Array.of(4, 4, 4, 4, 4),
    active: Array.of(0, 1, 2, 3, 4)
  },
  {
    title: '5. Таймер хода в Классике (30с / 60с / Выкл)',
    desc: 'В настройках онлайн-комнаты хост может задать лимит времени на ход (по умолчанию 60 сек). Если время истекает: при сделанном броске автоматически записывается лучший возможный результат, а если броска не было — кубики бросаются 1 раз и записывается лучший результат.'
  },
  {
    title: '6. Режим «Хаос» (Мультиплеер)',
    desc: 'Экстремальный онлайн-режим на 7 раундов с таймером 10 сек на ход (при истечении времени ставится строгий 0 в случайную пустую ячейку). Со 2-го раунда после каждого хода у всех игроков сгорает 1 случайная ячейка (вплоть до 7 оставшихся) с вычетом её очков, а каждый ход действует случайный модификатор (на 7-м раунде — до 3 ивентов сразу!).'
  }
);

function buildSampleDiceRow(sampleArr, activeArr = Array.of(), heldArr = Array.of()) {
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

    const pips = (typeof PIP_MAP !== 'undefined' && PIP_MAP[val]) ? PIP_MAP[val] : Array.of();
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
        card.appendChild(buildSampleDiceRow(step.sample, step.active || Array.of(), step.held || Array.of()));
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

