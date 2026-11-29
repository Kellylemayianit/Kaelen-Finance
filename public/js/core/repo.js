import {set} from './store.js';
import {THESIS_SAMPLE} from '../data/sample.js';
const KEY='rd-key',ls=(f,d)=>{try{return f()}catch{return d}};
export const hasKey=()=>ls(()=>!!localStorage.getItem(KEY),false);
export const setKey=k=>ls(()=>localStorage.setItem(KEY,k));
export const clearKey=()=>ls(()=>localStorage.removeItem(KEY));
const hdr=()=>hasKey()?{'x-rd-key':ls(()=>localStorage.getItem(KEY),'')}:{};
const E=(m,f)=>Object.assign(new Error(m),f);
async function call(path,o={}){let r;try{r=await fetch(path,{...o,signal:o.signal||AbortSignal.timeout(25000),headers:{'content-type':'application/json',...hdr(),...o.headers}})}catch(e){throw E('offline',{offline:true})}
if(!(r.headers.get('content-type')||'').includes('json'))throw E('offline',{offline:true});
const b=await r.json().catch(()=>({}));if(r.status===401){set({keyDlg:true});throw E('locked',{locked:true})}if(!r.ok)throw E(b.error||`Request failed (${r.status})`,{});return b}
export async function ping(){try{await call('/api/health');return true}catch{return false}}
export const chats=async()=>{try{return(await call('/api/chats')).items}catch{return[]}};
export const getChat=async id=>{try{return await call('/api/chats/'+id)}catch{return null}};
export const delChat=id=>call('/api/chats/'+id,{method:'DELETE'});
const mapTh=c=>c&&{version:c.version,asset:c.asset,title:c.title,bias:c.bias,windowMin:c.window_min,windowMax:c.window_max,level:c.invalidation||'',startedOn:c.started_on};
export const thesis=async live=>{if(!live)return THESIS_SAMPLE;try{return mapTh((await call('/api/thesis')).current)}catch{return null}};
export async function addThesis(b){const r=await call('/api/thesis',{method:'POST',body:JSON.stringify(b)});return mapTh(r)}
export const addCheckin=b=>call('/api/checkins',{method:'POST',body:JSON.stringify(b)});
export const exy=async()=>(await call('/api/exy')).items;
export const addExy=b=>call('/api/exy',{method:'POST',body:JSON.stringify(b)});
export const removeExy=d=>call('/api/exy/'+d,{method:'DELETE'});
export const status=()=>call('/api/status');
export const syncCot=()=>call('/api/cot/sync',{method:'POST'});
export const series=(asset,days)=>call(`/api/series?asset=${asset}&days=${days}`);
export async function search(q,signal){let r;try{r=await fetch('/api/search?q='+encodeURIComponent(q),{signal})}catch(e){if(e.name==='AbortError')throw e;return null}
if(!(r.headers.get('content-type')||'').includes('json')||!r.ok)return null;return r.json()}
// Streams one chat turn. Server-sent events: chat, text, status, panel, chips, error, done.
export async function stream(body,on,signal){let r;try{r=await fetch('/api/chat',{method:'POST',signal,headers:{'content-type':'application/json',...hdr()},body:JSON.stringify(body)})}catch(e){if(e.name==='AbortError')throw e;throw E('Could not reach the server.',{offline:true})}
if(r.status===401){set({keyDlg:true});throw E('locked',{locked:true})}
if(!(r.headers.get('content-type')||'').includes('event-stream')){const b=await r.json().catch(()=>({}));throw E(b.error||`The server answered ${r.status}.`,{})}
const rd=r.body.getReader(),dec=new TextDecoder();let buf='';
for(;;){const{value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
while((i=buf.indexOf('\n\n'))>=0){const raw=buf.slice(0,i);buf=buf.slice(i+2);const ev=(raw.match(/^event: (.*)$/m)||[])[1],d=(raw.match(/^data: (.*)$/m)||[])[1];if(!ev||d==null)continue;let data;try{data=JSON.parse(d)}catch{continue}on[ev]&&on[ev](data)}}}
