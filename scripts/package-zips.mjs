import { execFileSync } from 'child_process';
import { existsSync, rmSync, statSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const extDist = resolve(root, 'extension/dist');
const extZip = resolve(root, 'Placement-Copilot-Extension.zip');
const srcZip = resolve(root, 'Placement-Copilot-Source-Code.zip');

if (!existsSync(resolve(extDist, 'manifest.json'))) {
  console.error('FAIL: extension/dist/manifest.json missing. Run npm run build first.');
  process.exit(1);
}

// Clean existing archives
if (existsSync(extZip)) rmSync(extZip);
if (existsSync(srcZip)) rmSync(srcZip);

// 1. Package Placement-Copilot-Extension.zip with manifest.json directly at ZIP root
execFileSync('zip', ['-r', '-q', extZip, '.'], { cwd: extDist, stdio: 'inherit' });

// 2. Package Placement-Copilot-Source-Code.zip excluding node_modules, .env, dist, zips, .git
const excludeArgs = [
  '*/node_modules/*',
  'node_modules/*',
  '*/dist/*',
  'dist/*',
  '*.zip',
  '.env',
  '.env.*',
  '*/.env',
  '*/.env.*',
  'server/.env',
  'extension/.env',
  '.git/*',
  '*/.DS_Store',
  '.DS_Store',
  '*.log',
];

const zipArgs = ['-r', '-q', srcZip, '.'];
for (const pat of excludeArgs) {
  zipArgs.push('-x', pat);
}
execFileSync('zip', zipArgs, { cwd: root, stdio: 'inherit' });

// Verify .env.example files ARE included in source zip (re-add explicitly in case -x .env.* matched)
execFileSync('zip', ['-q', '-u', srcZip, '.env.example', 'server/.env.example'], {
  cwd: root,
  stdio: 'inherit',
});

// Verify both ZIPs
console.log('\n--- Verifying ZIP Integrity ---');
execFileSync('unzip', ['-t', extZip], { stdio: 'pipe' });
const extList = execFileSync('unzip', ['-Z1', extZip], { encoding: 'utf8' })
  .trim()
  .split('\n');
if (!extList.includes('manifest.json')) {
  throw new Error('Placement-Copilot-Extension.zip does NOT have manifest.json at root!');
}
if (extList.some((p) => p.includes('node_modules/'))) {
  throw new Error('node_modules leaked into Placement-Copilot-Extension.zip!');
}

execFileSync('unzip', ['-t', srcZip], { stdio: 'pipe' });
const srcList = execFileSync('unzip', ['-Z1', srcZip], { encoding: 'utf8' })
  .trim()
  .split('\n');
if (srcList.some((p) => p.includes('node_modules/'))) {
  throw new Error('node_modules leaked into Placement-Copilot-Source-Code.zip!');
}
if (srcList.some((p) => /(^|\/)\.env$/.test(p))) {
  throw new Error('.env file leaked into Placement-Copilot-Source-Code.zip!');
}
if (!srcList.includes('.env.example') || !srcList.includes('server/.env.example')) {
  throw new Error('.env.example missing from Placement-Copilot-Source-Code.zip!');
}
if (!srcList.includes('README.md')) {
  throw new Error('README.md missing from Placement-Copilot-Source-Code.zip!');
}

const fmt = (bytes) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

console.log(`✓ Placement-Copilot-Extension.zip`);
console.log(`  Path:  ${extZip}`);
console.log(`  Size:  ${fmt(statSync(extZip).size)} (${statSync(extZip).size} bytes)`);
console.log(`  Files: ${extList.length} (manifest.json at root ✓)`);

console.log(`✓ Placement-Copilot-Source-Code.zip`);
console.log(`  Path:  ${srcZip}`);
console.log(`  Size:  ${fmt(statSync(srcZip).size)} (${statSync(srcZip).size} bytes)`);
console.log(`  Files: ${srcList.length} (no node_modules, no .env, includes .env.example ✓)`);
