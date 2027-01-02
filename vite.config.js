import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';

// Hali tayyor bo'lmagan modellar: fayli public/models ga tushsa, o'yin o'zi ishlata boshlaydi
const extra = [
  'odamlar',
  'kocha',
  'xona',
  'chiroq',
  'transport',
  'hayot',
  'xizmat',
  'bog',
  'shifoxona',
  'servis',
  'idora',
  'madaniyat',
  'yoqilgi',
].filter((n) => existsSync(new URL(`public/models/${n}.glb`, import.meta.url)));

// Nisbiy yo'llar: dist papkasi saytning istalgan joyida, GitHub Pages'da ham ishlaydi
export default defineConfig({ base: './', define: { __EXTRA__: JSON.stringify(extra) } });
