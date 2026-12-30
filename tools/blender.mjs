// Blender skriptini ishga tushirish: node tools/blender.mjs blender/bino.py [argumentlar]
// Blender qidiriladi: BLENDER o'zgaruvchisi, uy papkasidagi Blender/, keyin PATH
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const [script, ...args] = process.argv.slice(2),
  dir = join(homedir(), 'Blender'),
  exe = process.platform === 'win32' ? 'blender.exe' : 'blender';
const local = existsSync(dir)
    ? readdirSync(dir)
        .map((d) => join(dir, d, exe))
        .find(existsSync)
    : null,
  bin = process.env.BLENDER || local || 'blender';
const r = spawnSync(bin, ['-b', '--factory-startup', '-P', script, ...(args.length ? ['--', ...args] : [])], {
  stdio: 'inherit',
});
if (r.error)
  console.error("Blender topilmadi. BLENDER o'zgaruvchisiga blender faylining to'liq yo'lini yozing.");
process.exit(r.status ?? 1);
