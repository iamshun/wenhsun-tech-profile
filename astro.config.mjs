import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://andy.tothetenniscourt.com',
  integrations: [tailwind({ applyBaseStyles: false }), sitemap()],
});
