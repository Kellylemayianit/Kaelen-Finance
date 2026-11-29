// Streams one assistant turn from the Anthropic Messages API and runs tools until the model is done.
export async function run({url='https://api.anthropic.com/v1/messages',key,model,system,messages,tools,runTool,onText,onStatus,maxSteps=6,maxTokens=1600}){
const msgs=[...messages];let spoke=false;
for(let step=0;step<maxSteps;step++){
const r=await fetch(url,{method:'POST',headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model,max_tokens:maxTokens,system,messages:msgs,tools,stream:true})});
if(!r.ok){const t=await r.text().catch(()=>'');throw new Error(`The AI service answered ${r.status}. ${t.slice(0,160)}`)}
const blocks=[];let stop=null,first=true;const rd=r.body.getReader(),dec=new TextDecoder();let buf='';
for(;;){const{value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
while((i=buf.indexOf('\n\n'))>=0){const raw=buf.slice(0,i);buf=buf.slice(i+2);const line=raw.split('\n').find(l=>l.startsWith('data:'));if(!line)continue;let ev;try{ev=JSON.parse(line.slice(5))}catch{continue}
if(ev.type==='content_block_start'){const c=ev.content_block;blocks[ev.index]=c.type==='tool_use'?{type:'tool_use',id:c.id,name:c.name,json:''}:{type:'text',text:''}}
else if(ev.type==='content_block_delta'){const b=blocks[ev.index];if(!b)continue;if(ev.delta.type==='text_delta'){if(first&&spoke)onText('\n\n');first=false;spoke=true;b.text+=ev.delta.text;onText(ev.delta.text)}else if(ev.delta.type==='input_json_delta')b.json+=ev.delta.partial_json}
else if(ev.type==='message_delta')stop=ev.delta?.stop_reason;else if(ev.type==='error')throw new Error(ev.error?.message||'The AI service reported an error.')}}
const content=blocks.filter(Boolean).map(b=>b.type==='tool_use'?{type:'tool_use',id:b.id,name:b.name,input:b.json?JSON.parse(b.json):{}}:{type:'text',text:b.text}).filter(b=>b.type!=='text'||b.text);
if(stop!=='tool_use')return;
msgs.push({role:'assistant',content});const results=[];
for(const b of content.filter(x=>x.type==='tool_use')){onStatus&&onStatus(b.name);let out;try{out=await runTool(b.name,b.input)}catch(e){out={error:String(e.message||e)}}results.push({type:'tool_result',tool_use_id:b.id,content:JSON.stringify(out).slice(0,12000)})}
msgs.push({role:'user',content:results})}
throw new Error('The assistant took too many steps. Try a simpler question.')}
