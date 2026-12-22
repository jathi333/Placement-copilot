import {build} from '../extension/node_modules/esbuild/lib/main.js'
import {resolve} from 'node:path'
await build({entryPoints:['server/public-api.mjs'],outfile:'api/analyze.mjs',platform:'node',target:'node20',format:'esm',bundle:true,plugins:[{name:'runtime-config',setup(b){b.onResolve({filter:/^\.\/config\.js$/},()=>({path:resolve('server/public-config.mjs')}))}}]})
