import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import postcssOklab from '@csstools/postcss-oklab-function';

// Tailwind v4 يُنتج ألواناً بصيغة oklch وتدرجات "in oklab" لا يفهمها Chromium 108 (متصفح Electron 22 في الـexe على ويندوز 7/10)،
// فتظهر الواجهة أبيض وأسود. نحوّلها إلى sRGB عند البناء (تعمل في كل المتصفحات الحديثة أيضاً).
const legacyGradientFix = () => ({
  name: 'legacy-gradient-fix',
  enforce: 'post' as const,
  generateBundle(_: unknown, bundle: Record<string, any>) {
    for (const f of Object.values(bundle)) {
      if (f.type === 'asset' && String(f.fileName).endsWith('.css')) {
        f.source = String(f.source).replace(/ in oklab/g, '').replace(/ in oklch/g, '');
      }
    }
  },
});

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), legacyGradientFix()],
    css: { postcss: { plugins: [postcssOklab({ preserve: false, subFeatures: { displayP3: false } })] } },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'es2020',
      rollupOptions: {
        external: [
          '@tauri-apps/api/core',
          '@tauri-apps/api/tauri'
        ],
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('xlsx')) return 'vendor-xlsx';
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-recharts';
            if (id.includes('html5-qrcode')) return 'vendor-scanner';
            if (id.includes('qrcode')) return 'vendor-qrcode';
            if (id.includes('jszip')) return 'vendor-jszip';
            if (id.includes('@supabase/')) return 'vendor-supabase';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('framer-motion') || id.includes('/motion/')) return 'vendor-motion';
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
              return 'vendor-react';
            }
          }
        }
      }
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
