# 上雲指南（Cloudflare）— 由離線示範變成真正可追蹤平台

> 依家個平台係「離線示範」：追蹤數據只存喺打開文章嗰部裝置。
> 跟以下步驟駁 Cloudflare 之後，就變成雲端匯總 —— 客戶用微信／任何手機打開，
> 你都可以喺儀表板睇到佢睇咗幾耐、邊一節停留最耐。全部用免費額度。

---

## 一次過設定（約 30–45 分鐘）

### 1. 開一個免費 Cloudflare 帳戶
- 去 https://dash.cloudflare.com/sign-up 註冊（免費）。

### 2. 把 GitHub repo 連上 Cloudflare Pages
1. Cloudflare 控制台 → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 授權並揀 `jackluk3-ui/weteam-policyreview`。
3. Build 設定：
   - Framework preset：**None**
   - Build command：**留空**
   - Build output directory：**`/`**（根目錄）
4. 按 **Save and Deploy**。之後每次 `git push` 都會自動重新部署。

### 3. 建立 D1 資料庫
用 Cloudflare 網頁控制台（免安裝）：
1. **Storage & Databases → D1 → Create database**，名叫 `weteam`。
2. 開 **Console** 分頁，貼上 `backend/schema.sql` 全部內容並執行（建立資料表）。
3. 記低個 **Database ID**。

> 或用指令：`npx wrangler d1 create weteam`，再
> `npx wrangler d1 execute weteam --file=backend/schema.sql`。

### 4. 啟用後端函式（Functions）
Cloudflare Pages 會自動執行 repo 根目錄 **`/functions`** 資料夾入面嘅檔。
把備用檔搬到根目錄：

```
mkdir functions
cp backend/functions/collect.js        functions/collect.js
cp backend/functions/dashboard-api.js  functions/dashboard-api.js
git add functions && git commit -m "啟用 Cloudflare Functions" && git push
```

### 5. 綁定 D1 到 Pages
Cloudflare Pages 專案 → **Settings → Functions → D1 database bindings** →
新增：Variable name = **`DB`**，Database = **`weteam`**。（儲存後重新部署一次）

### 6. 打開追蹤（前端切到上雲模式）
編輯每篇文章 HTML 入面嗰行（或直接改 `assets/track.js` 頂部預設）：
```html
<script>window.TRACK_ENDPOINT = "/collect";</script>
```
`track.js` 見到有 endpoint，就會自動改用 `sendBeacon` 送去雲端，唔再淨係存本機。

### 7.（建議）買一個域名 + 保護儀表板
- 買一個平價域名，喺 Pages **Custom domains** 綁定，連結會靚啲、微信亦少啲攔截。
- **Settings → Access** 用 Cloudflare Access 保護 `/dashboard*`（免費，Email 一次性密碼登入），
  等只有你自己睇到客戶數據。

---

## 完成後嘅日常流程
1. 你同 Claude 講要出咩內容 → Claude 開目錄、整靚文章、更新 `content-index.js`。
2. `git push` → Cloudflare 自動部署。
3. 喺儀表板為客戶產生專屬連結（例：`https://你的域名/content/finance/retirement-annuity/index.html?c=chan`）。
4. 用微信 send 畀客戶。
5. 返儀表板睇：邊個客、睇咗幾耐、邊一節停留最耐、有冇睇到預約區。

---

## 常見問題
- **一定要 ICP 備案嗎？** 唔使。ICP／微信服務號只係「微信自動取名」或中國境內主機先需要。
  用海外域名 + Cloudflare，微信瀏覽器一般都開得到普通 HTTPS 連結。
- **微信有時彈「在瀏覽器打開」點算？** 用自訂域名 + HTTPS 可減少被攔。屬微信機制，無法 100% 避免。
- **免費額度夠用嗎？** 對小型客戶量（每日幾千次打開）綽綽有餘。
