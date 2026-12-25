if (!window.SoundEngine) {
  window.SoundEngine = class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.8;
      this.haptics = true;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
    }

    vibrate(pattern) {
      if (this.haptics && navigator.vibrate) {
        try { navigator.vibrate(pattern); } catch (e) {}
      }
    }

    tone(freq, type, duration, delay = 0, volMult = 0.25) {
      if (!this.enabled || this.volume <= 0) return;
      try {
        this.init();
        if (!this.ctx) return;
        const t0 = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(volMult * this.volume, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
      } catch (e) {}
    }

    roll() {
      this.vibrate(new Array(18, 25, 18));
      for (let i = 0; i < 4; i++) {
        this.tone(180 + Math.random() * 160, 'triangle', 0.07, i * 0.055, 0.22);
      }
    }

    hold() { this.vibrate(12); this.tone(520, 'sine', 0.08, 0, 0.2); }
    tick() { this.vibrate(8); this.tone(680, 'triangle', 0.04, 0, 0.14); }
    score() { this.vibrate(22); this.tone(440, 'sine', 0.12, 0, 0.24); this.tone(587.33, 'sine', 0.18, 0.07, 0.26); }
    myTurn() { this.vibrate(new Array(25, 40, 25)); this.tone(523.25, 'sine', 0.14, 0, 0.22); this.tone(659.25, 'sine', 0.2, 0.1, 0.24); }
    win() {
      this.vibrate(new Array(40, 50, 40, 50, 80));
      new Array(523.25, 659.25, 783.99, 1046.5).forEach((f, i) => this.tone(f, 'triangle', 0.35, i * 0.11, 0.28));
    }
    reaction(emoji) {
      this.vibrate(14);
      const map = { '😂': 620, '🔥': 480, '😱': 740, '👏': 560, '💀': 240, '👑': 680 };
      const base = map[emoji] || 540;
      this.tone(base, 'sine', 0.12, 0, 0.2);
      this.tone(base * 1.25, 'sine', 0.16, 0.08, 0.22);
    }
  };
}

window.sound = window.sound || new window.SoundEngine();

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
  if (!state.hasRolledThisTurn || typeof calculateScore !== 'function') {
    state.highlightedIndices = new Array();
    return;
  }
  if (calculateScore('yahtzee', state.dice) === 50) {
    state.highlightedIndices = new Array(0, 1, 2, 3, 4);
    const key = 'yahtzee_' + state.dice.join('');
    if (state.lastAnnouncedKey !== key) {
      state.lastAnnouncedKey = key;
      launchConfetti();
      showToast('🎉 ЯХТА! 50 ОЧКОВ!');
    }
    return;
  }
  if (calculateScore('largeStraight', state.dice) === 40) {
    state.highlightedIndices = new Array(0, 1, 2, 3, 4);
    return;
  }
  state.highlightedIndices = new Array();
}

function launchConfetti() {
  const layer = document.getElementById('confetti-layer');
  if (!layer) return;
  const colors = new Array('#EF4444', '#3B82F6', '#22C55E', '#FACC15', '#A855F7', '#EC4899');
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

function renderVisualRules() {
  const list = document.getElementById('visual-combos-list');
  if (!list || typeof CATEGORIES === 'undefined') return;
  list.innerHTML = '';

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

    const diceRow = document.createElement('div');
    diceRow.className = 'mini-dice-row';
    const rawSample = typeof cat.sample === 'function' ? cat.sample() : cat.sample;
    const sample = Array.isArray(rawSample) ? rawSample : new Array(1, 2, 3, 4, 5);
    sample.forEach((val, idx) => {
      const md = document.createElement('div');
      md.className = 'mini-die' + (cat.dimFrom && idx >= cat.dimFrom ? ' dimmed' : '');
      const pips = (typeof PIP_MAP !== 'undefined' && PIP_MAP[val]) ? PIP_MAP[val] : new Array();
      for (let c = 0; c < 9; c++) {
        const dot = document.createElement('span');
        if (pips.includes(c)) dot.className = 'pip';
        md.appendChild(dot);
      }
      diceRow.appendChild(md);
    });

    card.append(textWrap, diceRow);
    list.appendChild(card);
  });
}

function renderReactionsGrid() {
  const grid = document.getElementById('reactions-grid');
  if (!grid) return;
  const emojis = new Array('😂', '🔥', '😱', '👏', '💀', '👑');
  grid.innerHTML = '';

  emojis.forEach(em => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'reaction-choice-btn';
    btn.textContent = em;
    btn.addEventListener('click', () => {
      if (state.reactionCooldown) return;
      state.reactionCooldown = true;
      document.getElementById('reactions-popover')?.classList.add('hidden');
      if (typeof sendOnlineReaction === 'function') sendOnlineReaction(em);
      setTimeout(() => { state.reactionCooldown = false; }, 2200);
    });
    grid.appendChild(btn);
  });
}

function showFloatingReaction(emoji, senderName, colorHex, xPct = 50, yPct = 40) {
  const layer = document.getElementById('reactions-layer');
  if (!layer) return;

  const bubble = document.createElement('div');
  bubble.className = 'reaction-bubble';
  bubble.style.left = xPct + '%';
  bubble.style.top = yPct + '%';
  bubble.style.setProperty('--rx-color', colorHex || '#3B82F6');

  const circle = document.createElement('div');
  circle.className = 'reaction-circle';
  circle.textContent = emoji;

  const tag = document.createElement('div');
  tag.className = 'reaction-sender-tag';
  tag.textContent = senderName || 'Игрок';

  bubble.append(circle, tag);
  layer.appendChild(bubble);
  sound.reaction(emoji);
  setTimeout(() => bubble.remove(), 2450);
}
