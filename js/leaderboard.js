/**
 * 全國高教辦學排行榜模組（今日 / 本週 / 本月 / 歷史總榜）
 * 支援 server.py (leaderboard.json) 跨裝置共用 + localStorage 離線雙重備援
 */
import { GOALS } from './data.js';
import { getGoalScore, getOverallScore } from './game.js';

const LB_STORAGE_KEY = 'ir_uni_boardgame_leaderboard_v1';
const DEVICE_ID_KEY = 'ir_uni_boardgame_device_id_v1';

export function getDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `dev_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'dev_local';
  }
}

function loadLocalEntries() {
  try {
    const raw = localStorage.getItem(LB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalEntries(entries) {
  try {
    const trimmed = [...entries]
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .slice(0, 300);
    localStorage.setItem(LB_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {}
}

/**
 * 預設高教標竿示範大學（避免空榜冷場，分數設在玩家努力一局即可超越的合理區間）
 */
function getBenchmarkSeeds(nowMs) {
  const todayStart = new Date(nowMs);
  todayStart.setHours(8, 30, 0, 0);
  const tsToday = Math.min(nowMs - 1800 * 1000, todayStart.getTime());
  const tsWeek = nowMs - 2 * 86400 * 1000;
  const tsMonth = nowMs - 9 * 86400 * 1000;

  return [
    {
      id: 'seed_1',
      isSeed: true,
      name: '松林標竿大學',
      icon: '🦉',
      color: '#2e6f5e',
      goalId: 'overall',
      rounds: 8,
      won: true,
      stats: { students: 5950, finance: 13600, ranking: 615 },
      overall: 126,
      timestamp: tsToday
    },
    {
      id: 'seed_2',
      isSeed: true,
      name: '晨曦實務科大',
      icon: '🦊',
      color: '#d97706',
      goalId: 'finance',
      rounds: 8,
      won: true,
      stats: { students: 5450, finance: 14800, ranking: 540 },
      overall: 122,
      timestamp: tsToday - 1800 * 1000
    },
    {
      id: 'seed_3',
      isSeed: true,
      name: '博雅人文學院',
      icon: '🎓',
      color: '#2563eb',
      goalId: 'ranking',
      rounds: 8,
      won: false,
      stats: { students: 5150, finance: 11800, ranking: 645 },
      overall: 117,
      timestamp: tsToday - 3600 * 1000
    },
    {
      id: 'seed_4',
      isSeed: true,
      name: '澄海創新大學',
      icon: '🐬',
      color: '#0891b2',
      goalId: 'overall',
      rounds: 8,
      won: false,
      stats: { students: 5350, finance: 11400, ranking: 555 },
      overall: 111,
      timestamp: tsToday - 5400 * 1000
    },
    {
      id: 'seed_5',
      isSeed: true,
      name: '青嵐科技大學',
      icon: '🧭',
      color: '#7c3aed',
      goalId: 'overall',
      rounds: 6,
      won: false,
      stats: { students: 5050, finance: 11100, ranking: 525 },
      overall: 106,
      timestamp: tsToday - 7200 * 1000
    },
    {
      id: 'seed_6',
      isSeed: true,
      name: '群星大學',
      icon: '🧭',
      color: '#7c3aed',
      goalId: 'students',
      rounds: 10,
      won: true,
      stats: { students: 6650, finance: 13900, ranking: 620 },
      overall: 132,
      timestamp: tsWeek
    },
    {
      id: 'seed_7',
      isSeed: true,
      name: '百年典範大學',
      icon: '🦁',
      color: '#b45309',
      goalId: 'overall',
      rounds: 10,
      won: true,
      stats: { students: 6850, finance: 15600, ranking: 690 },
      overall: 144,
      timestamp: tsMonth
    }
  ];
}

let cachedEntries = null;

export async function fetchAllLeaderboardEntries() {
  const local = loadLocalEntries();
  let remote = [];
  try {
    const res = await fetch('/api/leaderboard');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.entries)) remote = data.entries;
    }
  } catch {
    // 單機離線模式自動退回 localStorage
  }

  const map = new Map();
  [...getBenchmarkSeeds(Date.now()), ...local, ...remote].forEach(e => {
    if (e && e.id) map.set(e.id, e);
  });

  cachedEntries = Array.from(map.values());
  // 同步遠端紀錄回本機快取（排除 seed）
  saveLocalEntries(cachedEntries.filter(e => !e.isSeed));
  return cachedEntries;
}

export async function submitGameScores(gameState, rankedPlayers) {
  const now = Date.now();
  const deviceId = getDeviceId();
  const winnerId = rankedPlayers[0]?.id;

  const humanEntries = rankedPlayers
    .filter(p => !p.isAI)
    .map((p, idx) => ({
      id: `rec_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      deviceId,
      name: p.name,
      icon: p.icon,
      color: p.color,
      goalId: gameState.goalId,
      rounds: gameState.maxRounds,
      won: p.id === winnerId,
      stats: { ...p.stats },
      overall: getOverallScore(p.stats),
      timestamp: now
    }));

  if (humanEntries.length === 0) return [];

  const local = loadLocalEntries();
  saveLocalEntries([...humanEntries, ...local]);

  try {
    await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries: humanEntries })
    });
  } catch {
    // 離線狀態已存於 localStorage
  }

  await fetchAllLeaderboardEntries();
  return humanEntries;
}

function isInPeriod(timestamp, period, nowMs) {
  if (!timestamp) return false;
  if (period === 'all') return true;

  const d = new Date(timestamp);
  const now = new Date(nowMs);

  if (period === 'today') {
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }

  if (period === 'week') {
    // 本週一 00:00 起算
    const dayOfWeek = (now.getDay() + 6) % 7; // 週一=0 .. 週日=6
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek, 0, 0, 0, 0);
    return timestamp >= weekStart.getTime();
  }

  if (period === 'month') {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }

  return true;
}

/**
 * 篩選並排序排行榜
 * period: 'today' | 'week' | 'month' | 'all'
 * goalId: 'overall' | 'students' | 'finance' | 'ranking'
 */
export function queryLeaderboard(entries, { period = 'today', goalId = 'overall' } = {}) {
  const nowMs = Date.now();
  const deviceId = getDeviceId();
  const goal = GOALS.find(g => g.id === goalId) || GOALS[3];

  const filtered = (entries || [])
    .filter(e => isInPeriod(e.timestamp, period, nowMs))
    .map(e => ({
      ...e,
      metricScore: getGoalScore(e.stats || { students: 5000, finance: 10000, ranking: 500 }, goalId),
      isMine: !e.isSeed && e.deviceId === deviceId
    }))
    .sort((a, b) => {
      if (b.metricScore !== a.metricScore) return b.metricScore - a.metricScore;
      return (b.timestamp || 0) - (a.timestamp || 0);
    });

  // 同名大學同裝置在同一榜單只取最高分那筆，避免洗榜
  const deduped = [];
  const seenKey = new Set();
  for (const item of filtered) {
    const key = item.isSeed ? item.id : `${item.deviceId || ''}_${item.name}`;
    if (seenKey.has(key)) continue;
    seenKey.add(key);
    deduped.push(item);
  }

  const myRankIndex = deduped.findIndex(e => e.isMine);
  const myBest = myRankIndex >= 0 ? { rank: myRankIndex + 1, entry: deduped[myRankIndex] } : null;
  const aboveEntry = myRankIndex > 0 ? deduped[myRankIndex - 1] : null;
  const gapToNext = (myBest && aboveEntry)
    ? Math.max(1, aboveEntry.metricScore - myBest.entry.metricScore)
    : 0;

  return {
    goal,
    list: deduped.slice(0, 10),
    totalQualified: deduped.length,
    myBest,
    aboveEntry,
    gapToNext
  };
}

export function formatRelativeTime(timestamp) {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return '剛剛';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分鐘前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小時前`;
  const d = new Date(timestamp);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
