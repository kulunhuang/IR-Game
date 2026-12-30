/**
 * 輕量級線上多人房間同步模組（搭配 server.py，零外部相依套件）
 */

export class RoomClient {
  constructor() {
    this.roomCode = null;
    this.clientId = `u_${Math.random().toString(36).slice(2, 9)}`;
    this.nickname = '';
    this.isHost = false;
    this.pollTimer = null;
    this.lastUpdated = 0;
    this.onRoomUpdate = null;
  }

  async createRoom(nickname) {
    this.nickname = nickname || '房主';
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: this.clientId, nickname: this.nickname })
    });
    if (!res.ok) throw new Error('無法連線至多人伺服器，請確認已執行 python server.py');
    const data = await res.json();
    this.roomCode = data.roomCode;
    this.isHost = true;
    this.lastUpdated = data.updatedAt || 0;
    this.startPolling();
    return data;
  }

  async joinRoom(roomCode, nickname) {
    this.nickname = nickname || '訪客';
    const code = roomCode.trim().toUpperCase();
    const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: this.clientId, nickname: this.nickname })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || '加入房間失敗，請檢查房號是否正確');
    }
    const data = await res.json();
    this.roomCode = data.roomCode;
    this.isHost = false;
    this.lastUpdated = data.updatedAt || 0;
    this.startPolling();
    return data;
  }

  async pushState(gameState) {
    if (!this.roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: this.clientId, state: gameState })
      });
      if (res.ok) {
        const data = await res.json();
        this.lastUpdated = data.updatedAt || Date.now();
      }
    } catch (e) {
      console.warn('同步房間狀態失敗:', e);
    }
  }

  startPolling() {
    this.stopPolling();
    this.pollTimer = setInterval(async () => {
      if (!this.roomCode) return;
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.updatedAt !== this.lastUpdated) {
          this.lastUpdated = data.updatedAt;
          if (this.onRoomUpdate) this.onRoomUpdate(data);
        }
      } catch {
        // 忽略短暫網路抖動
      }
    }, 1000);
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  leave() {
    this.stopPolling();
    this.roomCode = null;
    this.isHost = false;
    this.lastUpdated = 0;
  }
}
