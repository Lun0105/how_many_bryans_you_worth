# 英文單字復仇戰：你等於幾個 Bryan？

網頁放在 Cloudflare Pages，排行榜存在 Cloudflare D1，任何人都不用登入就能玩、能上榜。

```
how_many_bryans_you_worth/
├─ public/index.html        遊戲本體（題庫、計分、畫面）
├─ functions/api/scores.js  排行榜 API（GET 讀榜、POST 寫入成績）
├─ schema.sql               D1 資料表
└─ wrangler.toml            Cloudflare 設定（專案名稱、資料庫 ID）
```

正式網址：https://how-many-bryans-you-worth.pages.dev

## 部署方式

這個 repo 已連動 Cloudflare Pages：推到 `main` 會自動部署正式網站，推到其他分支會產生預覽網址。

Cloudflare 上的設定（已完成，僅供參考）：

| 項目 | 設定 |
|---|---|
| Pages 專案 | `how-many-bryans-you-worth`，生產分支 `main`，框架預設 None，組建命令留空，輸出目錄 `public` |
| D1 資料庫 | `word-revenge`，資料表由 `schema.sql` 建立 |
| 綁定 | 由 `wrangler.toml` 設定（`DB` → `word-revenge`），後台只能看、不能改 |

## Bryan 基準分數

1 Bryan = **397 分**，寫死在 `public/index.html` 的 `const BASE = ...;` 這一行。

算法：Bryan 在 claude.ai 的定標頁把 100 題全部做完（2026-12-20），再從他的作答紀錄模擬 100 萬場正式版（每回合依 8/4/9/4 題隨機抽），取單場分數的**前 10% 水準**（第 90 百分位）。也就是 Bryan「狀態很好的一場」，用來跟其他人的最高分比較。

| 模擬結果 | 分數 |
|---|---|
| 平均 | 351 |
| 中位數 | 352 |
| 前 25% 水準 | 376 |
| **前 10% 水準（採用）** | **397** |

排行榜會固定顯示一列「Bryan（基準）」。

## 常用維護指令

以下指令需要 Node.js 22.19 以上，第一次使用先執行 `npx wrangler login`。也可以在 Cloudflare 後台的 D1 資料庫 → Console 直接執行引號裡的 SQL。

查看最近的成績：

```bash
npx wrangler d1 execute word-revenge --remote --command "SELECT * FROM runs ORDER BY id DESC LIMIT 20"
```

刪除某個名字的所有成績（例如有人亂填名字）：

```bash
npx wrangler d1 execute word-revenge --remote --command "DELETE FROM runs WHERE lower(name) = lower('名字')"
```

清空排行榜：

```bash
npx wrangler d1 execute word-revenge --remote --command "DELETE FROM runs"
```

## 注意

- 伺服器會擋掉不可能的分數（例如超過滿分，或答對題數撐不起的分數），但懂技術的人還是能送出假成績。朋友之間玩沒問題，如果發現亂填的成績，用上面的指令刪掉即可。
- 排行榜每個名字只算最高分，名字不分大小寫。
