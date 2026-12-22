import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {build} from '../extension/node_modules/esbuild/lib/main.js'
const js=(await build({entryPoints:['extension/src/lib/quick.ts'],write:false,format:'esm'})).outputFiles[0].text
const {checkTerms}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
assert.deepEqual(checkTerms('SQL Git Python Excel','Python SQL Excel Power BI Git AWS'),{found:['SQL','Python','Git','Excel'],review:['AWS','Power BI']})
assert.deepEqual(checkTerms('JavaScript JS C++','Java JavaScript C# C++'),{found:['JavaScript','C++'],review:['Java','C#']})
assert.deepEqual(checkTerms('',''),{found:[],review:[]})
const zip='docs/Placement-Copilot.zip'
const files=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).split('\n')
assert(!files.some(f=>/\.env|\.bak|node_modules|\.map$/.test(f)))
const m=JSON.parse(execFileSync('unzip',['-p',zip,'manifest.json']))
assert.deepEqual(m.permissions,['sidePanel','activeTab','scripting'])
assert(!m.host_permissions&&!m.optional_host_permissions)
for(const path of [m.background.service_worker,m.side_panel.default_path,'content/jd-extractor.js','assets/pdf.worker.min.mjs',...Object.values(m.icons)])assert(files.includes(path),path)
for(const [,p] of readFileSync('docs/index.html','utf8').matchAll(/(?:src|href)="\.\/(.*?)"/g))assert(files.includes(p)&&existsSync('docs/'+p),p)
console.log('Public skill checks, ZIP contents, permissions and assets passed')
