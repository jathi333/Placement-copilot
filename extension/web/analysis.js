const el=id=>document.getElementById(id)
const limits={resume:20000,job:16000}
function add(parent,tag,text){
 const node=document.createElement(tag)
 node.textContent=text
 parent.append(node)
 return node
}
function group(parent,label,open=false){
 const d=add(parent,'details','')
 d.open=open
 add(d,'summary',label)
 return d
}
function list(parent,values){
 const ul=add(parent,'ul','')
 for(const line of values.filter(Boolean))add(ul,'li',line)
}
const labels={technicalSkills:'Technical skills',projectRelevance:'Project relevance',experience:'Experience',educationEligibility:'Education & eligibility',keywords:'ATS keywords'}
export function render(a){
 const box=el('analysis')
 box.replaceChildren()
 add(box,'h2',a.overallScore+'% weighted match · '+a.verdict)
 add(box,'p',a.honestSummary)
 add(box,'small','Gemini estimate using the extension rubric. Not a hiring prediction. Results can vary between runs.')
 for(const [k,label] of Object.entries(labels)){
  const c=a.breakdown[k]
  const item=group(box,label+' · '+c.score+'/100 · '+c.weight+'% weight')
  add(item,'p',c.explanation)
  list(item,[...c.strengths.map(x=>'Strength — '+x),...c.gaps.map(x=>'Gap — '+x)])
 }
 const eligibility=group(box,'Eligibility · '+a.eligibility.status.replaceAll('_',' '))
 add(eligibility,'p',a.eligibility.summary)
 list(eligibility,a.eligibility.criteria.map(x=>[x.label,x.status,x.required,x.candidateValue,x.note].filter(Boolean).join(' · ')))
 const skills=group(box,'Skills and keywords')
 for(const [label,values] of [['Matching skills',a.matchingSkills],['Missing skills',a.missingSkills],['Matching keywords',a.matchingKeywords],['Missing keywords',a.missingKeywords]]){
  add(skills,'h3',label)
  add(skills,'p',values.map(x=>x.name||x).join(', ')||'None listed')
 }
 const edits=group(box,'Resume edits ('+a.sectionChanges.length+')',true)
 for(const x of a.sectionChanges){
  add(edits,'h3',x.priority.toUpperCase()+' · '+x.section+' · '+x.title)
  add(edits,'p','Current — '+x.currentContent)
  add(edits,'p','Suggested — '+x.suggestedReplacement)
  add(edits,'p',[x.reason,x.impact].filter(Boolean).join(' '))
 }
 const projects=group(box,'Project recommendations ('+a.projectRecommendations.length+')',true)
 for(const p of a.projectRecommendations){
  add(projects,'h3',p.action+' · '+p.projectName+' · '+p.relevanceScore+'/100')
  add(projects,'p',p.reason)
  list(projects,p.suggestedImprovements)
  if(p.suggestedReplacementIdea)add(projects,'p','Idea to build — '+p.suggestedReplacementIdea)
 }
 const bullets=group(box,'Bullet rewrites ('+a.optimizedBullets.length+')')
 for(const b of a.optimizedBullets){
  add(bullets,'h3',b.section+' · '+b.priority)
  add(bullets,'p','Before — '+b.originalBullet)
  add(bullets,'p','After — '+b.optimizedBullet)
  add(bullets,'p',b.rationale)
  list(bullets,b.placeholdersUsed||[])
 }
 list(box,a.integrityNotes)
 if(a.latexResume){
  const tex=group(box,'LaTeX resume')
  add(tex,'p','Review all commands, facts and placeholders before compiling. Restore your contact details privately.')
  const field=add(tex,'textarea','')
  field.value=a.latexResume;field.readOnly=true;field.setAttribute('aria-label','LaTeX source')
  download(tex,'Download .tex','resume.tex',a.latexResume)
 }else add(box,'p','Gemini returned no LaTeX for this report.')
 download(box,'Download full report','placement-report.json',JSON.stringify(a,null,2))
 box.hidden=false
 box.focus()
}
function download(parent,label,name,text){
 add(parent,'button',label).onclick=()=>{
  const a=document.createElement('a')
  a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
}
function mask(text){
 return text.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,'[Email]').replace(/(?:\+?\d[\s().-]*){9,15}/g,'[Phone] ').replace(/(?:https?:\/\/|www\.|linkedin\.com\/|github\.com\/)\S+/gi,'[Link]')
}
let controller
export function resetReview(){
 controller?.abort()
 controller=null
 el('analysis').hidden=true;el('analysis').replaceChildren()
 el('reviewForm').reset();el('reviewForm').hidden=true;el('status').textContent=''
 el('submitAI').disabled=false
}
export function initReview(){
 if(location.protocol==='chrome-extension:')return
 el('cloud').hidden=false
 const github=location.hostname==='jathi333.github.io'
 if(github){
  el('prepare').hidden=true
  el('cloudText').textContent='The local check counts keywords only. The hosted Gemini report reviews skills, projects, experience, education and ATS keywords.'
  const link=el('hosted')
  if(link.getAttribute('href'))link.hidden=false
  else el('cloudText').textContent+=' Hosted analysis is awaiting activation.'
  return
 }
 el('prepare').onclick=()=>{
  const r=el('resume').value.trim(),j=el('job').value.trim()
  if(r.length<50||j.length<40){el('status').textContent='Add at least 50 resume characters and 40 job description characters.';return}
  resetReview()
  el('reviewResume').value=mask(r)
  el('reviewJob').value=mask(j)
  el('reviewForm').hidden=false
  el('reviewResume').focus()
 }
 el('cancelAI').onclick=resetReview
 el('reviewForm').onsubmit=async e=>{
  e.preventDefault()
  if(controller)return
  const form=e.currentTarget
  const resumeText=el('reviewResume').value.trim(),jobDescription=el('reviewJob').value.trim()
  if(resumeText.length>limits.resume||jobDescription.length>limits.job||resumeText.length<50||jobDescription.length<40){el('status').textContent='Use 50–20,000 resume characters and 40–16,000 job characters.';return}
  const academicProfile={}
  for(const [k,v] of new FormData(form))if(v.trim())academicProfile[k]=['degree','branch'].includes(k)?v.trim():Number(v)
  const task=controller=new AbortController()
  const timer=setTimeout(()=>task.abort(),165000)
  el('submitAI').disabled=true
  el('status').textContent='Gemini is preparing your weighted report. This can take up to 3 minutes.'
  try{
   const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({resumeText,jobDescription,academicProfile,consentGiven:el('consent').checked,adult:el('consent').checked,reviewed:true}),signal:task.signal,credentials:'omit',redirect:'error'})
   const data=await response.json().catch(()=>null)
   if(controller!==task)return
   if(!response.ok||!data?.ok){el('status').textContent=data?.error||'Analysis is unavailable. Try the local check.';return}
   render(data.analysis);form.hidden=true;form.reset();el('status').textContent=''
  }catch{if(controller===task)el('status').textContent=task.signal.aborted?'Analysis timed out. Try less text.':'Could not load the report. Try again later.'}
  finally{clearTimeout(timer);if(controller===task){controller=null;el('submitAI').disabled=false}}
 }
}
