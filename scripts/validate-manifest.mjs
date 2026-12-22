import { existsSync, readFileSync, readdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const dist = resolve(root, 'extension/dist');

const errors = [];
const warnings = [];

const manifestPath = resolve(dist, 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('FAIL: extension/dist/manifest.json not found. Run npm run build first.');
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

if (manifest.manifest_version !== 3) {
  errors.push(`manifest_version must be 3 (got ${manifest.manifest_version})`);
}
if (!manifest.name || !manifest.version || !manifest.description) {
  errors.push('Missing required manifest fields: name, version, description');
}

// Check side panel
const sidePanelPath = manifest.side_panel?.default_path;
if (!sidePanelPath || !existsSync(resolve(dist, sidePanelPath))) {
  errors.push(`side_panel.default_path missing in dist: ${sidePanelPath}`);
} else {
  const html = readFileSync(resolve(dist, sidePanelPath), 'utf8');
  if (!html.includes('script') || !html.includes('stylesheet')) {
    warnings.push('sidepanel.html may be missing compiled JS or CSS references.');
  }
  if (/https?:\/\/cdn\./i.test(html)) {
    errors.push('sidepanel.html references an external CDN URL (violates MV3 self-contained CSP).');
  }
}

// Check background service worker
const swPath = manifest.background?.service_worker;
if (!swPath || !existsSync(resolve(dist, swPath))) {
  errors.push(`background.service_worker missing in dist: ${swPath}`);
}

// Check icons
for (const [sz, iconRel] of Object.entries(manifest.icons ?? {})) {
  const iconFull = resolve(dist, iconRel);
  if (!existsSync(iconFull)) {
    errors.push(`Icon ${sz}x${sz} missing: ${iconRel}`);
  }
}

// Check content script (injected programmatically via chrome.scripting)
const contentScriptPath = resolve(dist, 'content/jd-extractor.js');
if (!existsSync(contentScriptPath)) {
  errors.push('Compiled content script missing: content/jd-extractor.js');
} else {
  const cs = readFileSync(contentScriptPath, 'utf8');
  if (/^\s*import\s+/m.test(cs)) {
    errors.push('content/jd-extractor.js must be self-contained IIFE without top-level ES imports.');
  }
}

// Check bundled PDF.js worker
const pdfWorkerPath = resolve(dist, 'assets/pdf.worker.min.mjs');
if (!existsSync(pdfWorkerPath)) {
  errors.push('Local PDF.js worker missing: assets/pdf.worker.min.mjs');
}

// Ensure no secrets or node_modules leaked into dist
if (existsSync(resolve(dist, 'node_modules'))) {
  errors.push('node_modules must NOT exist inside extension/dist.');
}
const allFiles = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else allFiles.push(full);
  }
}
walk(dist);
for (const f of allFiles) {
  if (/\.env/i.test(f)) errors.push(`Environment file leaked into dist: ${f}`);
  if (/\.(js|mjs|html|json)$/.test(f)) {
    const txt = readFileSync(f, 'utf8');
    if (/AIza[0-9A-Za-z\-_]{35}/.test(txt)) {
      errors.push(`Potential Google API key found in dist file: ${f}`);
    }
  }
}

// Verify minimum permissions
const perms = manifest.permissions ?? [];
if (perms.includes('<all_urls>') || perms.includes('tabs') || perms.includes('cookies')) {
  warnings.push(`Broad permission detected in manifest.permissions: ${perms.join(', ')}`);
}
const csp = manifest.content_security_policy?.extension_pages ?? '';
if (!csp.includes("script-src 'self'")) {
  errors.push("CSP must include script-src 'self'");
}

console.log(`Manifest V3 validation checked ${allFiles.length} built files.`);
console.log(`  Name: ${manifest.name} v${manifest.version}`);
console.log(`  Permissions: ${perms.join(', ')}`);
console.log(`  Host permissions: ${(manifest.host_permissions ?? []).join(', ')}`);

for (const w of warnings) console.warn(`  WARN: ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`  FAIL: ${e}`);
  process.exit(1);
}
console.log('PASS: Chrome Manifest V3 extension bundle is valid and ready to load.');
