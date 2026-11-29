import {state,set} from './core/store.js';import * as repo from './core/repo.js';import {demoStream} from './core/demo.js';import {toast} from './components/Toast.js';
export const chat={id:null,msgs:[],busy:false,status:'',err:'',ctl:null,last:''};
let notify=()=>{};export const onChange=f=>{notify=f};
export const refreshChats=async()=>{if(state.live)set({chats:await repo.chats()})};
export function stop(){chat.ctl?.abort()}
export function newChat(){stop();Object.assign(chat,{id:null,msgs:[],busy:false,status:'',err:'',ctl:null});set({panel:null,drawer:false});if(location.hash!==''&&location.hash!=='#/')history.replaceState(null,'','#/');notify()}
export async function openChat(id){if(chat.id===id&&chat.msgs.length)return;stop();const c=await repo.getChat(id);if(!c){toast('That chat could not be opened');return newChat()}Object.assign(chat,{id:c.id,msgs:c.messages,busy:false,status:'',err:'',ctl:null});set({panel:null,mode:c.mode,drawer:false});notify()}
export async function ask(text){text=String(text||'').trim();if(!text||chat.busy)return;chat.err='';chat.last=text;chat.msgs.push({role:'user',text});const a={role:'assistant',text:'',panels:[],chips:[]};chat.msgs.push(a);chat.busy=true;chat.status='';chat.ctl=new AbortController();notify();
const on={chat:d=>{chat.id=d.id;history.replaceState(null,'','#/c/'+d.id)},text:d=>{a.text+=d.t;chat.status='';notify()},status:d=>{chat.status=d.label;notify()},panel:d=>{a.panels.push(d);set({panel:d});notify()},chips:d=>{a.chips=d.labels;notify()},error:d=>{chat.err=d.message;notify()},done:()=>{}};
try{if(state.live)await repo.stream({text,mode:state.mode,chat_id:chat.id},on,chat.ctl.signal);else await demoStream(text,state.mode,on,chat.ctl.signal)}
catch(e){if(e.name!=='AbortError'){if(e.locked)chat.err='Enter your key to use the chat.';else chat.err=e.message||'Something went wrong.'}}
chat.busy=false;chat.status='';chat.ctl=null;if(!a.text&&!a.panels.length){const k=chat.msgs.indexOf(a);if(k>=0)chat.msgs.splice(k,1)}notify();refreshChats()}
export function retry(){if(chat.busy||!chat.last)return;if(chat.msgs.at(-1)?.role==='user')chat.msgs.pop();chat.err='';notify();ask(chat.last)}
