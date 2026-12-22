import {createHmac} from 'node:crypto'
import {analyzeResumeWithGemini} from './src/gemini.ts'
import {analyzeRequestSchema} from './src/validator.ts'
import {config} from './public-config.mjs'

const quotas=new Map()
let active=0
async function reserve(ip) {
 const now=Date.now()
 const key=createHmac('sha256',config.geminiApiKey).update(ip).digest('hex')
 const buckets=[['ip:'+key,900,3],['global',86400,40]]
 const {UPSTASH_REDIS_REST_URL:url,UPSTASH_REDIS_REST_TOKEN:token}=process.env
 if(url||token){
  if(!token||!url||!/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/.test(url))throw Error()
  // Atomic shared quota across serverless instances. Store counts only.
  const script="for i=1,2 do if tonumber(redis.call('GET',KEYS[i]) or '0')>=tonumber(ARGV[i]) then return 0 end end for i=1,2 do if redis.call('INCR',KEYS[i])==1 then redis.call('EXPIRE',KEYS[i],ARGV[i+2]) end end return 1"
  const r=await fetch(url,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},signal:AbortSignal.timeout(4000),body:JSON.stringify(['EVAL',script,2,...buckets.map(([k])=>'pc:'+k),...buckets.map(b=>b[2]),...buckets.map(b=>b[1])])})
  const {result}=await r.json()
  if(!r.ok||![0,1].includes(result))throw Error()
  return result===1
 }
 for(const [k,v] of quotas)if(v.until<=now)quotas.delete(k)
 if(buckets.some(([k,,limit])=>(quotas.get(k)?.count||0)>=limit))return false
 for(const [k,seconds] of buckets){
  const v=quotas.get(k)||{count:0,until:now+seconds*1000}
  v.count++;quotas.set(k,v)
 }
 return true
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Origin')
 const fail=(s,error)=>res.status(s).json({ok:false,error})
 if(req.method==='GET')return res.status(200).json({ok:true,configured:config.isGeminiConfigured(),limits:process.env.UPSTASH_REDIS_REST_URL?'shared':'instance'})
 if(req.method!=='POST')return fail(405,'Use POST.')
 const origin=req.headers.origin
 if(!origin||origin!=='https://'+req.headers.host)return fail(403,'Open the official analysis page.')
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return fail(415,'Expected JSON.')
 if(Number(req.headers['content-length'])>100000)return fail(413,'Shorten the text.')
 if(!config.isGeminiConfigured())return fail(503,'Gemini is not configured yet. The local check is available.')
 const body=req.body
 if(!body||body.reviewed!==true||body.adult!==true)return fail(400,'Review the text and confirm consent.')
 const parsed=analyzeRequestSchema.safeParse({resumeText:body.resumeText,jobDescription:body.jobDescription,consentGiven:body.consentGiven,academicProfile:body.academicProfile})
 if(!parsed.success||parsed.data.resumeText.length>20000||parsed.data.jobDescription.length>16000)return fail(400,'Check the academic details and text lengths. Resume 50–20,000 characters, job 40–16,000.')
 const ip=req.headers['x-real-ip']||req.socket?.remoteAddress||'unknown'
 if(process.env.GEMINI_PAID!=='true'&&(!req.headers['x-vercel-ip-country']||/^(AT|BE|BG|HR|CY|CZ|DK|EE|FI|FR|DE|GR|HU|IS|IE|IT|LV|LI|LT|LU|MT|NL|NO|PL|PT|RO|SK|SI|ES|SE|CH|GB)$/.test(req.headers['x-vercel-ip-country'])))return fail(403,'Hosted AI is unavailable in this region. Use the local check.')
 if(active>=2)return fail(429,'The analysis queue is full. Try again later.')
 active++
 try{
  let allowed
  try{allowed=await reserve(ip)}catch{return fail(503,'Usage checks are temporarily unavailable.')}
  if(!allowed)return fail(429,'Usage limit reached. Please try later or use the local check.')
  const analysis=await analyzeResumeWithGemini(parsed.data)
  return res.status(200).json({ok:true,analysis})
 }catch(e){
  if(e?.status===429)return fail(429,'Gemini quota reached. Try later.')
  if(e?.statusCode===504)return fail(504,'Gemini timed out. Shorten the text and try later.')
  return fail(502,'Gemini could not produce a complete report. Please try later.')
 }finally{active--}
}
