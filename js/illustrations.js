/**
 * 桌遊專屬 SVG 視覺圖卡插畫模組（零外部相依，高解析向量圖卡）
 * 為每個校務議題主題與大環境事件提供精緻的視覺圖卡橫幅
 */

const THEME_ART = {
  start: {
    bg: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 55%, #fde68a 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <circle cx="270" cy="28" r="22" fill="#fef08a" opacity="0.7"/>
        <rect x="0" y="84" width="320" height="26" fill="#92400e" opacity="0.22"/>
        <polygon points="160,18 92,50 228,50" fill="#fffbeb"/>
        <rect x="104" y="50" width="112" height="40" fill="#ffffff" rx="3"/>
        <rect x="116" y="56" width="12" height="34" fill="#fde68a"/>
        <rect x="142" y="56" width="12" height="34" fill="#fde68a"/>
        <rect x="168" y="56" width="12" height="34" fill="#fde68a"/>
        <rect x="194" y="56" width="12" height="34" fill="#fde68a"/>
        <rect x="150" y="66" width="20" height="24" fill="#b45309" rx="2"/>
        <circle cx="52" cy="70" r="14" fill="#10b981" opacity="0.85"/>
        <rect x="49" y="78" width="6" height="14" fill="#78350f"/>
        <circle cx="268" cy="72" r="12" fill="#059669" opacity="0.85"/>
        <rect x="265" y="79" width="6" height="13" fill="#78350f"/>
      </svg>`
  },
  enrollment: {
    bg: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 60%, #93c5fd 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <circle cx="70" cy="46" r="16" fill="#dbeafe"/>
        <path d="M44 92 C44 70, 96 70, 96 92" fill="#bfdbfe"/>
        <circle cx="160" cy="38" r="20" fill="#ffffff"/>
        <polygon points="160,12 132,24 160,34 188,24" fill="#1e3a8a"/>
        <path d="M128 96 C128 68, 192 68, 192 96" fill="#ffffff"/>
        <circle cx="250" cy="46" r="16" fill="#dbeafe"/>
        <path d="M224 92 C224 70, 276 70, 276 92" fill="#bfdbfe"/>
        <polyline points="20,86 80,68 140,74 215,44 295,24" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
        <circle cx="295" cy="24" r="6" fill="#fde047"/>
      </svg>`
  },
  retention: {
    bg: 'linear-gradient(135deg, #047857 0%, #10b981 60%, #6ee7b7 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <circle cx="160" cy="55" r="42" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.35"/>
        <circle cx="160" cy="55" r="28" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.55"/>
        <circle cx="160" cy="55" r="14" fill="#ffffff" opacity="0.9"/>
        <line x1="160" y1="55" x2="195" y2="26" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
        <circle cx="195" cy="26" r="6" fill="#fde047"/>
        <rect x="28" y="34" width="66" height="44" rx="8" fill="#ffffff" opacity="0.92"/>
        <rect x="38" y="46" width="46" height="6" rx="3" fill="#10b981"/>
        <rect x="38" y="58" width="32" height="6" rx="3" fill="#34d399"/>
        <rect x="226" y="34" width="66" height="44" rx="8" fill="#ffffff" opacity="0.92"/>
        <path d="M244 58 L255 68 L276 45" fill="none" stroke="#059669" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
  },
  teaching: {
    bg: 'linear-gradient(135deg, #5b21b6 0%, #7c3aed 55%, #c4b5fd 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <rect x="40" y="20" width="136" height="72" rx="8" fill="#1e1b4b" stroke="#ddd6fe" stroke-width="3"/>
        <rect x="54" y="34" width="54" height="8" rx="4" fill="#a78bfa"/>
        <rect x="54" y="49" width="84" height="6" rx="3" fill="#e9d5ff" opacity="0.8"/>
        <rect x="54" y="61" width="68" height="6" rx="3" fill="#e9d5ff" opacity="0.6"/>
        <circle cx="152" cy="70" r="11" fill="#facc15"/>
        <rect x="200" y="28" width="80" height="56" rx="10" fill="#ffffff" opacity="0.95"/>
        <path d="M216 68 L234 44 L250 58 L266 38" fill="none" stroke="#7c3aed" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
  },
  finance: {
    bg: 'linear-gradient(135deg, #b45309 0%, #d97706 55%, #fcd34d 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <rect x="44" y="62" width="26" height="32" rx="4" fill="#fef3c7"/>
        <rect x="82" y="46" width="26" height="48" rx="4" fill="#fde68a"/>
        <rect x="120" y="30" width="26" height="64" rx="4" fill="#ffffff"/>
        <circle cx="225" cy="54" r="30" fill="#fef3c7" stroke="#ffffff" stroke-width="4"/>
        <text x="225" y="64" text-anchor="middle" font-size="30" font-weight="900" fill="#b45309">$</text>
        <polyline points="42,52 94,34 134,18 176,26" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      </svg>`
  },
  ir: {
    bg: 'linear-gradient(135deg, #0e7490 0%, #06b6d4 60%, #67e8f9 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="78" cy="34" rx="32" ry="10" fill="#ffffff"/>
        <path d="M46 34 L46 76 C46 82, 110 82, 110 76 L110 34" fill="#cffafe" opacity="0.9"/>
        <ellipse cx="78" cy="55" rx="32" ry="9" fill="none" stroke="#0891b2" stroke-width="2.5"/>
        <rect x="142" y="22" width="136" height="68" rx="10" fill="#083344" stroke="#a5f3fc" stroke-width="2.5"/>
        <rect x="158" y="54" width="16" height="24" rx="3" fill="#22d3ee"/>
        <rect x="184" y="42" width="16" height="36" rx="3" fill="#38bdf8"/>
        <rect x="210" y="34" width="16" height="44" rx="3" fill="#fde047"/>
        <rect x="236" y="48" width="16" height="30" rx="3" fill="#34d399"/>
      </svg>`
  },
  review: {
    bg: 'linear-gradient(135deg, #be185d 0%, #ec4899 55%, #f9a8d4 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <rect x="52" y="18" width="90" height="74" rx="8" fill="#ffffff" opacity="0.95"/>
        <rect x="66" y="32" width="46" height="6" rx="3" fill="#ec4899"/>
        <rect x="66" y="46" width="62" height="6" rx="3" fill="#fbcfe8"/>
        <rect x="66" y="60" width="54" height="6" rx="3" fill="#fbcfe8"/>
        <circle cx="222" cy="48" r="24" fill="#fde047" stroke="#ffffff" stroke-width="4"/>
        <polygon points="210,70 202,96 222,86 242,96 234,70" fill="#fef08a"/>
        <path d="M212 48 L219 55 L234 40" fill="none" stroke="#be185d" stroke-width="4.5" stroke-linecap="round"/>
      </svg>`
  },
  governance: {
    bg: 'linear-gradient(135deg, #c2410c 0%, #f97316 55%, #fdba74 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <line x1="160" y1="22" x2="160" y2="86" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
        <rect x="128" y="84" width="64" height="9" rx="4" fill="#ffffff"/>
        <line x1="94" y1="36" x2="226" y2="36" stroke="#fef3c7" stroke-width="5" stroke-linecap="round"/>
        <path d="M74 62 Q94 80 114 62 Z" fill="#ffffff"/>
        <line x1="94" y1="36" x2="78" y2="62" stroke="#ffffff" stroke-width="2"/>
        <line x1="94" y1="36" x2="110" y2="62" stroke="#ffffff" stroke-width="2"/>
        <path d="M206 62 Q226 80 246 62 Z" fill="#ffffff"/>
        <line x1="226" y1="36" x2="210" y2="62" stroke="#ffffff" stroke-width="2"/>
        <line x1="226" y1="36" x2="242" y2="62" stroke="#ffffff" stroke-width="2"/>
      </svg>`
  },
  global: {
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 55%, #6366f1 100%)',
    svg: `
      <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
        <circle cx="160" cy="55" r="38" fill="#4f46e5" stroke="#a5b4fc" stroke-width="3"/>
        <ellipse cx="160" cy="55" rx="18" ry="38" fill="none" stroke="#c7d2fe" stroke-width="2"/>
        <line x1="122" y1="55" x2="198" y2="55" stroke="#c7d2fe" stroke-width="2"/>
        <line x1="128" y1="37" x2="192" y2="37" stroke="#c7d2fe" stroke-width="1.5"/>
        <line x1="128" y1="73" x2="192" y2="73" stroke="#c7d2fe" stroke-width="1.5"/>
        <circle cx="62" cy="34" r="7" fill="#fde047" opacity="0.85"/>
        <circle cx="262" cy="74" r="9" fill="#38bdf8" opacity="0.85"/>
        <circle cx="248" cy="28" r="5" fill="#f472b6" opacity="0.85"/>
      </svg>`
  }
};

export function renderCardBanner(theme, tagText, titleText) {
  const art = THEME_ART[theme] || THEME_ART.ir;
  return `
    <div class="visual-card-banner" style="background:${art.bg}">
      <div class="vcb-art">${art.svg}</div>
      <div class="vcb-overlay">
        <span class="vcb-tag">${tagText}</span>
        <div class="vcb-title">${titleText}</div>
      </div>
    </div>
  `;
}

export function getMiniSvg(theme) {
  return (THEME_ART[theme] || THEME_ART.ir).svg;
}
