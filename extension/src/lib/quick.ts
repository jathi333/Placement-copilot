const terms = [
 'SQL','Python','Java','JavaScript|JS','TypeScript','C++','C#','React|React.js','Node.js|NodeJS','FastAPI','REST|RESTful','Git','GitHub','Docker','Kubernetes','AWS','Azure','GCP','Excel','Google Sheets','Power BI','Tableau','Linux','Spring Boot','HTML|HTML5','CSS|CSS3','MySQL','PostgreSQL','MongoDB','Spark','Kafka','ETL','OpenCV','Pandas','NumPy','PyTorch','TensorFlow','machine learning|ML','deep learning','NLP','LLM|LLMs','generative AI|GenAI','prompt engineering','voice agents|voice agent','chatbots|chatbot','conversational AI','speech to text','data analysis|data analytics','funnel analysis|funnel analytics','root cause analysis|RCA','A/B testing','spreadsheets|spreadsheet','communication','Hindi','Telugu','testing','automation','data structures','algorithms'
]
function clean(s:string) {
 return ' '+s.toLowerCase().replace(/([a-z])\.(?=[a-z])/g,'$1').replace(/[^a-z0-9+#]+/g,' ').trim()+' '
}
export function checkTerms(resume:string, jd:string) {
 const r=clean(resume), j=clean(jd)
 const found:string[]=[], review:string[]=[]
 for(const row of terms){
   const labels=row.split('|')
   const variants=labels.map(clean)
   if(variants.some(t=>j.includes(t))) (variants.some(t=>r.includes(t))?found:review).push(labels[0])
 }
 return {found,review}
}
export function friendly(e:unknown){
 const msg=e instanceof Error?e.message:''
 if(/abort|timed? ?out|timeout|deadline|503|busy|high demand/i.test(msg)) return 'Gemini did not finish in time. Try the full report later.'
 if(/429|quota|rate limit/i.test(msg)) return 'Gemini usage limit reached. Check your quota before retrying.'
 if(/api.?key|401|403/i.test(msg)) return 'Check the Gemini key and model access in backend settings.'
 if(/offline|failed to fetch|cannot reach|network/i.test(msg)) return 'Start the local server and test the connection in Settings.'
 return 'The full report could not be completed. Check your inputs and try again.'
}
