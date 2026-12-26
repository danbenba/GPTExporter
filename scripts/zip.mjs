import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const store = process.argv.includes('--store');
const dist = join(root, store ? 'dist-store' : 'dist');
const releaseDir = join(root, 'release');
const target = join(releaseDir, store ? 'gpt-exporter-store.zip' : 'gpt-exporter.zip');

if (!existsSync(dist)) {
  console.error(`${dist} not found, build it first`);
  process.exit(1);
}
mkdirSync(releaseDir, { recursive: true });
rmSync(target, { force: true });

if (process.platform === 'win32') {
  execFileSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${dist}\\*' -DestinationPath '${target}' -Force`,
    ],
    { stdio: 'inherit' },
  );
} else {
  execFileSync('zip', ['-qr', target, '.'], { cwd: dist, stdio: 'inherit' });
}
console.log(`release ready: ${target}`);
