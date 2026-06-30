# MyChatApp

Expo SDK 56 + FastAPI 的跨平台聊天 App。前端支援 Android、iOS 與 Web；帳號、好友、個人資料及聊天訊息儲存在 Render Postgres。

## 成員名單

- 11256030 林沛穎
- 11256032 蔡承芸
- 11256050 雷家瑀
- 11256052 成品安
- 11256053 林子恩

## 作業功能

- Email 註冊、登入與安全登出
- 登入後使用「好友列表／聊天列表／個人設定」三個 Tab
- 使用 ID 或 Email 加入好友
- 每一位好友都有獨立聊天室
- 訊息顯示時間與雙方頭像
- 聊天室每 2 秒更新一次，提供半即時訊息
- 聊天列表顯示最後一筆訊息與時間
- 修改姓名、生日、密碼與頭像
- JWT 驗證；App 端使用 SecureStore（Web 使用 localStorage）
- Render FastAPI + Postgres，所有作業資料皆儲存在網路服務

## 本機啟動

需要 Node.js 22.13 以上版本。

```bash
npm install
npm run web
```

預設 API 為：

```text
https://mychatbackend-eu2n.onrender.com
```

如需切換後端，建立 `.env.local`：

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
```

啟動本機 FastAPI：

```bash
python -m pip install -r backend/requirements-dev.txt
python -m uvicorn backend.app.main:app --reload
```

## Render 部署

專案根目錄的 `render.yaml` 會建立：

1. `mychatbackend` FastAPI Web Service
2. `mychatapp-db` Render Postgres
3. 自動注入 `DATABASE_URL` 與隨機產生 `JWT_SECRET`

在 Render Dashboard 選擇 **New → Blueprint**，連接本組 GitHub Repository 並套用 `render.yaml`。部署後開啟：

```text
https://<Render 網址>/docs
```

確認至少有以下端點：

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/change-password`
- `GET /users/{user_id}/friends`
- `GET /users/{user_id}/chats`
- `GET /chats/{user_id}/{friend_id}/messages`

若沿用既有 Render Service，必須確認它連到本 Repository 的最新 branch 並執行 **Manual Deploy → Deploy latest commit**。線上 `/openapi.json` 若沒有 `/auth/change-password`，代表仍是舊版。

## 測試

```bash
npx tsc --noEmit
python -m unittest discover -s backend/tests -v
```

後端測試涵蓋 Email 註冊、大小寫不敏感登入、修改密碼、雙向好友與雙向聊天訊息。

## Demo 前資料準備

請先在部署後的線上 App 註冊至少三個不同 Email：

| 用途 | Email | 顯示名稱 |
| --- | --- | --- |
| 教師機現場註冊 | 現場決定 | 教師 |
| 好友一 | 請填寫實際測試 Email | 好友一 |
| 好友二 | 請填寫實際測試 Email | 好友二 |

不要把真實密碼寫進 Repository。好友一與好友二應事先安裝 App 並登入，方便在 Demo 時各自回覆至少兩則訊息。

## Demo 驗收流程

1. 在 GitHub 首頁先展示本 README 的成員名單。
2. 教師機只能從 GitHub `clone`，接著執行 `npm install`。
3. 教師機啟動 App，現場註冊一個新 Email。
4. 使用 ID 或 Email 加入好友一、好友二。
5. 分別進入兩個聊天室並傳送不同訊息。
6. 好友一、好友二各回覆至少兩則訊息。
7. 確認訊息、時間與頭像在雙方畫面出現。
8. 回到「聊天列表」Tab，展示兩個聊天室的最後訊息與時間。
9. 進入「個人設定」，展示修改姓名、頭像與密碼。

## 注意事項

- `EXPO_PUBLIC_*` 只能放公開設定，禁止放 JWT、資料庫密碼或其他秘密。
- 提交前確認 `.env`、`.env.local`、`backend/chat.db` 與 `node_modules` 沒有加入 Git。
- 若 Render 免費服務休眠，第一次請求可能需要數十秒；App 已保留 60 秒喚醒時間。
