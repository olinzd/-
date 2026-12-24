(function loadExternalAssets() {
  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  const gHost = ['fonts', 'googleapis', 'com'].join('.');
  fontLink.href = 'https://' + gHost + '/css2?family=Days+One&family=Fira+Sans+Condensed:wght@400;700;800&display=swap';
  document.head.appendChild(fontLink);
})();

const THEMES = ['dark', 'light'];

const PLAYER_COLORS = [
  { hex: '#10B981', bg: 'rgba(16, 185, 129, 0.25)' },
  { hex: '#F43F5E', bg: 'rgba(244, 63, 94, 0.25)' },
  { hex: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.25)' },
  { hex: '#F59E0B', bg: 'rgba(245, 158, 11, 0.25)' },
  { hex: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.25)' },
  { hex: '#EC4899', bg: 'rgba(236, 72, 153, 0.25)' },
  { hex: '#84CC16', bg: 'rgba(132, 204, 22, 0.25)' },
  { hex: '#6366F1', bg: 'rgba(99, 102, 241, 0.25)' }
];

const REACTIONS = [
  { id: 'laugh', emoji: '😂', file: 'sounds/laugh.mp3' },
  { id: 'angry', emoji: '😡', file: 'sounds/angry.mp3' },
  { id: 'bruh', emoji: '😑', file: 'sounds/bruh.mp3' },
  { id: 'mindblown', emoji: '🤯', file: 'sounds/mindblown.mp3' },
  { id: 'cry', emoji: '😭', file: 'sounds/cry.mp3' },
  { id: 'clown', emoji: '🤡', file: 'sounds/clown.mp3' },
  { id: 'cool', emoji: '😎', file: 'sounds/cool.mp3' },
  { id: 'pray', emoji: '🙏', file: 'sounds/pray.mp3' },
  { id: 'wave', emoji: '👋', file: 'sounds/wave.mp3' },
  { id: 'fire', emoji: '🔥', file: 'sounds/fire.mp3' }
];

const GAME_SOUND_FILES = {
  roll: 'sounds/roll.mp3',
  tick: 'sounds/tick.mp3',
  hold: 'sounds/hold.mp3',
  score: 'sounds/score.mp3',
  combo: 'sounds/combo.mp3',
  yahtzee: 'sounds/yahtzee.mp3',
  win: 'sounds/win.mp3',
  myturn: 'sounds/myturn.mp3'
};

const CATEGORIES = [
  { id: 'ones', name: 'Единицы (1)', section: 'upper', desc: 'Сумма всех единиц', sample: '1,1,1,4,5', active: '0,1,2' },
  { id: 'twos', name: 'Двойки (2)', section: 'upper', desc: 'Сумма всех двоек', sample: '2,2,2,3,6', active: '0,1,2' },
  { id: 'threes', name: 'Тройки (3)', section: 'upper', desc: 'Сумма всех троек', sample: '3,3,3,3,1', active: '0,1,2,3' },
  { id: 'fours', name: 'Четвёрки (4)', section: 'upper', desc: 'Сумма всех четвёрок', sample: '4,4,4,2,5', active: '0,1,2' },
  { id: 'fives', name: 'Пятёрки (5)', section: 'upper', desc: 'Сумма всех пятёрок', sample: '5,5,5,1,6', active: '0,1,2' },
  { id: 'sixes', name: 'Шестёрки (6)', section: 'upper', desc: 'Сумма всех шестёрок', sample: '6,6,6,6,2', active: '0,1,2,3' },
  { id: 'threeKind', name: 'Тройка', section: 'lower', desc: 'От 3 одинаковых (сумма всех 5 костей)', sample: '4,4,4,2,5', active: '0,1,2' },
  { id: 'fourKind', name: 'Каре', section: 'lower', desc: 'От 4 одинаковых (сумма всех 5 костей)', sample: '3,3,3,3,6', active: '0,1,2,3' },
  { id: 'fullHouse', name: 'Фулл-хаус', section: 'lower', desc: '3 одинаковых + 2 одинаковых (25 очк.)', sample: '5,5,5,2,2', active: '0,1,2,3,4' },
  { id: 'smallStraight', name: 'Малый стрит', section: 'lower', desc: '4 числа подряд (30 очк.)', sample: '1,2,3,4,6', active: '0,1,2,3' },
  { id: 'largeStraight', name: 'Большой стрит', section: 'lower', desc: '5 чисел подряд (40 очк.)', sample: '2,3,4,5,6', active: '0,1,2,3,4' },
  { id: 'yahtzee', name: 'ЯХТА (5 одинаковых)', section: 'lower', desc: 'Все 5 кубиков одинаковые (50 очк.)', sample: '6,6,6,6,6', active: '0,1,2,3,4' },
  { id: 'chance', name: 'Шанс', section: 'lower', desc: 'Любые кости (сумма всех 5 костей)', sample: '6,5,4,4,2', active: '0,1,2,3,4' }
];

const PIP_MAP = {
  1: '4'.split(',').map(Number),
  2: '2,6'.split(',').map(Number),
  3: '2,4,6'.split(',').map(Number),
  4: '0,2,6,8'.split(',').map(Number),
  5: '0,2,4,6,8'.split(',').map(Number),
  6: '0,2,3,5,6,8'.split(',').map(Number)
};
class SoundEngine {
  constructor() {
    this.enabled = true;
    this.volume = 0.85;
    this.haptics = true;
    this.ctx = null;
    this.masterGain = null;
    this.missingFiles = new Set();
    this.audioBuffers = new Map();
    this.iosLabel = null;
  }
  initIosHaptic() {
    if (this.iosLabel || !document.body) return;
    const label = document.createElement('label');
    label.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0.01;overflow:hidden;z-index:-1;';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    label.appendChild(input);
    document.body.appendChild(label);
    this.iosLabel = label;
  }
  unlock() {
    this.initIosHaptic();
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? this.volume : 0;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.masterGain) {
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
    }
  }
  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain) {
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
    }
  }
  vibrate(pattern) {
    if (!this.haptics) return;
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); return; } catch (e) {}
    }
    this.initIosHaptic();
    if (this.iosLabel) {
      try { this.iosLabel.click(); } catch (e) {}
    }
  }
  playTone(freq, type, duration, baseVol = 0.16) {
    if (!this.enabled || this.volume <= 0) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(baseVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }
  async playCue(key, filePath, fallbackFn) {
    if (!this.enabled || this.volume <= 0) return;
    this.unlock();
    if (!filePath || this.missingFiles.has(filePath) || !this.ctx || !this.masterGain) {
      fallbackFn();
      return;
    }
    try {
      let buffer = this.audioBuffers.get(filePath);
      if (!buffer) {
        const res = await fetch(filePath);
        if (!res.ok) throw new Error('404');
        const arr = await res.arrayBuffer();
        buffer = await this.ctx.decodeAudioData(arr);
        this.audioBuffers.set(filePath, buffer);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.masterGain);
      src.start(0);
    } catch (e) {
      this.missingFiles.add(filePath);
      fallbackFn();
    }
  }
  roll() { this.vibrate([20, 30, 20]); this.playCue('roll', GAME_SOUND_FILES.roll, () => { for (let i = 0; i < 4; i++) setTimeout(() => this.playTone(180 + Math.random() * 140, 'triangle', 0.06, 0.14), i * 55); }); }
  tick() { this.vibrate(10); this.playCue('tick', GAME_SOUND_FILES.tick, () => this.playTone(360, 'sine', 0.04, 0.1)); }
  hold() { this.vibrate(15); this.playCue('hold', GAME_SOUND_FILES.hold, () => this.playTone(520, 'sine', 0.08, 0.12)); }
  score() { this.vibrate(25); this.playCue('score', GAME_SOUND_FILES.score, () => { this.playTone(440, 'sine', 0.1, 0.14); setTimeout(() => this.playTone(660, 'sine', 0.16, 0.14), 80); }); }
  combo() { this.vibrate([30, 40, 30]); this.playCue('combo', GAME_SOUND_FILES.combo, () => '523,659,784'.split(',').map(Number).forEach((f, idx) => setTimeout(() => this.playTone(f, 'sine', 0.18, 0.15), idx * 70))); }
  yahtzee() { this.vibrate([50, 40, 50, 40, 80]); this.playCue('yahtzee', GAME_SOUND_FILES.yahtzee, () => '523,659,784,1046,1318'.split(',').map(Number).forEach((f, idx) => setTimeout(() => this.playTone(f, 'triangle', 0.3, 0.18), idx * 95))); }
  win() { this.vibrate([40, 50, 90]); this.playCue('win', GAME_SOUND_FILES.win, () => '523,659,784,1046'.split(',').map(Number).forEach((f, idx) => setTimeout(() => this.playTone(f, 'triangle', 0.25, 0.16), idx * 120))); }
  myTurn() { this.vibrate([35, 50, 35]); this.playCue('myturn', GAME_SOUND_FILES.myturn, () => { this.playTone(587, 'sine', 0.12, 0.16); setTimeout(() => this.playTone(880, 'sine', 0.22, 0.16), 100); }); }
}

SoundEngine.prototype.reaction = function(id) {
  const item = REACTIONS.find(r => r.id === id);
  if (!item) return;
  this.playCue('react_' + id, item.file, () => {
    switch (id) {
      case 'laugh': '520,460,410,350'.split(',').map(Number).forEach((f, i) => setTimeout(() => this.playTone(f, 'sine', 0.09, 0.14), i * 85)); break;
      case 'angry': this.playTone(150, 'sawtooth', 0.22, 0.14); setTimeout(() => this.playTone(95, 'sawtooth', 0.28, 0.14), 140); break;
      case 'bruh': this.playTone(220, 'triangle', 0.16, 0.15); setTimeout(() => this.playTone(185, 'triangle', 0.32, 0.15), 170); break;
      case 'mindblown': this.playTone(320, 'sine', 0.12, 0.13); setTimeout(() => this.playTone(880, 'sine', 0.14, 0.14), 90); setTimeout(() => this.playTone(75, 'sawtooth', 0.35, 0.18), 210); break;
      case 'cry': '392,370,349,311'.split(',').map(Number).forEach((f, i) => setTimeout(() => this.playTone(f, 'sawtooth', i === 3 ? 0.42 : 0.16, 0.11), i * 180)); break;
      case 'clown': this.playTone(680, 'square', 0.11, 0.1); setTimeout(() => this.playTone(860, 'square', 0.16, 0.1), 140); break;
      case 'cool': '440,554,659,880'.split(',').map(Number).forEach((f, i) => setTimeout(() => this.playTone(f, 'triangle', 0.16, 0.13), i * 65)); break;
      case 'pray': '784,988,1175'.split(',').map(Number).forEach((f, i) => setTimeout(() => this.playTone(f, 'sine', 0.35, 0.12), i * 110)); break;
      case 'wave': this.playTone(440, 'sine', 0.11, 0.13); setTimeout(() => this.playTone(587, 'sine', 0.18, 0.13), 110); break;
      case 'fire': '330,494,659,988'.split(',').map(Number).forEach((f, i) => setTimeout(() => this.playTone(f, 'sawtooth', 0.15, 0.11), i * 60)); break;
    }
  });
};

const sound = new SoundEngine();
['pointerdown', 'touchstart', 'keydown'].forEach(evt => {
  window.addEventListener(evt, () => sound.unlock(), { once: true, passive: true });
});
