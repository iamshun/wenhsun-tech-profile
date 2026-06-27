# 許文勳 Wen-Hsun Hsu｜個人技術介紹網站

Astro + TypeScript + Tailwind CSS 單頁式 landing page，定位為遠端兼職、顧問式、階段性合作的接案與求職入口。

## 技術棧

- Astro
- TypeScript
- Tailwind CSS
- Cloudflare Pages（部署目標）

## 專案結構

```txt
src/
  components/      # UI 元件
  data/            # 所有文案與內容資料集中於此
  layouts/         # SEO / OG / structured data layout
  pages/           # 首頁與預留頁面路由
  styles/          # Tailwind global styles
functions/
  api/             # Cloudflare Pages Functions mock endpoints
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

## Cloudflare Pages 部署

1. 在 GitHub 建立並推送此 repo。
2. 到 Cloudflare Dashboard → Workers & Pages → Create application → Pages → Connect to Git。
3. 選擇此 repository。
4. Build settings：
   - Framework preset: `Astro`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Node.js version: `22`
5. Environment variables（第二階段串接時才需要）：
   - `OPENCLAW_CHAT_ENDPOINT`
   - `OPENCLAW_CHAT_TOKEN`
   - `TURNSTILE_SECRET_KEY`
   - 其他聯絡表單通知服務 token
6. `/api/chat` 與 `/api/contact` 位於 `functions/api/*`，目前為 mock endpoints；正式版請加入 server-side validation、rate limit、Turnstile 與安全邊界。

## 安全注意事項

- 前端不可寫死 API token。
- OpenClaw assistant 網站模式只能讀取公開履歷資料。
- 不得讓 assistant 執行寄信、刪資料、讀取私人帳號等操作。
- 不要將電話、住址、私人 token 放到 repo。
- 聯絡表單正式上線前需加入 Turnstile / rate limit。
