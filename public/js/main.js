import {SPRITE} from './core/dom.js';import {state,set,subscribe} from './core/store.js';import {onRoute,parse} from './core/router.js';import {init,load} from './core/themes.js';import * as repo from './core/repo.js';
import {chat,onChange,ask,newChat,openChat,stop,retry,refreshChats} from './chat.js';
import {renderSidebar} from './components/Sidebar.js';import {renderHeader} from './components/Header.js';import {renderMessages} from './components/Messages.js';import {mountComposer,updateComposer,setComposer} from './components/Composer.js';import {renderPanel} from './components/Panel.js';import {initMenus,renderMenu} from './components/Menus.js';import {mountPalette} from './components/SearchPalette.js';import {mountCheckin,mountThesis,mountKey,mountExy,mountStatus} from './components/Dialogs.js';import {toast} from './components/Toast.js';
const $=id=>document.getElementById(id);
const lastPanel=()=>{for(let i=chat.msgs.length-1;i>=0;i--){const p=chat.msgs[i].panels;if(p&&p.length)return p.at(-1)}return null};
const H={ask,retry,openPanel:p=>set({panel:p}),open:id=>{location.hash='#/c/'+id},newChat,del:async id=>{try{await repo.delChat(id);if(chat.id===id)newChat();await refreshChats()}catch(e){toast(e.message)}},rerender:()=>renderChrome(),compose:setComposer};
let shownPanel,key='',snap='';
function renderChrome(){renderSidebar($('sbh'),chat,H);renderHeader($('hdh'),chat,lastPanel);updateComposer(state.live,state.mode,state.ai);$('shell').classList.toggle('open',state.drawer);if(state.panel!==shownPanel){shownPanel=state.panel;renderPanel($('rph'),state.panel)}renderMenu()}
function renderChat(){const el=$('chatlog'),near=el.scrollHeight-el.scrollTop-el.clientHeight<160,last=chat.msgs.at(-1);renderMessages(el,chat,state.mode,H);if(near||(chat.busy&&last&&!last.text))el.scrollTop=el.scrollHeight}
async function sync(){const k=state.theme+JSON.stringify(state.custom);if(k===key)return;key=k;try{await load(state.theme,state.custom)}catch{set({theme:'harbor'})}}
async function loadAll(){set({chats:await repo.chats()});set({thesis:await repo.thesis(state.live)})}
(async()=>{await init();document.body.insertAdjacentHTML('afterbegin',SPRITE);await sync();{const hl=await repo.ping();set({live:!!hl,ai:hl&&hl.ai||null})}
mountComposer($('cwh'),{ask,stop,busy:()=>chat.busy});initMenus(H);mountPalette(H);mountCheckin();mountThesis();mountKey();mountExy();mountStatus();
const sp=$('splash'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(sessionStorage.getItem('rd:s')||calm)sp.remove();else{sessionStorage.setItem('rd:s','1');setTimeout(()=>sp.classList.add('out'),1000);setTimeout(()=>sp.remove(),1600)}
subscribe(async()=>{await sync();renderChrome();renderChat()});
onChange(()=>{const s=[chat.busy,chat.id,chat.msgs.length,chat.err].join('|');if(s!==snap){snap=s;renderChrome()}renderChat()});
addEventListener('rd:refresh',()=>state.live&&loadAll());addEventListener('rd:reload',async()=>{await loadAll();const r=parse();if(r.id){chat.id=null;openChat(r.id)}else newChat()});
$('scrim').addEventListener('click',()=>set({drawer:false}));addEventListener('keydown',e=>{if(e.key==='Escape'&&state.drawer)set({drawer:false})});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(state.theme==='auto'){key='';sync()}});
if(state.live&&!repo.hasKey())set({keyDlg:true});else await loadAll();
onRoute(r=>r.id?openChat(r.id):newChat());renderChrome();renderChat()})();
