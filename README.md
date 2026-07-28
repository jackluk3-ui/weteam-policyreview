# WeTeam 客戶內容追蹤平台

一個「內容資料庫 + 閱讀追蹤」平台：把專業案例／文章整理成靚文章，為每位客戶產生**專屬連結**，
send 畀客戶（可用微信打開）。客戶睇完之後，你可以喺**儀表板**知道：
**佢睇咗幾耐、喺文章邊一節停留最耐、揭到幾深、有冇睇到預約區。**

> 目前為 **離線示範版**：追蹤數據存喺打開文章嗰部裝置（瀏覽器 localStorage），
> 儀表板加咗幾位「種子客戶」展示完整效果。想跨裝置／雲端匯總，跟
> [`docs/cloudflare-setup.md`](docs/cloudflare-setup.md) 駁 Cloudflare 即可（只需改一個設定）。

## 快速試玩（離線）
1. 打開 `content/finance/retirement-annuity/index.html?c=chan`（可加 `?c=陳先生` 等任何代號）。
2. 慢慢揭、喺唔同段落停留、切走再切返（模擬微信切對話）。
3. 打開 `dashboard/index.html` → 揀「陳先生」→ 睇總停留、**分節停留長條圖**、揭動深度、最後瀏覽時間。

> 建議用本機小型伺服器開（例如 `python3 -m http.server`）以獲最佳效果；
> 直接雙擊 HTML 亦可運作（登記表用 `.js` 而非 `.json`，避開 `file://` 限制）。

## 目錄結構
```
index.html                 首頁：內容目錄（讀 content-index.js）
content-index.js           內容登記表（全站唯一資料來源）
assets/
  site.css                 設計系統（自家 CSS，無 CDN 依賴）
  track.js                 追蹤引擎（localStorage / 上雲雙模式）
content/<分類>/<文章>/       每篇文章一個資料夾（index.html + img/）
dashboard/index.html       顧問私人儀表板
backend/                   上雲用（示範階段唔需要行）
  schema.sql · functions/ · wrangler.toml
docs/cloudflare-setup.md   一步步上雲指南（繁中）
```

## 客戶身份點運作
唔用微信自動取名（香港個人顧問需中國公司／服務號／ICP 備案，不可行）。
改用**每客一個專屬連結**：連結尾 `?c=<代號>` 就係身份，例如 `?c=chan` = 陳先生。
系統靠邊條連結被打開，就知道係邊個客。可另加「請輸入稱呼」提示做確認。

## 加新內容嘅流程
1. 你同 Claude 講想出咩內容（分類、主題、重點）。
2. Claude 開／揀分類同子目錄，用共用模板整靚文章（含圖），並更新 `content-index.js`。
   - 文章 `<section data-section="xxx">` 嘅 id 必須同 `content-index.js` 嘅 `sections[].id` 一致——呢個係內容同追蹤之間嘅契約。
3. `git commit` + `git push`（上雲後 Cloudflare 會自動部署）。

## 上雲（日後）
見 [`docs/cloudflare-setup.md`](docs/cloudflare-setup.md)：Cloudflare Pages + Workers + D1，
免費額度、單一帳戶、微信瀏覽器開得到、唔使 ICP。上雲後追蹤自動改用雲端匯總。
