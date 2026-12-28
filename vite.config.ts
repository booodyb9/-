import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {imagetools} from 'vite-imagetools';
import fs from 'fs';

// Stable-named share/thumbnail images. The public/og-image.jpg and
// public/apple-touch-icon.png shipped as 1x1 placeholders, so search/social
// thumbnails had no real image to show. At build end, generate real
// 1200x630 crops from the bundled work photos into dist/og/*.jpg (stable
// URLs server.js can name per page), overwrite dist/og-image.jpg, and derive
// proper favicon PNGs from the 512px logo. sharp ships with vite-imagetools;
// if it is unavailable the original photos are copied instead.
const SHARE_IMAGES: Record<string, string> = {
  'og/home.jpg': 'src/assets/images/service_facades_1798206861288.jpg',
  'og/facades.jpg': 'src/assets/images/service_facades_1798206861288.jpg',
  'og/tempered.jpg': 'src/assets/images/service_tempered_1798206860942.jpg',
  'og/railings.jpg': 'src/assets/images/service_railings_1798206859277.jpg',
  'og/bespoke.jpg': 'src/assets/images/service_bespoke_1798206861033.jpg',
  'og/hero.jpg': 'src/assets/images/hero_glass_sculpture_1798206859239.jpg',
  'og/qasr-hittin.jpg': 'src/assets/images/portfolio_qasr_hittin_1798206860978.jpg',
  'og-image.jpg': 'src/assets/images/service_facades_1798206861288.jpg',
};
function stableShareImages() {
  return {
    name: 'stable-share-images',
    apply: 'build' as const,
    async closeBundle() {
      const outDir = path.resolve(__dirname, 'dist');
      let sharp: any = null;
      try { sharp = (await import('sharp')).default; } catch { /* copy fallback */ }
      for (const [dest, src] of Object.entries(SHARE_IMAGES)) {
        const srcPath = path.resolve(__dirname, src);
        const destPath = path.join(outDir, dest);
        if (!fs.existsSync(srcPath)) continue;
        fs.mkdirSync(path.dirname(destPath), {recursive: true});
        if (sharp) {
          await sharp(srcPath).resize(1200, 630, {fit: 'cover', position: 'centre'})
            .jpeg({quality: 82, mozjpeg: true}).toFile(destPath);
        } else {
          fs.copyFileSync(srcPath, destPath);
        }
      }
      // public/favicon.ico is really a 512x512 PNG logo; derive the icon
      // sizes Google/browsers ask for (48px+ favicon, 180px apple-touch).
      const logoPath = path.resolve(__dirname, 'public/favicon.ico');
      if (sharp && fs.existsSync(logoPath)) {
        for (const [dest, size] of [['favicon-48.png', 48], ['favicon-192.png', 192], ['apple-touch-icon.png', 180]] as const) {
          await sharp(logoPath).resize(size, size, {fit: 'cover'}).png().toFile(path.join(outDir, dest));
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), imagetools(), stableShareImages()],
    resolve: {
      alias: [
        { find: /^react-quill$/, replacement: path.resolve(__dirname, './src/components/SafeQuill.tsx') },
        { find: '@', replacement: path.resolve(__dirname, '.') },
      ],
    },
    build: {
      target: 'esnext',
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
        format: {
          comments: false,
        },
      },
      cssMinify: true,
      rollupOptions: {
        output: {
          manualChunks: (id) => {
            if (id.includes('node_modules')) {
              if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router') || id.includes('/react-is/') || id.includes('/react-helmet-async/')) {
                return 'vendor-react';
              }
              if (id.includes('/@supabase/')) return 'vendor-supabase';
              if (id.includes('/framer-motion/') || id.includes('/motion/')) return 'vendor-motion';
              if (id.includes('/lucide-react/')) return 'vendor-icons';
              if (id.includes('/swiper/')) return 'vendor-swiper';
              if (id.includes('/@hello-pangea/dnd/')) return 'vendor-dnd';
            }
          }
        }
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
