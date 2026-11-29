import {json} from '../http.js';import * as market from './market.js';import {index} from './search.js';import {series,summary} from '../data/prices.js';
const call=async f=>{const r=await f();const b=await r.json();if(!r.ok)throw new Error(b.error||('HTTP '+r.status));return b};
export async function status(req,env){
const t=async(name,used,fn)=>{const s=Date.now();try{return{name,used,ok:true,detail:await fn(),ms:Date.now()-s}}catch(e){return{name,used,ok:false,detail:String(e.message||e).slice(0,200),ms:Date.now()-s}}};
const checks=await Promise.all([
t('Database (D1)','Check-ins, theses, EXY rows',async()=>{const r=await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table'").first();return `${r.n} tables ready`}),
t('DefiLlama: networks and stablecoins','Money flow, Networks, Compare, Home',async()=>{const d=await call(()=>market.flow());return `${d.nets.length} networks, stablecoins $${d.stable.now}B`}),
t('DefiLlama: yields','Yields and stablecoins',async()=>{const d=await call(()=>market.yields());return `${d.items.length} pools`}),
t('CFTC positioning (stored)','Big-trader bets, Dollar and euro, Home',async()=>{const r=await env.DB.prepare('SELECT COUNT(*) AS n, MAX(report_date) AS d FROM cot_snapshots').first();if(!r.n)throw new Error('No rows yet. Press "Sync positioning now" on this page.');return `${r.n} rows, latest report ${r.d}`}),
t('DefiLlama: search index','Search box, Chain and Protocol pages',async()=>{const I=await index();return `${I.protocols.length} protocols, ${I.chains.length} chains`}),
t('Prices: EUR/USD and dollar index (Frankfurter)','Charts and answers about EUR/USD and DXY',async()=>{const a=summary(await series('EURUSD',10)),b=summary(await series('DXY',10));return `EUR/USD ${a.latest}, DXY ${b.latest}, as of ${a.as_of}`}),
t('Prices: BTC, ETH, SOL (DefiLlama coins)','Charts and answers about BTC, ETH, SOL',async()=>{const a=summary(await series('BTC',10));return `BTC/USD ${a.latest}, as of ${a.as_of}`}),
t('AI assistant (Anthropic)','The chat',async()=>{if(!env.ANTHROPIC_API_KEY)throw new Error('ANTHROPIC_API_KEY is not set. Add it as a GitHub secret and redeploy.');return `Key set, model ${env.LLM_MODEL||'claude-sonnet-5-5'}`})]);
const{results}=await env.DB.prepare('SELECT job,ok,detail,at FROM sync_log ORDER BY id DESC LIMIT 5').all();
return json({checks,syncs:results,time:new Date().toISOString()})}