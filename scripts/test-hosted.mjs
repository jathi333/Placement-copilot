import assert from 'node:assert/strict'
import handler from '../api/analyze.mjs'
const host='example.vercel.app'
const body={resumeText:'Example student built a sales pipeline with Python and SQL.',jobDescription:'Build and maintain data pipelines with Python, SQL and cloud tools.',adult:true,reviewed:true,consentGiven:true}
const headers={host,origin:'https://'+host,'content-type':'application/json','x-real-ip':'192.0.2.4','x-vercel-ip-country':'IN'}
async function post(payload=body,custom={}){
 const res={setHeader(){},status(n){this.code=n;return this},json(v){this.data=v}}
 await handler({method:'POST',headers:{...headers,...custom},body:payload},res)
 return res
}
delete process.env.GEMINI_API_KEY
delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.UPSTASH_REDIS_REST_TOKEN
assert.equal((await post()).code,503)
process.env.GEMINI_API_KEY='fake-local-testing-only'
assert.equal((await post(body,{origin:'https://external.example'})).code,403)
assert.equal((await post({...body,consentGiven:false})).code,400)
assert.equal((await post({...body,adult:false})).code,400)
assert.equal((await post({...body,resumeText:'a'.repeat(20001)})).code,400)
let hits=0
globalThis.fetch=async(url,opts)=>{
 hits++
 assert.match(String(url),/^https:\/\/generativelanguage.googleapis.com/)
 if(hits>1)throw Error(process.env.GEMINI_API_KEY)
 const breakdown=Object.fromEntries(['technicalSkills','projectRelevance','experience','educationEligibility','keywords'].map((k,i)=>[k,{score:[78,75,60,90,75][i]}]))
 const data={breakdown,eligibility:{status:'ELIGIBLE',summary:'Example'},latexResume:'LaTeX example',projectRecommendations:[{projectName:'Pipeline',action:'IMPROVE',relevanceScore:75,reason:'Example'}]}
 return Response.json({candidates:[{content:{role:'model',parts:[{text:JSON.stringify(data)}]},finishReason:'STOP'}]})
}
const result=await post()
assert.equal(result.code,200)
assert.equal(result.data.analysis.overallScore,76)
assert.equal(result.data.analysis.latexResume,'LaTeX example')
assert.equal(result.data.analysis.projectRecommendations[0].action,'IMPROVE')
const failed=await post()
assert.equal(failed.code,502)
assert(!JSON.stringify(failed.data).includes(process.env.GEMINI_API_KEY))
await post()
assert.equal((await post()).code,429)
assert.equal(hits,3)
console.log('Mocked Gemini report, weighted math, request validation, error redaction and quotas passed.')
