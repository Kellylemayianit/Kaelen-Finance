import {h,icon} from '../core/dom.js';import {md} from '../core/md.js';import {SUGGEST,greeting} from '../data/sample.js';
export function renderMessages(root,chat,mode,{ask,openPanel,retry}){const col=h('div',{class:'col'});
if(!chat.msgs.length&&!chat.err){root.replaceChildren(h('div',{class:'col'},h('div',{class:'hero'},h('h1',{},greeting()),h('div',{class:'mu',style:'font-size:14px'},mode==='crypto'?'Ask about chains, protocols, stablecoins and yields.':'Ask about the dollar, the euro, or BTC, ETH and SOL as USD pairs.'),h('div',{class:'sug'},...SUGGEST[mode].map(([i,t])=>h('button',{onclick:()=>ask(t)},icon(i),h('span',{},t)))))));return}
chat.msgs.forEach((m,i)=>{if(m.role==='user'){col.append(h('div',{class:'u'},m.text));return}
const last=i===chat.msgs.length-1;col.append(h('div',{class:'a'},m.text?md(m.text):null,
last&&chat.busy?h('div',{class:'stat'},h('span',{class:'dots','aria-hidden':'true'},h('i'),h('i'),h('i')),chat.status||(m.text?'':'Thinking…')):null,
...(m.panels||[]).map(p=>h('button',{class:'opened',onclick:()=>openPanel(p)},icon('panel',16),'Open in panel: '+p.title)),
last&&!chat.busy&&m.chips&&m.chips.length?h('div',{class:'acts'},...m.chips.map(c=>h('button',{class:'act',onclick:()=>ask(c)},c))):null))});
if(chat.err)col.append(h('div',{class:'err',role:'alert'},h('span',{},chat.err),chat.last&&!chat.busy?h('button',{class:'act',onclick:retry},'Try again'):null));
root.replaceChildren(col)}
