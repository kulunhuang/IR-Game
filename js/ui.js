/**
 * 大學之道：前端互動與 5x5 環狀圖板渲染控制器
 */
import { GOALS, AVATARS, BOARD_TILES, CODEX, GLOBAL_EVENTS } from './data.js';
import { renderCardBanner } from './illustrations.js';
import {
  createInitialState,
  getGoalScore,
  getOverallScore,
  getRankedPlayers,
  acknowledgeIntro,
  acknowledgeGlobalEvent,
  acknowledgeSemesterSettlement,
  rollDice,
  completeMoveToTile,
  makeTileDecision,
  proceedNextTurn
} from './game.js';
import { chooseAIOptionIndex } from './ai.js';
import { RoomClient } from './multiplayer.js';
import { sfx, launchConfetti, spawnFloatingToast } from './sfx.js';
import {
  fetchAllLeaderboardEntries,
  submitGameScores,
  queryLeaderboard,
  formatRelativeTime
} from './leaderboard.js';

// 16 格在 5x5 CSS Grid 上的順時針位置 [col, row] (1-indexed)
const TILE_GRID_POS = [
  [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], // 0..4 上排
  [5, 2], [5, 3], [5, 4],                 // 5..7 右排
  [5, 5], [4, 5], [3, 5], [2, 5], [1, 5], // 8..12 下排
  [1, 4], [1, 3], [1, 2]                  // 13..15 左排
];

const DICE_FACE_ANGLES = {
  1: [0, 0],
  2: [-90, 0],
  3: [0, -90],
  4: [0, 90],
  5: [90, 0],
  6: [0, -180]
};
let diceSpinCount = 0;
let gameOverHandledId = null;

const DECISION_SECONDS = 25;
const STORAGE_KEY = 'ir_uni_boardgame_save_v2';

let lbAllEntries = [];
let lbPeriod = 'today'; // 'today' | 'week' | 'month' | 'all'

function saveGameToStorage(inGame = true) {
  if (!gameState) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      gameState,
      inGame,
      roomCode: roomClient.roomCode || null,
      isHost: roomClient.isHost || false,
      savedAt: Date.now()
    }));
  } catch (e) {
    console.warn('儲存遊戲進度失敗:', e);
  }
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !data.gameState || !Array.isArray(data.gameState.players)) return null;
    return data;
  } catch {
    return null;
  }
}

function clearSavedGame() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

let gameState = null;
let aiTimer = null;
let decisionTimer = null;
let isAnimatingMove = false;

let lobbyGoalId = 'overall';
let lobbyRounds = 8;
let lobbyMode = 'local';
let lobbyPlayerCount = 2;
let lobbyPlayers = [
  { name: '國立領航大學', avatarId: 'av1', isAI: false },
  { name: '智慧創新大學', avatarId: 'av2', isAI: true },
  { name: '宏圖科技大學', avatarId: 'av3', isAI: true },
  { name: '博雅永續大學', avatarId: 'av4', isAI: true }
];

const roomClient = new RoomClient();

const lobbyScreen = document.getElementById('lobby-screen');
const gameScreen = document.getElementById('game-screen');
const modalOverlay = document.getElementById('modal-overlay');
const modalContent = document.getElementById('modal-content');

// ===== Lobby Init =====
function initLobby() {
  document.documentElement.setAttribute('data-theme', 'wood');

  // 排行榜時間維度切換
  document.querySelectorAll('.lb-period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.playClick();
      document.querySelectorAll('.lb-period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lbPeriod = btn.dataset.period;
      renderLobbyLeaderboard();
    });
  });

  renderLobbyPlayers();
  refreshLobbyLeaderboard();

  document.querySelectorAll('.round-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.round-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lobbyRounds = Number(btn.dataset.rounds);
    });
  });

  document.querySelectorAll('.mode-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lobbyMode = btn.dataset.mode;
      document.getElementById('online-panel').classList.toggle('hidden', lobbyMode !== 'online');
    });
  });

  document.querySelectorAll('.count-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.count-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lobbyPlayerCount = Number(btn.dataset.count);
      renderLobbyPlayers();
    });
  });

  // 線上房間
  document.getElementById('btn-create-room').addEventListener('click', async () => {
    const nick = document.getElementById('online-nickname').value.trim() || lobbyPlayers[0].name;
    try {
      const data = await roomClient.createRoom(nick);
      showOnlineRoomInfo(data);
    } catch (e) {
      alert(e.message);
    }
  });

  document.getElementById('btn-join-room').addEventListener('click', async () => {
    const nick = document.getElementById('online-nickname').value.trim() || '參賽大學';
    const code = document.getElementById('room-code-input').value.trim();
    if (!code) return alert('請輸入房間代碼！');
    try {
      const data = await roomClient.joinRoom(code, nick);
      showOnlineRoomInfo(data);
      if (data.state) {
        gameState = data.state;
        enterGameScreen();
      }
    } catch (e) {
      alert(e.message);
    }
  });

  roomClient.onRoomUpdate = (data) => {
    showOnlineRoomInfo(data);
    if (data.state) {
      gameState = data.state;
      if (!gameScreen.classList.contains('active')) {
        enterGameScreen();
      } else {
        renderAll();
      }
    }
  };

  // 開始新遊戲（統一以「綜合治理總分」為獲勝目標）
  document.getElementById('btn-start-game').addEventListener('click', () => {
    const activePlayers = lobbyPlayers.slice(0, lobbyPlayerCount).map(p => ({ ...p }));
    gameState = createInitialState({
      players: activePlayers,
      goalId: 'overall',
      maxRounds: lobbyRounds
    });
    saveGameToStorage(true);
    if (roomClient.roomCode) {
      roomClient.pushState(gameState);
    }
    enterGameScreen();
  });

  // 繼續上次進度 / 清除存檔
  document.getElementById('btn-resume-game').addEventListener('click', () => {
    const saved = loadSavedGame();
    if (!saved) return;
    gameState = saved.gameState;
    saveGameToStorage(true);
    enterGameScreen();
  });

  document.getElementById('btn-clear-save').addEventListener('click', () => {
    clearSavedGame();
    updateResumeBanner();
  });

  // 規則 / 圖鑑 / 音效 / 大廳
  document.getElementById('btn-lobby-rules').addEventListener('click', () => { sfx.playClick(); openRulesModal(); });
  document.getElementById('btn-lobby-codex').addEventListener('click', () => { sfx.playClick(); openCodexModal('codex'); });
  document.getElementById('btn-open-rules').addEventListener('click', () => { sfx.playClick(); openRulesModal(); });
  document.getElementById('btn-open-codex').addEventListener('click', () => { sfx.playClick(); openCodexModal('codex'); });

  const syncMuteButtons = () => {
    const icon = sfx.muted ? '🔇' : '🔊';
    const b1 = document.getElementById('btn-toggle-mute');
    const b2 = document.getElementById('btn-lobby-mute');
    if (b1) b1.textContent = icon;
    if (b2) b2.textContent = `${icon} 音效`;
  };
  syncMuteButtons();
  document.getElementById('btn-toggle-mute')?.addEventListener('click', () => {
    sfx.toggleMute();
    syncMuteButtons();
  });
  document.getElementById('btn-lobby-mute')?.addEventListener('click', () => {
    sfx.toggleMute();
    syncMuteButtons();
  });

  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    sfx.playClick();
    clearTimeout(aiTimer);
    stopDecisionTimer();
    isAnimatingMove = false;
    // 返回大廳時保留存檔，方便隨時點「繼續上次進度」
    if (gameState && gameState.phase !== 'gameover') {
      saveGameToStorage(false);
    }
    roomClient.leave();
    gameScreen.classList.remove('active');
    lobbyScreen.classList.add('active');
    hideModal();
    renderLobbyPlayers();
    updateResumeBanner();
    refreshLobbyLeaderboard();
  });

  document.getElementById('btn-roll').addEventListener('click', handleRollClick);

  // 右側頁籤切換（參賽大學 / 遊戲紀錄）
  const stabPlayers = document.getElementById('stab-players');
  const stabLog = document.getElementById('stab-log');
  if (stabPlayers && stabLog) {
    stabPlayers.addEventListener('click', () => {
      stabPlayers.classList.add('active');
      stabLog.classList.remove('active');
      document.getElementById('panel-players').classList.remove('hidden');
      document.getElementById('panel-log').classList.add('hidden');
    });
    stabLog.addEventListener('click', () => {
      stabLog.classList.add('active');
      stabPlayers.classList.remove('active');
      document.getElementById('panel-log').classList.remove('hidden');
      document.getElementById('panel-players').classList.add('hidden');
    });
  }

  // 重新整理時自動還原進行中的遊戲進度！
  const saved = loadSavedGame();
  if (saved && saved.inGame && saved.gameState.phase !== 'gameover') {
    gameState = saved.gameState;
    if (saved.roomCode) {
      roomClient.roomCode = saved.roomCode;
      roomClient.isHost = Boolean(saved.isHost);
      roomClient.startPolling();
    }
    enterGameScreen();
  } else {
    updateResumeBanner();
  }
}

function updateResumeBanner() {
  const box = document.getElementById('resume-box');
  const btn = document.getElementById('btn-resume-game');
  const saved = loadSavedGame();
  if (saved && saved.gameState && saved.gameState.phase !== 'gameover') {
    const s = saved.gameState;
    btn.textContent = `▶️ 繼續上次進度（第 ${s.round}/${s.maxRounds} 輪 · ${s.players.length} 人）`;
    box.classList.remove('hidden');
  } else {
    box.classList.add('hidden');
  }
}

function renderGoalOptions() {
  const container = document.getElementById('goal-options');
  if (!container) return;
  container.innerHTML = '';
}

function renderLobbyPlayers() {
  const container = document.getElementById('player-setup-list');
  container.innerHTML = '';

  for (let i = 0; i < lobbyPlayerCount; i++) {
    const p = lobbyPlayers[i];
    const foundAv = AVATARS.find(a => a.id === p.avatarId) || AVATARS[i % AVATARS.length];
    p.avatarId = foundAv.id;
    const row = document.createElement('div');
    row.className = 'player-setup-row';

    const codeBadge = document.createElement('span');
    codeBadge.className = 'p-code-badge';
    codeBadge.style.background = foundAv.color;
    codeBadge.textContent = `P${i + 1}`;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = p.name;
    nameInput.maxLength = 12;
    nameInput.placeholder = `大學 ${i + 1} 名稱`;
    nameInput.addEventListener('input', e => { p.name = e.target.value; });

    const avSelect = document.createElement('select');
    AVATARS.forEach(a => {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = `${a.icon} ${a.label}`;
      if (a.id === p.avatarId) opt.selected = true;
      avSelect.appendChild(opt);
    });
    avSelect.addEventListener('change', e => {
      p.avatarId = e.target.value;
      sfx.playClick();
      renderLobbyPlayers();
    });

    const aiLabel = document.createElement('label');
    aiLabel.className = 'ai-toggle';
    const aiCheck = document.createElement('input');
    aiCheck.type = 'checkbox';
    aiCheck.checked = p.isAI;
    if (i === 0) aiCheck.disabled = true;
    aiCheck.addEventListener('change', e => { p.isAI = e.target.checked; });
    aiLabel.appendChild(aiCheck);
    aiLabel.appendChild(document.createTextNode(i === 0 ? '👤 真人' : '🤖 AI'));

    row.appendChild(codeBadge);
    row.appendChild(nameInput);
    row.appendChild(avSelect);
    row.appendChild(aiLabel);
    container.appendChild(row);
  }
}

function showOnlineRoomInfo(data) {
  document.getElementById('online-room-status').classList.remove('hidden');
  document.getElementById('display-room-code').textContent = data.roomCode;
  document.getElementById('online-member-list').innerHTML = (data.members || [])
    .map((m, i) => `<span class="member-chip">👤 ${escapeHtml(m.nickname)}${i === 0 ? ' (房主)' : ''}</span>`)
    .join('');

  if (roomClient.isHost && data.members && data.members.length > 0) {
    lobbyPlayerCount = Math.max(lobbyPlayerCount, Math.min(4, data.members.length));
    data.members.forEach((m, idx) => {
      if (idx < 4) {
        lobbyPlayers[idx].name = m.nickname;
        lobbyPlayers[idx].isAI = false;
      }
    });
    document.querySelectorAll('.count-btn').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.count) === lobbyPlayerCount);
    });
    renderLobbyPlayers();
  }
}

// ===== Game Screen =====
function enterGameScreen() {
  lobbyScreen.classList.remove('active');
  gameScreen.classList.add('active');

  const badgeRoom = document.getElementById('badge-room');
  if (roomClient.roomCode) {
    badgeRoom.textContent = `房號：${roomClient.roomCode}`;
    badgeRoom.classList.remove('hidden');
  } else {
    badgeRoom.classList.add('hidden');
  }

  buildBoardTilesOnce();
  renderAll();
  scheduleAIIfNeeded();
}

function buildBoardTilesOnce() {
  const boardGrid = document.getElementById('board-grid');
  boardGrid.querySelectorAll('.board-tile').forEach(el => el.remove());

  BOARD_TILES.forEach((tile, idx) => {
    const [col, row] = TILE_GRID_POS[idx];
    const isCorner = (idx === 0 || idx === 4 || idx === 8 || idx === 12);
    const el = document.createElement('div');
    el.className = `board-tile theme-${tile.theme} ${isCorner ? 'corner-tile' : ''}`;
    el.dataset.tileId = tile.id;
    el.style.gridColumn = col;
    el.style.gridRow = row;
    el.title = `${tile.month}｜${tile.name}：${tile.issueDesc}`;
    const semBadge = tile.id === 0
      ? `<span class="sem-badge" title="經過或抵達 9 月：學費 財務+N% ＋ 排名 學生數+N%">💰學費/招生</span>`
      : (tile.id === 8
          ? `<span class="sem-badge" title="經過或抵達 3 月：學費 財務+N%">💰學費</span>`
          : '');
    el.innerHTML = `
      <div class="tile-color-bar"></div>
      <div class="tile-inner">
        <div class="tile-top">
          <span class="tile-month">${tile.month}</span>
          ${semBadge}
          <span class="tile-icon">${tile.icon}</span>
        </div>
        <div class="tile-name">${tile.name}</div>
        <div class="tile-pawns" id="tile-pawns-${tile.id}"></div>
      </div>
    `;
    el.addEventListener('click', () => {
      const box = document.getElementById('insight-box');
      if (box) box.classList.remove('hidden');
      document.getElementById('latest-insight-text').textContent = `【${tile.month}｜${tile.name}】${tile.issueDesc}`;
    });
    boardGrid.appendChild(el);
  });
}

function syncAndRender() {
  saveGameToStorage(gameState?.phase !== 'gameover');
  if (roomClient.roomCode) {
    roomClient.pushState(gameState);
  }
  renderAll();
  scheduleAIIfNeeded();
}

function renderAll() {
  if (!gameState) return;
  const goal = GOALS.find(g => g.id === gameState.goalId);
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];

  // Topbar / Sidebar header（最後一輪顯示決戰輪高亮）
  document.getElementById('badge-goal').textContent = `目標：${goal.icon} ${goal.name}`;
  const roundEl = document.getElementById('badge-round');
  const displayRound = Math.min(gameState.round, gameState.maxRounds);
  const isFinalRound = displayRound === gameState.maxRounds && gameState.phase !== 'gameover';
  roundEl.textContent = isFinalRound
    ? `🔥 決戰第 ${displayRound} / ${gameState.maxRounds} 輪`
    : `第 ${displayRound} / ${gameState.maxRounds} 輪`;
  roundEl.classList.toggle('climax-round', isFinalRound);

  // Board Pawns (大圖示 + 專屬顏色 + P1~P4 編號)
  renderPawnsOnBoard();

  // Global Event Banner
  const inlineBanner = document.getElementById('ge-inline-banner');
  if (gameState.activeGlobalEvent) {
    const ev = gameState.activeGlobalEvent;
    if (inlineBanner) inlineBanner.textContent = ev.title;
    document.getElementById('ge-title').textContent = ev.title;
    document.getElementById('ge-pcts').innerHTML = renderPctChips(ev.pct);
  } else {
    if (inlineBanner) inlineBanner.textContent = '🌱 第 1 輪：新學年開局';
    document.getElementById('ge-title').textContent = '🌱 第 1 輪：新學年開局';
    document.getElementById('ge-pcts').innerHTML = '';
  }

  // Turn & 3D Dice
  const turnInd = document.getElementById('turn-indicator');
  turnInd.innerHTML = `<span style="color:${currentPlayer.color}">${currentPlayer.icon} ${currentPlayer.code} ${escapeHtml(currentPlayer.name)}</span>${currentPlayer.isAI ? ' <span class="uni-rank-badge">電腦</span>' : ' <span class="uni-rank-badge">真人</span>'}`;
  if (!isAnimatingMove && gameState.lastDice) {
    setDiceCubeFace(gameState.lastDice, false);
  }

  const btnRoll = document.getElementById('btn-roll');
  const canHumanRoll = !currentPlayer.isAI && gameState.phase === 'roll' && !isAnimatingMove;
  btnRoll.disabled = !canHumanRoll;
  btnRoll.textContent = currentPlayer.isAI ? `${currentPlayer.name} 思考中...` : `${currentPlayer.name}，擲骰子`;

  // Latest Insight (有內容才顯示，不顯示多餘開局歡迎註解)
  const insightBox = document.getElementById('insight-box');
  if (gameState.latestInsight) {
    insightBox.classList.remove('hidden');
    document.getElementById('latest-insight-text').textContent = gameState.latestInsight;
  } else {
    insightBox.classList.add('hidden');
  }

  // Competitive Leaderboard
  const ranked = getRankedPlayers(gameState);
  const lbEl = document.getElementById('leaderboard-list');
  lbEl.innerHTML = ranked.map((p, rankIdx) => {
    const isCur = p.id === currentPlayer.id;
    const tile = BOARD_TILES[p.pos];
    const overall = getOverallScore(p.stats);
    return `
      <div class="uni-card ${isCur ? 'is-current' : ''}" data-player-card="${p.id}">
        <div class="uni-head">
          <div class="uni-name-wrap">
            <span class="uni-avatar-dot" style="background:${p.color};">${p.icon}</span>
            <span>${escapeHtml(p.name)}</span>
            <span class="uni-rank-badge">#${rankIdx + 1}</span>
          </div>
          <span class="uni-pos-tag" title="目前位置：${tile.month}｜${tile.name}">📍 ${tile.month}</span>
        </div>
        <div class="uni-stats-grid">
          <div class="uni-stat ${gameState.goalId === 'students' ? 'goal-focus' : ''}">
            <div class="uni-stat-label">👨‍🎓 學生數</div>
            <div class="uni-stat-val">${p.stats.students.toLocaleString()} 人</div>
          </div>
          <div class="uni-stat ${gameState.goalId === 'finance' ? 'goal-focus' : ''}">
            <div class="uni-stat-label">💰 財務盈餘</div>
            <div class="uni-stat-val">${p.stats.finance.toLocaleString()} 萬</div>
          </div>
          <div class="uni-stat ${gameState.goalId === 'ranking' ? 'goal-focus' : ''}">
            <div class="uni-stat-label">🏆 學校排名</div>
            <div class="uni-stat-val">${p.stats.ranking} 分</div>
          </div>
        </div>
        ${gameState.goalId === 'overall' ? `<div style="text-align:right; font-size:11.5px; font-weight:800; color:#b45309; margin-top:5px;">⚖️ 綜合治理指數：${overall} 分</div>` : ''}
      </div>
    `;
  }).join('');

  // Logs
  document.getElementById('game-log').innerHTML = gameState.logs
    .map(l => `<div class="log-entry ${l.type}"><strong>[第${l.round}輪]</strong> ${escapeHtml(l.text)}</div>`)
    .join('');

  // Phase Modals
  if (isAnimatingMove) return;
  if (gameState.phase === 'intro') {
    renderIntroModal();
  } else if (gameState.phase === 'global_event') {
    renderGlobalEventModal();
  } else if (gameState.phase === 'semester') {
    renderSemesterModal();
  } else if (gameState.phase === 'decision') {
    renderDecisionModal();
  } else if (gameState.phase === 'result') {
    renderResultModal();
  } else if (gameState.phase === 'gameover') {
    renderGameOverModal();
  }
}

function renderPawnsOnBoard(overridePlayerId = null, overridePos = null, hoppingPlayerId = null) {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  BOARD_TILES.forEach(t => {
    const c = document.getElementById(`tile-pawns-${t.id}`);
    if (c) c.innerHTML = '';
    const tileEl = document.querySelector(`.board-tile[data-tile-id="${t.id}"]`);
    const curPos = (overridePlayerId === currentPlayer.id && overridePos !== null) ? overridePos : currentPlayer.pos;
    if (tileEl) tileEl.classList.toggle('tile-active', curPos === t.id);
  });

  gameState.players.forEach(p => {
    const pos = (p.id === overridePlayerId && overridePos !== null) ? overridePos : p.pos;
    const c = document.getElementById(`tile-pawns-${pos}`);
    if (c) {
      const token = document.createElement('span');
      const isHop = hoppingPlayerId === p.id;
      token.className = `pawn-token ${p.id === currentPlayer.id ? 'current-pawn' : ''} ${isHop ? 'pawn-hopping' : ''}`;
      token.style.background = p.color;
      token.title = `${p.code} ${p.name}`;
      token.textContent = `${p.icon} ${p.code}`;
      c.appendChild(token);
    }
  });
}

// ===== 3D Animated Dice & Step-by-step Parabolic Movement =====
function setDiceCubeFace(faceValue, spin = true) {
  const cube = document.getElementById('dice-cube-3d');
  if (!cube) return;
  const [baseX, baseY] = DICE_FACE_ANGLES[faceValue] || [0, 0];
  if (spin) diceSpinCount += 2;
  const rx = baseX - 10 + diceSpinCount * 360;
  const ry = baseY + 12 + diceSpinCount * 360;
  cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
}

function handleRollClick() {
  if (!gameState || gameState.phase !== 'roll' || isAnimatingMove) return;
  performRollAndAnimate();
}

function performRollAndAnimate() {
  isAnimatingMove = true;
  document.getElementById('btn-roll').disabled = true;

  const roll = rollDice(gameState);
  sfx.playDiceRoll();
  setDiceCubeFace(roll, true);

  const player = gameState.players[gameState.currentPlayerIndex];
  const startPos = player.pos;

  setTimeout(() => {
    let step = 0;
    const hopInterval = setInterval(() => {
      step += 1;
      const tempPos = (startPos + step) % BOARD_TILES.length;
      sfx.playHop(step);
      renderPawnsOnBoard(player.id, tempPos, player.id);

      if (step >= roll) {
        clearInterval(hopInterval);
        isAnimatingMove = false;
        const moveRes = completeMoveToTile(gameState, roll);
        if (gameState.lastLuckyBonus) {
          sfx.playLuckySix();
          spawnFloatingToast(gameState.lastLuckyBonus.text, 'lucky', document.getElementById('dice-scene'));
          launchConfetti(22);
        } else if (moveRes.semesterTriggers && moveRes.semesterTriggers.length > 0) {
          sfx.playChime();
        }
        syncAndRender();
      }
    }, 185);
  }, 660);
}

function doesResultAffectHuman(res) {
  if (!res || !Array.isArray(res.otherSummary) || res.otherSummary.length === 0) return false;
  return res.otherSummary.some(t => {
    const target = gameState.players.find(p => p.id === t.id);
    return target && !target.isAI;
  });
}

// ===== AI Loop =====
function scheduleAIIfNeeded() {
  clearTimeout(aiTimer);
  if (!gameState || isAnimatingMove || gameState.phase === 'gameover') return;
  if (roomClient.roomCode && !roomClient.isHost) return;

  const current = gameState.players[gameState.currentPlayerIndex];

  // 開局背景說明與全體隨機事件由玩家點擊確認閱讀
  if (gameState.phase === 'intro' || gameState.phase === 'global_event') return;

  if (!current || !current.isAI) return;

  if (gameState.phase === 'roll') {
    aiTimer = setTimeout(() => performRollAndAnimate(), 950);
  } else if (gameState.phase === 'semester') {
    aiTimer = setTimeout(() => {
      acknowledgeSemesterSettlement(gameState);
      syncAndRender();
    }, 2400);
  } else if (gameState.phase === 'decision') {
    aiTimer = setTimeout(() => {
      const idx = chooseAIOptionIndex(gameState);
      const res = makeTileDecision(gameState, idx);
      if (res?.otherMode === 'attack') sfx.playAttack();
      else if (res?.otherMode === 'coop') sfx.playCoop();
      syncAndRender();
      triggerDecisionJuice(res);
    }, 2200);
  } else if (gameState.phase === 'result') {
    // 若 AI 的決策波及真人玩家（攻擊或共同分攤合作），暫停等待真人手動確認！
    if (doesResultAffectHuman(gameState.lastDecisionResult)) return;
    aiTimer = setTimeout(() => {
      proceedNextTurn(gameState);
      hideModal();
      syncAndRender();
    }, 3200);
  }
}

// ===== Modals =====
function showModal(html) {
  modalContent.innerHTML = html;
  modalOverlay.classList.remove('hidden');
}

function stopDecisionTimer() {
  if (decisionTimer) {
    clearInterval(decisionTimer);
    decisionTimer = null;
  }
}

function hideModal() {
  stopDecisionTimer();
  modalOverlay.classList.add('hidden');
}

function renderIntroModal() {
  const goal = GOALS.find(g => g.id === gameState.goalId);
  showModal(`
    ${renderCardBanner('start', `獲勝目標：${goal.icon} ${goal.name} · 共 ${gameState.maxRounds} 輪`, '🏛️ 校務經營背景說明')}
    <p class="modal-body-text">
      面對少子化與高教競爭，你們各自受董事會與教育部委託，正式接任一所大學的校長！<br/>
      各校起始條件：<strong>👨‍🎓 學生 5,000 人</strong>、<strong>💰 財務 10,000 萬元</strong>、<strong>🏆 排名積分 500 分</strong>。
    </p>
    <div class="result-box" style="margin-bottom:14px;">
      <div style="font-weight:800; margin-bottom:8px;">📌 營運核心機制</div>
      <ul style="padding-left:18px; font-size:13.5px; color:#334155; line-height:1.85;">
        <li><strong>💹 利息收入</strong>：每輪依財務自動計算利息。</li>
        <li><strong>💰 學費收入</strong>：9 月／3 月，依學生數增加財務。</li>
        <li><strong>🏆 學校排名</strong>：每年 9 月，依排名增加學生數。</li>
        <li><strong>⚖️ 校務決策</strong>：各選項皆有利弊。</li>
        <li><strong>🌐 環境事件</strong>：每輪發生全體隨機事件。</li>
      </ul>
    </div>
    <div style="text-align:right;">
      <button id="btn-start-round1" class="btn btn-primary">了解背景，開始第 1 輪 →</button>
    </div>
  `);
  document.getElementById('btn-start-round1').addEventListener('click', () => {
    acknowledgeIntro(gameState);
    hideModal();
    syncAndRender();
  });
}

function renderGlobalEventModal() {
  const ev = gameState.activeGlobalEvent;
  const interestHtml = (gameState.lastInterestSummary && gameState.lastInterestSummary.length > 0)
    ? `
      <div class="result-box" style="background:#fef2f2; border-color:#fca5a5; margin-bottom:14px;">
        <div style="font-weight:800; color:#991b1b; font-size:13px; margin-bottom:6px;">💹 上輪財務利息結算（保留資金 +3% 利息）：</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; font-size:12.5px;">
          ${gameState.lastInterestSummary.map(it =>
            `<span class="pct-chip pct-pos">${it.icon} ${it.code} ${escapeHtml(it.name)} +${it.interest.toLocaleString()} 萬</span>`
          ).join('')}
        </div>
      </div>
    ` : '';

  showModal(`
    ${renderCardBanner('global', `🌐 第 ${gameState.round} 輪`, ev.title)}
    <p class="modal-body-text">${ev.desc}</p>
    <div style="margin-bottom:14px; display:flex; gap:8px; flex-wrap:wrap;">
      ${renderPctChips(ev.pct)}
    </div>
    <div class="ir-takeaway">${ev.irNote}</div>
    ${interestHtml}
    <div style="text-align:right;">
      <button id="btn-ack-global" class="btn btn-primary">了解，開始第 ${gameState.round} 輪 →</button>
    </div>
  `);
  document.getElementById('btn-ack-global').addEventListener('click', () => {
    acknowledgeGlobalEvent(gameState);
    hideModal();
    syncAndRender();
  });
}

function renderSemesterModal() {
  const s = gameState.pendingSemesterSettlement;
  if (!s) return;
  const player = gameState.players[gameState.currentPlayerIndex];

  showModal(`
    ${renderCardBanner('start', '🎓 通過開學結算點', s.items.map(it => it.label).join(' ＋ '))}
    <span class="modal-sub-badge" style="background:${s.playerBg}; color:${s.playerColor};">
      ${s.playerIcon} ${s.playerCode} ${escapeHtml(s.playerName)}
    </span>
    ${s.items.map(it => `
      <div class="result-box" style="margin-bottom:12px;">
        <div style="font-weight:800; font-size:15px; margin-bottom:8px;">📅 ${it.label}結算入帳</div>
        <div class="result-delta-grid" style="grid-template-columns: repeat(${it.isAnnual ? 2 : 1}, 1fr);">
          <div class="result-delta-card">
            <span>💰 學費收入（財務）</span>
            <strong class="delta-pos">+${it.tuitionPct}%</strong>
            <span class="delta-pos" style="font-weight:700;">(+${it.tuitionGain.toLocaleString()} 萬)</span>
          </div>
          ${it.isAnnual ? `
            <div class="result-delta-card">
              <span>🏆 學校排名招生（學生數）</span>
              <strong class="delta-pos">+${it.rankStudentPct}%</strong>
              <span class="delta-pos" style="font-weight:700;">(+${it.rankStudentGain.toLocaleString()} 人)</span>
            </div>
          ` : ''}
        </div>
      </div>
    `).join('')}
    <div style="text-align:right;">
      <button id="btn-ack-semester" class="btn btn-primary">${player.isAI ? 'AI 即將進入決策...' : `確認結算，進入【${s.tileTitle}】決策 →`}</button>
    </div>
  `);

  const btn = document.getElementById('btn-ack-semester');
  if (player.isAI) {
    btn.disabled = true;
  } else {
    btn.addEventListener('click', () => {
      acknowledgeSemesterSettlement(gameState);
      syncAndRender();
    });
  }
}

function renderDecisionModal() {
  stopDecisionTimer();
  const tile = BOARD_TILES.find(t => t.id === gameState.activeDecisionTileId);
  const player = gameState.players[gameState.currentPlayerIndex];
  const isHuman = !player.isAI;

  showModal(`
    ${renderCardBanner(tile.theme, `${tile.quadrant} · ${tile.month} 重大校務議題`, `${tile.icon} ${tile.name}`)}
    <div class="decision-meta-row">
      <span class="modal-sub-badge" style="background:${player.bg}; color:${player.color}; margin-bottom:0;">
        決策者：${player.icon} ${player.code} ${escapeHtml(player.name)}${player.isAI ? '（AI 決策中...）' : ''}
      </span>
      ${isHuman ? `
        <div id="decision-timer-box" class="decision-timer-box">
          <span id="decision-timer-label">⏱️ 建議決策時間：<strong id="decision-sec">${DECISION_SECONDS}</strong> 秒</span>
          <div class="timer-track"><div id="timer-fill" class="timer-fill" style="width:100%"></div></div>
        </div>
      ` : ''}
    </div>
    <p class="modal-body-text">${tile.issueDesc}</p>
    <div class="choice-list" id="decision-choices"></div>
  `);

  const list = document.getElementById('decision-choices');
  tile.choices.forEach((ch, idx) => {
    const btn = document.createElement('button');
    const isAttack = Boolean(ch.attackPct);
    const isCoop = Boolean(ch.coopPct);
    btn.className = `decision-option ${isAttack ? 'attack-option' : ''} ${isCoop ? 'coop-option' : ''}`;
    btn.disabled = !isHuman;
    btn.innerHTML = `
      <div class="opt-title">${ch.label}</div>
      <div class="opt-proscons">${ch.prosCons}</div>
      <div class="opt-pcts">
        ${renderPctChips(ch.pct)}
        ${isAttack ? renderOtherChips(ch.attackPct, 'attack') : ''}
        ${isAttack && gameState.players.length > 1 ? '<span class="pct-chip pct-attack">🎯 第1名額外 -2%</span>' : ''}
        ${isCoop ? renderOtherChips(ch.coopPct, 'coop') : ''}
      </div>
    `;
    btn.addEventListener('click', () => {
      stopDecisionTimer();
      if (isAttack) sfx.playAttack();
      else if (isCoop) sfx.playCoop();
      else sfx.playClick();

      const res = makeTileDecision(gameState, idx);
      syncAndRender();
      triggerDecisionJuice(res);
    });
    list.appendChild(btn);
  });

  if (isHuman) {
    let remaining = DECISION_SECONDS;
    decisionTimer = setInterval(() => {
      remaining -= 1;
      const secEl = document.getElementById('decision-sec');
      const fillEl = document.getElementById('timer-fill');
      const boxEl = document.getElementById('decision-timer-box');
      if (!secEl || !fillEl || !boxEl) {
        stopDecisionTimer();
        return;
      }
      secEl.textContent = Math.max(0, remaining);
      fillEl.style.width = `${Math.max(0, (remaining / DECISION_SECONDS) * 100)}%`;
      if (remaining <= 8) {
        boxEl.classList.add('urgent');
      }
      if (remaining <= 0) {
        stopDecisionTimer();
        const labelEl = document.getElementById('decision-timer-label');
        if (labelEl) labelEl.innerHTML = '⏱️ 建議時間已到（仍可從容選擇）';
        boxEl.classList.remove('urgent');
      }
    }, 1000);
  }
}

function renderResultModal() {
  const res = gameState.lastDecisionResult;
  if (!res) return;
  const player = gameState.players[gameState.currentPlayerIndex];
  const affectsHuman = player.isAI && doesResultAffectHuman(res);

  const humanAffectedRows = (res.otherSummary || [])
    .filter(t => {
      const p = gameState.players.find(pl => pl.id === t.id);
      return p && !p.isAI;
    })
    .map(t => {
      const parts = [];
      if (t.deltas?.students) parts.push(`學生數 ${t.deltas.students > 0 ? '+' : ''}${t.deltas.students.toLocaleString()} 人`);
      if (t.deltas?.finance) parts.push(`財務 ${t.deltas.finance > 0 ? '+' : ''}${t.deltas.finance.toLocaleString()} 萬`);
      if (t.deltas?.ranking) parts.push(`排名 ${t.deltas.ranking > 0 ? '+' : ''}${t.deltas.ranking.toLocaleString()} 分`);
      return `<div><strong>${t.icon} ${escapeHtml(t.name)}</strong>${t.isLeaderExtra ? '（🎯 領頭羊額外 -2%）' : ''}：${parts.join('、') || '無變動'}</div>`;
    })
    .join('');

  const humanAlertBanner = affectsHuman ? `
    <div class="human-impact-alert ${res.otherMode === 'attack' ? 'impact-attack' : 'impact-coop'}">
      <div class="impact-alert-title">
        ${res.otherMode === 'attack' ? '⚠️ 你的大學受到對手攻擊波及！' : '🤝 你的大學被納入跨校聯盟合作！'}
      </div>
      <div class="impact-alert-detail">${humanAffectedRows}</div>
    </div>
  ` : '';

  const btnLabel = affectsHuman
    ? '我知道了，繼續 →'
    : (player.isAI ? '繼續（數秒後自動前進）→' : '確認，換下一位玩家 →');

  showModal(`
    <div class="modal-header">
      <h3>📊 決策結果：${res.tileTitle}</h3>
    </div>
    ${humanAlertBanner}
    <div class="result-box">
      <div style="font-weight:800; font-size:15px; margin-bottom:4px;">
        ${res.playerIcon} ${res.playerCode} ${escapeHtml(res.playerName)} 選擇了：${res.choiceLabel}
      </div>
      <div style="font-size:12.5px; color:#475569;">${res.prosCons}</div>
      <div class="result-delta-grid">
        ${renderDeltaCard('👨‍🎓 學生數', res.pct.students, res.deltas.students, '人')}
        ${renderDeltaCard('💰 財務盈餘', res.pct.finance, res.deltas.finance, '萬')}
        ${renderDeltaCard('🏆 學校排名', res.pct.ranking, res.deltas.ranking, '分')}
      </div>
      ${res.otherSummary && res.otherSummary.length > 0 ? `
        <div class="${res.otherMode === 'attack' ? 'attack-result-box' : 'coop-result-box'}">
          <div class="${res.otherMode === 'attack' ? 'attack-result-title' : 'coop-result-title'}">
            ${res.otherMode === 'attack' ? '⚔️ 對其他競爭大學造成衝擊：' : '🤝 跨校聯盟合作！其他大學一同受惠／分攤：'}
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
            ${renderOtherChips(res.otherPct, res.otherMode)}
          </div>
          <div class="${res.otherMode === 'attack' ? 'attack-targets' : 'coop-targets'}">
            ${res.otherMode === 'attack' ? '受衝擊學校：' : '共同參與學校：'}${res.otherSummary.map(t => `${t.icon} ${t.code} ${escapeHtml(t.name)}${t.isLeaderExtra ? ' (🎯領頭羊額外-2%)' : ''}`).join('、')}
          </div>
        </div>
      ` : ''}
    </div>
    <div class="ir-takeaway">
      <strong>💡 IR 與校務治理觀念點評：</strong><br/>${res.irNote}
    </div>
    <div style="text-align:right;">
      <button id="btn-next-turn" class="btn btn-primary">${btnLabel}</button>
    </div>
  `);

  const nextBtn = document.getElementById('btn-next-turn');
  nextBtn.addEventListener('click', () => {
    clearTimeout(aiTimer);
    proceedNextTurn(gameState);
    hideModal();
    syncAndRender();
  });
}

function triggerDecisionJuice(res) {
  if (!res) return;
  if (res.otherMode === 'attack' && res.otherSummary) {
    res.otherSummary.forEach(t => {
      const cardEl = document.querySelector(`[data-player-card="${t.id}"]`);
      if (cardEl) cardEl.classList.add('card-shake');
    });
  }
}

function buildGrowthChartSvg(state) {
  const w = 560;
  const h = 165;
  const padL = 48;
  const padR = 18;
  const padT = 16;
  const padB = 26;

  const series = state.players.map(p => {
    const snaps = Array.isArray(p.snapshots) && p.snapshots.length > 0
      ? p.snapshots
      : [{ round: 0, ...p.stats }, { round: state.maxRounds, ...p.stats }];
    return {
      player: p,
      points: snaps.map(s => ({ round: s.round, val: getGoalScore(s, state.goalId) }))
    };
  });

  const allVals = series.flatMap(s => s.points.map(pt => pt.val));
  const minVal = Math.min(...allVals) * 0.94;
  const maxVal = Math.max(...allVals) * 1.05 || 100;
  const span = Math.max(1, maxVal - minVal);
  const maxR = Math.max(1, state.maxRounds);

  const xOf = r => padL + ((r / maxR) * (w - padL - padR));
  const yOf = v => padT + ((1 - (v - minVal) / span) * (h - padT - padB));

  const gridLines = [0, 0.5, 1].map(f => {
    const v = Math.round(minVal + span * f);
    const y = yOf(v);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#ece3e8" stroke-dasharray="3 3"/>
      <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#72687c">${v.toLocaleString()}</text>
    `;
  }).join('');

  const xLabels = [];
  for (let r = 0; r <= maxR; r++) {
    xLabels.push(`<text x="${xOf(r)}" y="${h - 7}" text-anchor="middle" font-size="10" fill="#72687c">${r === 0 ? '開局' : `R${r}`}</text>`);
  }

  const linesHtml = series.map(s => {
    const poly = s.points.map(pt => `${xOf(pt.round).toFixed(1)},${yOf(pt.val).toFixed(1)}`).join(' ');
    const dots = s.points.map(pt =>
      `<circle cx="${xOf(pt.round).toFixed(1)}" cy="${yOf(pt.val).toFixed(1)}" r="3.5" fill="${s.player.color}" stroke="#fff" stroke-width="1.5"/>`
    ).join('');
    return `<polyline fill="none" stroke="${s.player.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>${dots}`;
  }).join('');

  const legendHtml = series.map(s =>
    `<span><i class="legend-dot" style="background:${s.player.color}"></i>${s.player.icon} ${escapeHtml(s.player.name)}</span>`
  ).join('');

  return `
    <div class="chart-box">
      <div class="chart-title">📈 各大學逐輪成長曲線（目標指標走勢）</div>
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;">
        ${gridLines}
        ${xLabels.join('')}
        ${linesHtml}
      </svg>
      <div class="chart-legend">${legendHtml}</div>
    </div>
  `;
}

function renderGameOverModal() {
  const ranked = getRankedPlayers(gameState);
  const goal = GOALS.find(g => g.id === gameState.goalId);
  const winner = ranked[0];

  const sessionKey = `${gameState.round}_${winner.id}_${winner.stats.finance}_${winner.stats.students}`;
  if (gameOverHandledId !== sessionKey) {
    gameOverHandledId = sessionKey;
    submitGameScores(gameState, ranked).then(entries => {
      lbAllEntries = entries.length ? lbAllEntries : lbAllEntries;
      refreshLobbyLeaderboard();
    });
    sfx.playFanfare();
    launchConfetti(54);
  }

  showModal(`
    <div style="text-align:center; margin-bottom:12px;">
      <div style="font-size:44px; margin-bottom:4px;">🏆</div>
      <h2 style="margin-bottom:4px;">比賽結束！冠軍：${winner.icon} ${escapeHtml(winner.name)}</h2>
      <p class="modal-body-text" style="margin-bottom:0;">本局競爭目標：<strong>${goal.icon} ${goal.name}</strong>（共完成 ${gameState.maxRounds} 輪）</p>
    </div>
    ${buildGrowthChartSvg(gameState)}
    <div class="podium-list">
      ${ranked.map((p, idx) => `
        <div class="podium-row ${idx === 0 ? 'winner' : ''}">
          <div>
            <strong>第 ${idx + 1} 名｜${p.icon} ${p.code} ${escapeHtml(p.name)}</strong>
            <div style="font-size:12px; color:#475569; margin-top:3px;">
              👨‍🎓 ${p.stats.students.toLocaleString()} 人 · 💰 ${p.stats.finance.toLocaleString()} 萬 · 🏆 ${p.stats.ranking} 分
            </div>
          </div>
          <div style="text-align:right;">
            <span style="font-size:11px; color:#64748b;">目標分數</span><br/>
            <strong style="font-size:18px; color:#0f172a;">${getGoalScore(p.stats, gameState.goalId).toLocaleString()} ${goal.unit}</strong>
          </div>
        </div>
      `).join('')}
    </div>
    <div class="ir-takeaway">
      <strong>💡 本局校務治理學習總結：</strong><br/>
      大學經營沒有絕對完美的標準答案——追求學生數、財務盈餘或學校排名各有取捨。透過 IR 數據掌握各政策利弊，並在外部大環境變動下動態調整策略，正是現代校務治理的核心素養！
    </div>
    <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
      <button id="btn-over-codex" class="btn btn-outline">📖 IR 知識圖鑑</button>
      <button id="btn-over-replay" class="btn btn-primary">🔄 返回大廳再玩一局</button>
    </div>
  `);

  document.getElementById('btn-over-codex').addEventListener('click', () => openCodexModal('codex'));
  document.getElementById('btn-over-replay').addEventListener('click', () => {
    clearSavedGame();
    hideModal();
    roomClient.leave();
    gameScreen.classList.remove('active');
    lobbyScreen.classList.add('active');
    renderLobbyPlayers();
    updateResumeBanner();
    refreshLobbyLeaderboard();
  });
}

async function refreshLobbyLeaderboard() {
  lbAllEntries = await fetchAllLeaderboardEntries();
  renderLobbyLeaderboard();
}

function renderLobbyLeaderboard() {
  const bodyEl = document.getElementById('lobby-lb-body');
  const myEl = document.getElementById('lobby-lb-mybest');
  if (!bodyEl || !myEl) return;

  const { goal, list, myBest, aboveEntry, gapToNext } = queryLeaderboard(lbAllEntries, {
    period: lbPeriod,
    goalId: 'overall'
  });

  const periodLabels = { today: '今日', week: '本週', month: '本月', all: '歷史總榜' };
  const pName = periodLabels[lbPeriod] || '今日';

  if (list.length === 0) {
    bodyEl.innerHTML = `<div class="small-note" style="text-align:center; padding:18px 0;">目前尚無${pName}紀錄，快開局搶下第一名寶座！</div>`;
    myEl.innerHTML = `<span>📍 你尚未在${pName}留下紀錄</span><span>立即開局挑戰榜首 🚀</span>`;
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];

  bodyEl.innerHTML = `
    <div class="lb-table-list">
      ${list.map((item, idx) => {
        const rankClass = idx < 3 ? `rank-${idx + 1}` : '';
        const rankLabel = idx < 3 ? `<span class="lb-medal-sm">${medals[idx]}</span>` : `#${idx + 1}`;
        return `
          <div class="lb-row ${rankClass} ${item.isMine ? 'is-mine' : ''}">
            <div class="lb-row-left">
              <span class="lb-rank-num">${rankLabel}</span>
              <span class="uni-avatar-dot" style="background:${item.color}; width:26px; height:26px; font-size:13px;">${escapeHtml(item.icon)}</span>
              <div>
                <div class="lb-row-name-line">
                  <strong>${escapeHtml(item.name)}</strong>
                  ${item.isSeed ? '<span class="lb-seed-tag">標竿</span>' : ''}
                  ${item.isMine ? '<span class="lb-mine-tag">你</span>' : ''}
                </div>
                <div class="lb-row-sub">${item.rounds || 8} 輪 · 👨‍🎓 ${(item.stats?.students ?? 0).toLocaleString()} · 💰 ${(item.stats?.finance ?? 0).toLocaleString()}萬 · 🏆 ${item.stats?.ranking ?? 0}</div>
              </div>
            </div>
            <div class="lb-row-right">
              <span class="lb-row-score">${item.metricScore.toLocaleString()} <small>${goal.unit}</small></span>
              <span class="lb-row-time">${formatRelativeTime(item.timestamp)}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  if (myBest) {
    const chaseHint = myBest.rank === 1
      ? `👑 恭喜！你目前穩居${pName}「${goal.name}」第 1 名榜首！`
      : `🔥 距離第 ${myBest.rank - 1} 名（${escapeHtml(aboveEntry.name)}）只差 ${gapToNext.toLocaleString()} ${goal.unit}，再玩一局就能超車！`;
    myEl.innerHTML = `
      <span>📍 我的${pName}最佳：<strong>第 #${myBest.rank} 名</strong>（${escapeHtml(myBest.entry.name)} · ${myBest.entry.metricScore.toLocaleString()} ${goal.unit}）</span>
      <span>${chaseHint}</span>
    `;
  } else {
    const topTarget = list[0];
    myEl.innerHTML = `
      <span>📍 你尚未在${pName}登錄真人完賽紀錄</span>
      <span>🎯 目標超越榜首 ${escapeHtml(topTarget.name)}（${topTarget.metricScore.toLocaleString()} ${goal.unit}）！</span>
    `;
  }
}

function openCodexModal(activeTab = 'codex') {
  const tab = activeTab === 'gallery' ? 'gallery' : 'codex';

  showModal(`
    <div class="modal-header">
      <h3>📖 IR 知識與議題圖卡圖鑑</h3>
      <button class="modal-close" id="btn-modal-x">✕</button>
    </div>
    <div class="mode-tabs" style="grid-template-columns: repeat(2, 1fr); margin-bottom:14px;">
      <button class="mode-tab ${tab === 'codex' ? 'active' : ''}" id="tab-codex">📘 IR 觀念 (${CODEX.length})</button>
      <button class="mode-tab ${tab === 'gallery' ? 'active' : ''}" id="tab-gallery">🃏 議題圖卡 (${BOARD_TILES.length})</button>
    </div>
    ${tab === 'codex' ? `
      <div class="codex-grid">
        ${CODEX.map(item => `
          <div class="codex-item">
            <div class="codex-head">
              <strong>📘 ${item.title}</strong>
              <span class="codex-tag">${item.tag}</span>
            </div>
            <div class="codex-summary">${item.summary}</div>
            <div class="codex-detail">${item.detail}</div>
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="gallery-grid">
        ${BOARD_TILES.map(t => `
          <div class="gallery-card">
            ${renderCardBanner(t.theme, `${t.month} · ${t.quadrant}`, `${t.icon} ${t.name}`)}
            <div class="gallery-card-body">
              ${t.issueDesc}
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `);
  document.getElementById('btn-modal-x').addEventListener('click', hideModal);
  document.getElementById('tab-codex').addEventListener('click', () => { sfx.playClick(); openCodexModal('codex'); });
  document.getElementById('tab-gallery').addEventListener('click', () => { sfx.playClick(); openCodexModal('gallery'); });
}

function openRulesModal() {
  showModal(`
    <div class="modal-header">
      <h3>❓ 遊戲玩法說明</h3>
      <button class="modal-close" id="btn-modal-x">✕</button>
    </div>
    <div class="modal-body-text">
      <p><strong>1. 獲勝目標（1–4 人競爭）</strong><br/>
      每位玩家各自經營一所大學，最終以<strong>「綜合治理總分」</strong>（學生數、財務盈餘、學校排名三項指標相對於初始值的平均成長率）最高者獲勝！</p><br/>
      <p><strong>2. 三大營運自動成長機制</strong><br/>
      • <strong>💹 利息收入</strong>：每輪結束時，<strong>財務 +3%</strong>。<br/>
      • <strong>💰 學費收入</strong>：9 月／3 月經過或抵達時，依學生數 <strong>財務 +N%</strong>（每 1,000 人 +2%）。<br/>
      • <strong>🏆 學校排名</strong>：每年 9 月經過或抵達時，依排名 <strong>學生數 +N%</strong>（每 100 分 +1%）。<br/>
      • 第 2 輪起，每輪開始會觸發對所有大學相同影響的大環境隨機事件。</p><br/>
      <p><strong>3. 極簡 2 步驟回合</strong><br/>
      ① 點擊「🎲 擲骰前進」，看自己的專屬圖示沿著 16 格學年度行事曆前進。<br/>
      ② 抵達格子後，面對該月份的重大校務／IR 議題，從 3 個各有利弊（標示 % 影響）的方案中擇一執行，無標準答案，考驗你如何權衡取捨！</p>
    </div>
  `);
  document.getElementById('btn-modal-x').addEventListener('click', hideModal);
}

// ===== Helpers =====
function renderPctChips(pct = {}) {
  const items = [
    { key: 'students', label: '👨‍🎓 學生數', val: pct.students || 0 },
    { key: 'finance',  label: '💰 財務',   val: pct.finance || 0 },
    { key: 'ranking',  label: '🏆 排名',   val: pct.ranking || 0 }
  ];
  return items.map(it => {
    const cls = it.val > 0 ? 'pct-pos' : (it.val < 0 ? 'pct-neg' : 'pct-neu');
    const sign = it.val > 0 ? '+' : '';
    return `<span class="pct-chip ${cls}">${it.label} ${sign}${it.val}%</span>`;
  }).join('');
}

function renderOtherChips(otherPct = {}, mode = 'attack') {
  const items = [
    { label: '他校學生數', val: otherPct.students || 0 },
    { label: '他校財務',   val: otherPct.finance || 0 },
    { label: '他校排名',   val: otherPct.ranking || 0 }
  ].filter(it => it.val !== 0);
  return items.map(it => {
    const sign = it.val > 0 ? '+' : '';
    if (mode === 'coop' && it.val < 0) {
      return `<span class="pct-chip pct-share">💸 他校分攤 ${it.label.replace('他校', '')} ${it.val}%</span>`;
    }
    const icon = mode === 'attack' ? '⚔️' : '🤝';
    const cls = mode === 'attack' ? 'pct-attack' : 'pct-coop';
    return `<span class="pct-chip ${cls}">${icon} ${it.label} ${sign}${it.val}%</span>`;
  }).join('');
}

function renderDeltaCard(label, pctVal = 0, deltaNum = 0, unit = '') {
  const cls = deltaNum > 0 ? 'delta-pos' : (deltaNum < 0 ? 'delta-neg' : '');
  const sign = deltaNum > 0 ? '+' : '';
  const pctSign = pctVal > 0 ? '+' : '';
  return `
    <div class="result-delta-card">
      <span>${label}</span>
      <strong class="${cls}">${pctSign}${pctVal || 0}%</strong>
      <span class="${cls}" style="font-weight:700;">(${sign}${deltaNum.toLocaleString()} ${unit})</span>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
}

initLobby();
