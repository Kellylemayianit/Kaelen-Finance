// Streams one assistant turn from an OpenAI-compatible Chat Completions API (NVIDIA build.nvidia.com) and runs tools until the model is done.
const strip=(()=>{ // removes <think>...</think> reasoning that some models inline in their text, even when split across chunks
return()=>{let buf='',think=false;return{push(t){buf+=t;let out='';for(;;){if(think){const i=buf.indexOf('</think>');if(i<0){buf=buf.slice(Math.max(0,buf.length-8));return out}buf=buf.slice(i+8);think=false;buf=buf.replace(/^\s+/,'')}else{const i=buf.indexOf('<think>');if(i>=0){out+=buf.slice(0,i);buf=buf.slice(i+7);think=true;continue}const keep=Math.min(buf.length,6);const k=buf.slice(buf.length-keep).lastIndexOf('<');if(k>=0&&'<think>'.startsWith(buf.slice(buf.length-keep+k))){out+=buf.slice(0,buf.length-keep+k);buf=buf.slice(buf.length-keep+k);return out}out+=buf;buf='';return out}}},flush(){const o=think?'':buf;buf='';return o}}}})();
export const toOpenAiTools=defs=>defs.map(d=>({type:'function',function:{name:d.name,description:d.description,parameters:d.input_schema}}));
export async function run({url='https://integrate.api.nvidia.com/v1',key,model,system,messages,tools,runTool,onText,onStatus,maxSteps=6,maxTokens=1600}){
const msgs=[{role:'system',content:system},...messages],oaTools=toOpenAiTools(tools);let spoke=false;
for(let step=0;step<maxSteps;step++){
const r=await fetch(url.replace(/\/$/,'')+'/chat/completions',{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json',accept:'text/event-stream'},body:JSON.stringify({model,messages:msgs,tools:oaTools,tool_choice:'auto',stream:true,max_tokens:maxTokens,temperature:.2})});
if(!r.ok){const t=await r.text().catch(()=>'');throw new Error(r.status===401||r.status===403?'NVIDIA rejected the API key. Check NVIDIA_API_KEY.':r.status===429?'NVIDIA is rate limiting this key (free tier is about 40 requests a minute). Wait a moment and try again.':`The AI service answered ${r.status}. ${t.slice(0,160)}`)}
const calls=[];let text='',first=true;const f=strip(),rd=r.body.getReader(),dec=new TextDecoder();let buf='';
const emit=t=>{if(!t)return;if(first&&spoke)onText('\n\n');first=false;spoke=true;text+=t;onText(t)};
for(;;){const{value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
while((i=buf.indexOf('\n\n'))>=0){const raw=buf.slice(0,i);buf=buf.slice(i+2);for(const line of raw.split('\n')){if(!line.startsWith('data:'))continue;const d=line.slice(5).trim();if(!d||d==='[DONE]')continue;let ev;try{ev=JSON.parse(d)}catch{continue}
if(ev.error)throw new Error(ev.error.message||'The AI service reported an error.');const dl=ev.choices?.[0]?.delta;if(!dl)continue;
if(typeof dl.content==='string'&&dl.content)emit(f.push(dl.content));
for(const tc of dl.tool_calls||[]){const c=calls[tc.index??0]||(calls[tc.index??0]={id:'',name:'',args:''});if(tc.id)c.id=tc.id;if(tc.function?.name)c.name+=tc.function.name;if(tc.function?.arguments)c.args+=tc.function.arguments}}}}
emit(f.flush());
const used=calls.filter(c=>c&&c.name);if(!used.length)return;
used.forEach((c,k)=>{if(!c.id)c.id='call_'+step+'_'+k});
msgs.push({role:'assistant',content:text||null,tool_calls:used.map(c=>({id:c.id,type:'function',function:{name:c.name,arguments:c.args||'{}'}}))});
for(const c of used){onStatus&&onStatus(c.name);let out,inp={};try{inp=c.args?JSON.parse(c.args):{}}catch{out={error:'The tool arguments were not valid JSON.'}}
if(!out)try{out=await runTool(c.name,inp)}catch(e){out={error:String(e.message||e)}}msgs.push({role:'tool',tool_call_id:c.id,content:JSON.stringify(out).slice(0,12000)})}}
throw new Error('The assistant took too many steps. Try a simpler question.')}
