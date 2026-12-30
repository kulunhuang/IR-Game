/**
 * 大學之道：核心競爭規則引擎
 * 流程：每輪全體隨機事件 -> 玩家輪流（1. 擲骰移動 -> 2. 該格利弊決策影響 % -> 檢視點評）-> 結算排名
 */
import { INITIAL_STATS, GOALS, AVATARS, GLOBAL_EVENTS, BOARD_TILES } from './data.js';

const LUCKY_SIX_BONUSES = [
  { key: 'finance',  pct: { finance: 3 },  text: '🎉 擲出 6 點好運！傑出校友驚喜小額捐款（財務 +3%）' },
  { key: 'students', pct: { students: 3 }, text: '🌟 擲出 6 點好運！高中校園參訪口碑爆棚（學生數 +3%）' },
  { key: 'ranking',  pct: { ranking: 3 },  text: '🏅 擲出 6 點好運！師生團隊榮獲國際競賽大獎（排名 +3%）' }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function applyPercentChanges(stats, pct = {}) {
  const deltas = {};
  const next = { ...stats };

  if (pct.students) {
    const d = Math.round(stats.students * (pct.students / 100));
    next.students = Math.max(500, stats.students + d);
    deltas.students = next.students - stats.students;
  } else {
    deltas.students = 0;
  }

  if (pct.finance) {
    const d = Math.round(stats.finance * (pct.finance / 100));
    next.finance = Math.max(500, stats.finance + d);
    deltas.finance = next.finance - stats.finance;
  } else {
    deltas.finance = 0;
  }

  if (pct.ranking) {
    const d = Math.round(stats.ranking * (pct.ranking / 100));
    next.ranking = Math.max(50, stats.ranking + d);
    deltas.ranking = next.ranking - stats.ranking;
  } else {
    deltas.ranking = 0;
  }

  return { next, deltas };
}

export function getOverallScore(stats) {
  const s = stats.students / INITIAL_STATS.students;
  const f = stats.finance / INITIAL_STATS.finance;
  const r = stats.ranking / INITIAL_STATS.ranking;
  return Math.round(((s + f + r) / 3) * 100);
}

export function getGoalScore(stats, goalId) {
  if (goalId === 'students') return stats.students;
  if (goalId === 'finance') return stats.finance;
  if (goalId === 'ranking') return stats.ranking;
  return getOverallScore(stats);
}

export function getRankedPlayers(state) {
  return [...state.players].sort((a, b) => {
    const diff = getGoalScore(b.stats, state.goalId) - getGoalScore(a.stats, state.goalId);
    if (diff !== 0) return diff;
    return getOverallScore(b.stats) - getOverallScore(a.stats);
  });
}

export function createInitialState(config) {
  // config: { players: [{ name, avatarId, isAI }], goalId, maxRounds }
  const players = config.players.map((p, idx) => {
    const av = AVATARS.find(a => a.id === p.avatarId) || AVATARS[idx % AVATARS.length];
    return {
      id: `p_${idx}`,
      code: `P${idx + 1}`,
      name: p.name || `大學 ${idx + 1}`,
      avatarId: av.id,
      icon: av.icon,
      color: av.color,
      bg: av.bg,
      isAI: Boolean(p.isAI),
      pos: 0,
      laps: 0,
      stats: { ...INITIAL_STATS },
      snapshots: [{ round: 0, ...INITIAL_STATS }],
      history: []
    };
  });

  const eventQueue = shuffle(GLOBAL_EVENTS.map(e => e.id));

  const state = {
    version: 2,
    goalId: config.goalId || 'overall',
    maxRounds: config.maxRounds || 8,
    round: 1,
    currentPlayerIndex: 0,
    phase: 'intro', // 'intro' | 'global_event' | 'roll' | 'semester' | 'decision' | 'result' | 'gameover'
    lastDice: null,
    lastLuckyBonus: null,
    activeGlobalEvent: null,
    lastInterestSummary: [], // [{ code, name, interest }]
    pendingSemesterSettlement: null,
    eventQueue,
    activeDecisionTileId: null,
    lastDecisionResult: null,
    latestInsight: '',
    logs: [
      { round: 1, text: '🏛️ 新學年度校務經營競賽正式揭幕！請先閱讀背景說明。', type: 'global' }
    ],
    players
  };

  return state;
}

export function acknowledgeIntro(state) {
  if (state.phase !== 'intro') return;
  state.phase = 'roll';
}

export function addLog(state, text, type = 'info') {
  state.logs.unshift({ round: state.round, text, type });
  if (state.logs.length > 40) state.logs.length = 40;
}

export function triggerRoundGlobalEvent(state) {
  if (state.eventQueue.length === 0) {
    state.eventQueue = shuffle(GLOBAL_EVENTS.map(e => e.id));
  }
  const evId = state.eventQueue.shift();
  const ev = GLOBAL_EVENTS.find(e => e.id === evId);
  state.activeGlobalEvent = ev;

  // 對所有玩家的大學產生相同的 % 影響
  state.players.forEach(p => {
    const { next } = applyPercentChanges(p.stats, ev.pct);
    p.stats = next;
  });

  state.phase = 'global_event';
  state.latestInsight = ev.irNote;
  addLog(state, `🌐 第 ${state.round} 輪全體事件：【${ev.title}】已套用至所有大學！`, 'global');
}

export function acknowledgeGlobalEvent(state) {
  if (state.phase !== 'global_event') return;
  state.phase = 'roll';
}

export function rollDice(state) {
  if (state.phase !== 'roll') return null;
  const roll = Math.floor(Math.random() * 6) + 1;
  state.lastDice = roll;
  return roll;
}

export function completeMoveToTile(state, roll) {
  const player = state.players[state.currentPlayerIndex];
  const oldPos = player.pos;
  const totalTiles = BOARD_TILES.length; // 16
  const newPos = (oldPos + roll) % totalTiles;

  // 擲出 6 點校園小確幸彩蛋
  state.lastLuckyBonus = null;
  if (roll === 6) {
    const lucky = LUCKY_SIX_BONUSES[Math.floor(Math.random() * LUCKY_SIX_BONUSES.length)];
    const { next } = applyPercentChanges(player.stats, lucky.pct);
    player.stats = next;
    state.lastLuckyBonus = { playerId: player.id, playerName: player.name, text: lucky.text };
    addLog(state, `${player.code} ${player.name} ${lucky.text}`, 'success');
  }

  // 檢查移動過程中是否「經過或抵達」9月(格0，上學期開學) 或 3月(格8，下學期開學)
  const semesterTriggers = [];
  for (let s = 1; s <= roll; s++) {
    const stepPos = (oldPos + s) % totalTiles;
    if (stepPos === 0) semesterTriggers.push({ label: '上學期開學（9月）', isAnnual: true });
    if (stepPos === 8) semesterTriggers.push({ label: '下學期開學（3月）', isAnnual: false });
  }

  player.pos = newPos;
  if (oldPos + roll >= totalTiles) {
    player.laps += 1;
  }

  const semesterItems = [];
  semesterTriggers.forEach(sem => {
    // 1. 9月/3月 學費收入：依學生數 財務 +N%（每 1,000 人 = +2%）
    const tuitionPct = Math.max(2, Math.round((player.stats.students / 1000) * 2));
    const tuitionGain = Math.round(player.stats.finance * (tuitionPct / 100));
    player.stats.finance += tuitionGain;

    let rankStudentPct = 0;
    let rankStudentGain = 0;
    let msg = `${sem.label}結算：依學生數收學費 財務 +${tuitionPct}% (+${tuitionGain.toLocaleString()} 萬)`;

    // 2. 每年（9月新學年）學校排名效應：依排名 學生數 +N%（每 100 分 = +1%）
    if (sem.isAnnual) {
      rankStudentPct = Math.max(1, Math.round(player.stats.ranking / 100));
      rankStudentGain = Math.round(player.stats.students * (rankStudentPct / 100));
      player.stats.students += rankStudentGain;
      msg += `；依學校排名吸引新生 學生數 +${rankStudentPct}% (+${rankStudentGain.toLocaleString()} 人)`;
    }

    msg += '！';
    semesterItems.push({
      label: sem.label,
      isAnnual: sem.isAnnual,
      tuitionPct,
      tuitionGain,
      rankStudentPct,
      rankStudentGain
    });
    addLog(state, `🎓 ${player.code} ${player.name} ${msg}`, 'success');
  });

  const tile = BOARD_TILES[newPos];
  state.activeDecisionTileId = tile.id;
  state.lastDecisionResult = null;
  addLog(state, `🎲 ${player.code} ${player.name} 擲出 ${roll} 點，抵達【${tile.month}｜${tile.name}】。`, 'info');

  if (semesterItems.length > 0) {
    state.pendingSemesterSettlement = {
      playerCode: player.code,
      playerName: player.name,
      playerIcon: player.icon,
      playerColor: player.color,
      playerBg: player.bg,
      tileTitle: `${tile.month}｜${tile.name}`,
      items: semesterItems
    };
    state.phase = 'semester';
  } else {
    state.pendingSemesterSettlement = null;
    state.phase = 'decision';
  }
  return { tile, semesterTriggers };
}

export function acknowledgeSemesterSettlement(state) {
  if (state.phase !== 'semester') return;
  state.pendingSemesterSettlement = null;
  state.phase = 'decision';
}

export function makeTileDecision(state, choiceIndex) {
  if (state.phase !== 'decision') return null;
  const player = state.players[state.currentPlayerIndex];
  const tile = BOARD_TILES.find(t => t.id === state.activeDecisionTileId);
  const choice = tile.choices[choiceIndex];
  if (!choice) return null;

  // 先找出目前暫居第 1 名的領頭羊（供追趕平衡機制使用）
  const currentLeader = state.players.length > 1 ? getRankedPlayers(state)[0] : null;

  const { next, deltas } = applyPercentChanges(player.stats, choice.pct);
  player.stats = next;

  // 若為攻擊對手或跨校合作選項，對所有其他參賽大學套用對應 %
  // 追趕機制：若發動 ⚔️ 競爭攻擊者不是第 1 名，對目前第 1 名領頭羊額外造成 -2% 牽制！
  const otherPct = choice.attackPct || choice.coopPct || null;
  const otherMode = choice.attackPct ? 'attack' : (choice.coopPct ? 'coop' : null);
  const otherSummary = [];
  if (otherPct && state.players.length > 1) {
    state.players.forEach(other => {
      if (other.id === player.id) return;
      const isLeaderExtra = (otherMode === 'attack' && currentLeader && other.id === currentLeader.id && player.id !== currentLeader.id);
      const effectivePct = { ...otherPct };
      if (isLeaderExtra) {
        for (const k of ['students', 'finance', 'ranking']) {
          if (effectivePct[k] && effectivePct[k] < 0) {
            effectivePct[k] -= 2;
          }
        }
      }
      const resOther = applyPercentChanges(other.stats, effectivePct);
      other.stats = resOther.next;
      otherSummary.push({
        id: other.id,
        code: other.code,
        name: other.name,
        icon: other.icon,
        isLeaderExtra,
        deltas: resOther.deltas
      });
    });
  }

  player.history.push({
    round: state.round,
    tile: `${tile.month} ${tile.name}`,
    choice: choice.label,
    pct: choice.pct
  });

  const semesterNote = state.lastDecisionResult?.semesterNote || '';
  state.lastDecisionResult = {
    playerCode: player.code,
    playerName: player.name,
    playerIcon: player.icon,
    tileTitle: `${tile.month}｜${tile.name}`,
    choiceLabel: choice.label,
    prosCons: choice.prosCons,
    pct: choice.pct,
    deltas,
    otherMode,
    otherPct,
    otherSummary,
    irNote: choice.irNote,
    semesterNote
  };

  state.latestInsight = `【IR／治理點評】${choice.irNote}`;
  const extraLog = otherPct && state.players.length > 1
    ? (otherMode === 'attack'
        ? ` ⚔️ 衝擊他校(${formatPctBrief(otherPct)})`
        : ` 🤝 跨校合作他校一同受惠(${formatPctBrief(otherPct)})`)
    : '';
  addLog(
    state,
    `⚖️ ${player.code} ${player.name} 選擇「${choice.label}」(${formatPctBrief(choice.pct)})${extraLog}`,
    otherMode === 'attack' ? 'global' : (otherMode === 'coop' ? 'success' : 'decision')
  );
  state.phase = 'result';
  return state.lastDecisionResult;
}

export function applyDecisionTimeout(state) {
  if (state.phase !== 'decision') return null;
  const player = state.players[state.currentPlayerIndex];
  const tile = BOARD_TILES.find(t => t.id === state.activeDecisionTileId);
  const penaltyPct = { students: -4, finance: -5, ranking: -4 };

  const { next, deltas } = applyPercentChanges(player.stats, penaltyPct);
  player.stats = next;
  player.history.push({
    round: state.round,
    tile: `${tile.month} ${tile.name}`,
    choice: '⏰ 決策超時（延宕惡化）',
    pct: penaltyPct
  });

  const semesterNote = state.lastDecisionResult?.semesterNote || '';
  state.lastDecisionResult = {
    playerCode: player.code,
    playerName: player.name,
    playerIcon: player.icon,
    tileTitle: `${tile.month}｜${tile.name}`,
    choiceLabel: '⏰ 決策超時未定，情勢惡化！',
    prosCons: '未能於時限內拍板定案，錯失黃金校務處理時機，各項指標全面下滑',
    pct: penaltyPct,
    deltas,
    irNote: '【治理警訊：決策延宕成本】大學校務有嚴格學期節奏（招生、預警、預算與評鑑皆有時效性），過度觀望反而會讓問題惡化！',
    semesterNote,
    isTimeout: true
  };

  state.latestInsight = state.lastDecisionResult.irNote;
  addLog(
    state,
    `⏰ ${player.code} ${player.name} 於【${tile.name}】決策超時，情勢惡化 (${formatPctBrief(penaltyPct)})！`,
    'global'
  );
  state.phase = 'result';
  return state.lastDecisionResult;
}

export function proceedNextTurn(state) {
  if (state.phase !== 'result') return;
  state.lastDecisionResult = null;
  state.activeDecisionTileId = null;
  state.lastDice = null;

  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;

  // 若回到第一位玩家，代表一整輪結束：先結算每回合財務利息 (+3%)
  if (state.currentPlayerIndex === 0) {
    const interestSummary = [];
    state.players.forEach(p => {
      const interest = Math.round(p.stats.finance * 0.03);
      p.stats.finance += interest;
      if (!Array.isArray(p.snapshots)) {
        p.snapshots = [{ round: 0, ...INITIAL_STATS }];
      }
      p.snapshots.push({ round: state.round, ...p.stats });
      interestSummary.push({ code: p.code, name: p.name, icon: p.icon, interest });
    });
    state.lastInterestSummary = interestSummary;
    addLog(
      state,
      `💹 第 ${state.round} 輪財務結算：各校保留資金皆獲得 +3% 校務基金利息！`,
      'success'
    );

    state.round += 1;
    if (state.round > state.maxRounds) {
      state.phase = 'gameover';
      const ranked = getRankedPlayers(state);
      const goal = GOALS.find(g => g.id === state.goalId);
      addLog(state, `🏆 比賽結束！由 ${ranked[0].icon} ${ranked[0].name} 奪得「${goal.name}」冠軍！`, 'success');
      return;
    }
    // 第 2 輪起每輪觸發全體大環境隨機事件
    triggerRoundGlobalEvent(state);
  } else {
    state.phase = 'roll';
  }
}

export function formatPctBrief(pct = {}) {
  const parts = [];
  if (pct.students) parts.push(`學生${pct.students > 0 ? '+' : ''}${pct.students}%`);
  if (pct.finance) parts.push(`財務${pct.finance > 0 ? '+' : ''}${pct.finance}%`);
  if (pct.ranking) parts.push(`排名${pct.ranking > 0 ? '+' : ''}${pct.ranking}%`);
  return parts.join('、') || '無變化';
}
