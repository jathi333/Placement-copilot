import {readFileSync,readdirSync,existsSync,writeFileSync} from 'node:fs'
const packages=JSON.parse(readFileSync('extension/package-lock.json')).packages
const notices=[]
for(const [path,pkg] of Object.entries(packages)){
 if(!path||pkg.dev||!existsSync('extension/'+path))continue
 const files=readdirSync('extension/'+path).filter(f=>/^(license|notice|licence)(\.(txt|md))?$/i.test(f))
 notices.push(path.split('node_modules/').pop()+' '+pkg.version+' '+(pkg.license||''))
 for(const f of files)notices.push(readFileSync('extension/'+path+'/'+f,'utf8'))
}
writeFileSync('docs/THIRD-PARTY.txt',notices.join('\n\n'))
