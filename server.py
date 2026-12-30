"""
校務領航者：IR 循證治理線上桌遊 — 輕量級伺服器（Python 內建標準函式庫，零外部套件）
功能：
1. 提供靜態前端檔案服務 (index.html, styles.css, js/*)
2. 提供線上 1-4 人開房與狀態同步 REST API (/api/rooms)

啟動方式：
    python server.py
預設網址：http://localhost:8000
"""

import json
import os
import random
import string
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PORT = int(os.environ.get("PORT", "8000"))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LEADERBOARD_FILE = os.path.join(BASE_DIR, "leaderboard.json")

# 記憶體房間狀態表 { roomCode: { roomCode, members: [{clientId, nickname}], state, updatedAt } }
ROOMS = {}


def load_leaderboard():
    if not os.path.exists(LEADERBOARD_FILE):
        return []
    try:
        with open(LEADERBOARD_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def save_leaderboard(entries):
    # 保留最新與高分的 600 筆紀錄，確保讀寫輕快
    trimmed = sorted(entries, key=lambda x: x.get("timestamp", 0), reverse=True)[:600]
    tmp_path = LEADERBOARD_FILE + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(trimmed, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, LEADERBOARD_FILE)


def generate_room_code():
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(50):
        code = "".join(random.choices(chars, k=4))
        if code not in ROOMS:
            return code
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=5))


class IRGameHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        # 開發與多人輪詢時避免快取舊檔案
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/leaderboard":
            return self._send_json(200, {"entries": load_leaderboard()})
        if parsed.path.startswith("/api/rooms/"):
            parts = [p for p in parsed.path.split("/") if p]
            if len(parts) == 3:
                code = parts[2].upper()
                room = ROOMS.get(code)
                if not room:
                    return self._send_json(404, {"error": "找不到此房間代碼"})
                return self._send_json(200, room)
        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        parts = [p for p in parsed.path.split("/") if p]

        try:
            body = self._read_json()
        except Exception:
            return self._send_json(400, {"error": "無效的 JSON 格式"})

        # 寫入排行榜成績：POST /api/leaderboard
        if parsed.path == "/api/leaderboard":
            incoming = body.get("entries")
            if not isinstance(incoming, list):
                return self._send_json(400, {"error": "entries 格式錯誤"})
            current = load_leaderboard()
            existing_ids = {item.get("id") for item in current if item.get("id")}
            added = 0
            for entry in incoming:
                if not isinstance(entry, dict):
                    continue
                eid = str(entry.get("id") or f"e_{int(time.time()*1000)}_{random.randint(100,999)}")
                if eid in existing_ids:
                    continue
                stats = entry.get("stats") or {}
                clean_entry = {
                    "id": eid,
                    "deviceId": str(entry.get("deviceId") or "")[:32],
                    "name": str(entry.get("name") or "無名大學")[:16],
                    "icon": str(entry.get("icon") or "🎓")[:4],
                    "color": str(entry.get("color") or "#2e6f5e")[:16],
                    "goalId": str(entry.get("goalId") or "overall")[:16],
                    "rounds": int(entry.get("rounds") or 8),
                    "won": bool(entry.get("won")),
                    "stats": {
                        "students": max(0, min(500000, int(stats.get("students") or 5000))),
                        "finance": max(0, min(1000000, int(stats.get("finance") or 10000))),
                        "ranking": max(0, min(50000, int(stats.get("ranking") or 500))),
                    },
                    "overall": max(0, min(5000, int(entry.get("overall") or 100))),
                    "timestamp": int(entry.get("timestamp") or int(time.time() * 1000)),
                }
                current.append(clean_entry)
                existing_ids.add(eid)
                added += 1
            if added > 0:
                save_leaderboard(current)
            return self._send_json(200, {"ok": True, "added": added, "total": len(current)})

        # 建立房間：POST /api/rooms
        if parsed.path == "/api/rooms":
            code = generate_room_code()
            client_id = body.get("clientId") or "host"
            nickname = (body.get("nickname") or "房主")[:12]
            now = int(time.time() * 1000)
            ROOMS[code] = {
                "roomCode": code,
                "members": [{"clientId": client_id, "nickname": nickname}],
                "state": None,
                "updatedAt": now,
            }
            return self._send_json(200, ROOMS[code])

        # 加入房間：POST /api/rooms/<CODE>/join
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "rooms" and parts[3] == "join":
            code = parts[2].upper()
            room = ROOMS.get(code)
            if not room:
                return self._send_json(404, {"error": "找不到此房間代碼"})
            client_id = body.get("clientId") or f"u_{random.randint(1000,9999)}"
            nickname = (body.get("nickname") or "隊友")[:12]
            exists = any(m["clientId"] == client_id for m in room["members"])
            if not exists:
                if len(room["members"]) >= 4:
                    return self._send_json(400, {"error": "房間人數已滿（上限 4 人）"})
                room["members"].append({"clientId": client_id, "nickname": nickname})
                room["updatedAt"] = int(time.time() * 1000)
            return self._send_json(200, room)

        # 同步遊戲狀態：POST /api/rooms/<CODE>/state
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "rooms" and parts[3] == "state":
            code = parts[2].upper()
            room = ROOMS.get(code)
            if not room:
                return self._send_json(404, {"error": "找不到此房間代碼"})
            room["state"] = body.get("state")
            room["updatedAt"] = int(time.time() * 1000)
            return self._send_json(200, {"ok": True, "updatedAt": room["updatedAt"]})

        return self._send_json(404, {"error": "未知的 API 路徑"})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), IRGameHandler)
    print(f"🏛️ 大學之道：IR 校務治理桌遊伺服器已啟動：http://0.0.0.0:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n伺服器已停止。")
        server.server_close()
