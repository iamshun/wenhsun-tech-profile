import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://iamshun.github.io',
  base: '/wenhsun-tech-profile',
  integrations: [tailwind({ applyBaseStyles: false }), sitemap()],
});
