import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';

export default defineConfig({
  site: 'https://wenhsun-tech-profile.pages.dev',
  integrations: [tailwind({ applyBaseStyles: false })],
});
