/**
 * 零音檔 Web Audio 合成音效 + 粉彩慶祝紙花 + 飄浮特效模組
 * 實踐 awesome-gamedev-agent-skills (game-feel & audio-design) 規範
 */

const MUTE_STORAGE_KEY = 'ir_uni_boardgame_muted_v1';

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {}
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {}
    if (!this.muted) this.playClick();
    return this.muted;
  }

  tone(freq, duration = 0.1, type = 'sine', vol = 0.12, delay = 0, endFreq = null) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.015);
  }

  playClick() {
    this.tone(520, 0.055, 'triangle', 0.09, 0, 660);
  }

  playDiceRoll() {
    // 清脆骰子滾動喀啦聲
    for (let i = 0; i < 6; i++) {
      this.tone(260 + (i * 55) + Math.random() * 60, 0.045, 'triangle', 0.09, i * 0.065);
    }
  }

  playHop(stepIndex = 0) {
    const base = 390 + Math.min(stepIndex, 6) * 32;
    this.tone(base, 0.075, 'sine', 0.11, 0, base * 1.25);
  }

  playLuckySix() {
    // 6 點好運清脆上揚鈴聲
    const notes = [587.33, 739.99, 880, 1174.66]; // D5 F#5 A5 D6
    notes.forEach((n, i) => this.tone(n, 0.14, 'triangle', 0.12, i * 0.065));
  }

  playChime() {
    // 開學結算 / 財務入帳叮噹和弦
    const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
    notes.forEach((n, i) => this.tone(n, 0.16, 'sine', 0.11, i * 0.07));
  }

  playAttack() {
    // 競爭攻擊低沉衝擊音
    this.tone(240, 0.18, 'sawtooth', 0.1, 0, 95);
    this.tone(180, 0.15, 'triangle', 0.11, 0.08, 80);
  }

  playCoop() {
    // 跨校合作溫暖雙音
    this.tone(440, 0.15, 'sine', 0.11, 0);
    this.tone(659.25, 0.2, 'triangle', 0.11, 0.09);
  }

  playFanfare() {
    // 奪冠勝利號角
    const melody = [
      { f: 523.25, d: 0.13, t: 0 },
      { f: 659.25, d: 0.13, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.34, t: 0.38 }
    ];
    melody.forEach(m => this.tone(m.f, m.d, 'triangle', 0.13, m.t));
  }
}

export const sfx = new SoundFX();

/**
 * 噴發粉彩慶祝紙花（零外部套件 DOM 微粒子）
 */
export function launchConfetti(count = 42) {
  const colors = ['#f472b6', '#fbbf24', '#34d399', '#60a5fa', '#a78bfa', '#fb7185'];
  const container = document.createElement('div');
  container.className = 'confetti-layer';
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    const left = 15 + Math.random() * 70;
    const tx = (Math.random() - 0.5) * 260;
    const rot = Math.random() * 720 - 360;
    const delay = Math.random() * 0.22;
    const dur = 1.1 + Math.random() * 0.8;
    piece.style.left = `${left}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--tx', `${tx}px`);
    piece.style.setProperty('--rot', `${rot}deg`);
    piece.style.animationDelay = `${delay}s`;
    piece.style.animationDuration = `${dur}s`;
    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 2300);
}

/**
 * 在指定元素或畫面中央飄出動態文字氣泡（Juice Floating Text）
 */
export function spawnFloatingToast(text, tone = 'pos', anchorEl = null) {
  const el = document.createElement('div');
  el.className = `floating-juice-toast toast-${tone}`;
  el.textContent = text;

  if (anchorEl) {
    const rect = anchorEl.getBoundingClientRect();
    el.style.left = `${rect.left + rect.width / 2}px`;
    el.style.top = `${Math.max(40, rect.top + 10)}px`;
  } else {
    el.style.left = '50%';
    el.style.top = '38%';
  }

  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1450);
}
