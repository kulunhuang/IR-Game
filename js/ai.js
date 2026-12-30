/**
 * 目標導向 AI 對手決策邏輯
 * AI 會根據本局獲勝目標權衡各選項的 % 利弊，讓 1 人單機遊玩也充滿競爭張力
 */
import { BOARD_TILES } from './data.js';

export function chooseAIOptionIndex(state) {
  const tile = BOARD_TILES.find(t => t.id === state.activeDecisionTileId);
  if (!tile) return 0;

  const weights = {
    students: state.goalId === 'students' ? 3.0 : (state.goalId === 'overall' ? 1.2 : 0.6),
    finance:  state.goalId === 'finance'  ? 3.0 : (state.goalId === 'overall' ? 1.2 : 0.6),
    ranking:  state.goalId === 'ranking'  ? 3.0 : (state.goalId === 'overall' ? 1.2 : 0.6)
  };

  let bestIdx = 0;
  let bestScore = -Infinity;

  tile.choices.forEach((ch, idx) => {
    let score =
      (ch.pct.students || 0) * weights.students +
      (ch.pct.finance || 0) * weights.finance +
      (ch.pct.ranking || 0) * weights.ranking;

    // 若有攻擊對手或跨校合作影響，以相對差距評估競爭價值
    const otherPct = ch.attackPct || ch.coopPct;
    if (otherPct && state.players.length > 1) {
      score +=
        -(otherPct.students || 0) * weights.students * 0.65 +
        -(otherPct.finance || 0) * weights.finance * 0.65 +
        -(otherPct.ranking || 0) * weights.ranking * 0.65;
    }

    score += (Math.random() * 6 - 3);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return bestIdx;
}
