#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
npm run build:ext
(cd extension && node_modules/.bin/vite build --config vite.web.config.ts)
cp extension/dist/assets/pdf.worker.min.mjs docs/assets/
touch docs/.nojekyll
node scripts/notices.mjs
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R docs/THIRD-PARTY.txt docs/assets docs/index.html extension/dist/{background,content,icons} "$tmp/"
node - "$tmp" <<'JS'
const fs=require('fs')
const m=require('./extension/public/manifest.json')
m.name='Placement Copilot • Local'
m.description='Compare your resume with a job posting in your side panel. Check skill coverage on your device without an API key.'
m.side_panel.default_path='index.html'
m.permissions=['sidePanel','activeTab','scripting']
delete m.host_permissions
delete m.optional_host_permissions
fs.writeFileSync(process.argv[2]+'/manifest.json',JSON.stringify(m,null,2))
JS
out="$PWD/docs/Placement-Copilot.zip"
(cd "$tmp" && zip -q -r "$out" .)
