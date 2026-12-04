# Chuck Hsu｜個人技術介紹網站

Astro + TypeScript + Tailwind CSS 單頁式 landing page，定位為遠端兼職、顧問式、階段性合作的接案與求職入口。

## 技術棧

- Astro
- TypeScript
- Tailwind CSS
- GitHub Pages（部署目標）

## 專案結構

```txt
src/
  components/      # UI 元件
  data/            # 所有文案與內容資料集中於此
  layouts/         # SEO / OG / structured data layout
  pages/           # 首頁與預留頁面路由
  styles/          # Tailwind global styles
functions/
  api/             # Cloudflare Pages Functions endpoints（GitHub Pages 不會執行）
```

內容請優先修改 `src/data/*.ts`，避免文案散落在元件內。

## 開發

```bash
npm install
npm run dev
```

## 建置

```bash
npm run build
npm run preview
# 或測試 Pages Functions：
npx wrangler pages dev dist
```

## GitHub Pages 部署

1. 執行 `npm run build` 產生 `dist`。
2. 將 `dist` 發佈到 `gh-pages` 分支。
3. Repository Settings → Pages 的 Source 使用 `Deploy from a branch`，Branch 選 `gh-pages` / `/ (root)`。
4. 預設公開網址：`https://iamshun.github.io/wenhsun-tech-profile/`。
5. GitHub Pages 只提供靜態檔案，`functions/api/*` 不會執行；需要聯絡表單後端、瀏覽計數或 AI API 時，請另外接 Cloudflare Workers / Pages Functions 或其他 serverless endpoint。

## 安全注意事項

- 前端不可寫死 API token。
- OpenClaw assistant 網站模式只能讀取公開履歷資料。
- 不得讓 assistant 執行寄信、刪資料、讀取私人帳號等操作。
- 不要將電話、住址、私人 token 放到 repo。
- 聯絡表單正式上線前需加入 Turnstile / rate limit。
