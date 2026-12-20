# 英文單字復仇戰：部署到 Cloudflare

網頁放在 Cloudflare Pages，排行榜存在 Cloudflare D1，任何人都不用登入就能玩、能上榜。

```
how_many_bryans_you_worth/
├─ public/index.html        遊戲本體（題庫、計分、畫面）
├─ functions/api/scores.js  排行榜 API（GET 讀榜、POST 寫入成績）
├─ schema.sql               D1 資料表
└─ wrangler.toml            Cloudflare 設定（資料庫 ID、Bryan 基準分數）
```

## 事前準備

- Node.js **22.19 以上**（用 `node -v` 檢查）
- 在專案資料夾裡打開終端機，以下指令都在這裡執行

## 部署步驟（只需做一次）

**1. 登入 Cloudflare**（會開瀏覽器讓你授權）

```bash
npx wrangler login
```

**2. 建立 D1 資料庫**

```bash
npx wrangler d1 create word-revenge --location=apac
```

指令會印出一段設定，裡面有一行 `database_id = "xxxxxxxx-..."`。把這串 ID 貼進 `wrangler.toml`，取代「請貼上 wrangler d1 create 給你的 database_id」。

如果它問你要不要自動加進設定檔，選 **No**：`wrangler.toml` 已經寫好這段設定，自動加會多出重複的一段。`--location=apac` 讓資料庫放在亞太區，台灣連線比較快。

**3. 建立資料表**

```bash
npx wrangler d1 execute word-revenge --remote --file=schema.sql
```

**4. 建立 Pages 專案**

```bash
npx wrangler pages project create word-revenge --production-branch=main
```

如果 `word-revenge` 這個名稱已經被用過，換一個名稱，同時把 `wrangler.toml` 第一行的 `name` 改成一樣的名稱。

**5. 部署**

```bash
npx wrangler pages deploy
```

完成後會顯示網址，正式網址是 `https://how-many-bryans-you-worth.pages.dev`（名稱依你在第 4 步取的為準）。

## Bryan 測完後：設定基準分數

1. Bryan 用正式網址玩一次，看結果頁顯示的分數（例如 312）。
2. 打開 `wrangler.toml`，把 `BRYAN_BASE = ""` 改成 `BRYAN_BASE = "312"`。
3. 重新部署：

```bash
npx wrangler pages deploy
```

之後所有人的成績都會換算成「幾個 Bryan」，排行榜舊的成績也會自動換算。

## 常用維護指令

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
