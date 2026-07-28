/* ==========================================================================
   內容登記表 (Content Registry) — 全站唯一資料來源
   首頁、儀表板都讀呢個檔。加新文章時，喺對應分類 articles[] 加一項。
   用 .js（assign 到 window）而非 .json，令直接雙擊打開 HTML（file://）都讀到。
   article.id = 追蹤用穩定編號（同 slug 脫鈎，改網址都唔影響數據）。
   sections[].id 必須同文章 HTML 入面 <section data-section="..."> 一致。
   ========================================================================== */
window.CONTENT_INDEX = {
  "site": {
    "name": "WeTeam 理財資訊",
    "tagline": "專業案例 · 一按即讀"
  },
  "categories": [
    {
      "id": "finance",
      "title": "理財規劃",
      "subtitle": "Financial Planning",
      "order": 1,
      "articles": [
        {
          "id": "art_retirement_annuity",
          "slug": "retirement-annuity",
          "url": "content/finance/retirement-annuity/index.html",
          "title": "年金退休法：如何為自己打造穩定的「第二份人工」",
          "summary": "以一個真實個案，拆解年金如何把一筆積蓄，變成退休後每月穩定入賬的現金流。",
          "cover": "content/finance/retirement-annuity/img/cover.svg",
          "published": true,
          "createdAt": "2026-07-28",
          "sections": [
            { "id": "intro",   "title": "引言：退休最怕嘅唔係唔夠錢" },
            { "id": "problem", "title": "問題：一筆過 vs 每月穩定" },
            { "id": "how",     "title": "年金點運作" },
            { "id": "case",    "title": "真實個案：陳生的選擇" },
            { "id": "cta",     "title": "預約一對一分析" }
          ]
        }
      ]
    }
  ]
};
