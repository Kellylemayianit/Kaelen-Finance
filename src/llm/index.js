import {run as runAnthropic} from './anthropic.js';import {run as runOpenAi} from './openai.js';
// Picks the AI provider from the Worker settings. LLM_PROVIDER can force "nvidia" or "anthropic"; otherwise whichever key exists is used (NVIDIA first).
export function selectLlm(env){const want=(env.LLM_PROVIDER||'').toLowerCase();
const nv=env.NVIDIA_API_KEY&&(want===''||want==='nvidia'||want==='auto'),an=env.ANTHROPIC_API_KEY&&(want===''||want==='anthropic'||want==='auto'||!env.NVIDIA_API_KEY);
if(nv)return{name:'nvidia',model:env.NVIDIA_MODEL||'nvidia/nemotron-3-super-120b-a12b',key:env.NVIDIA_API_KEY,url:env.NVIDIA_URL||'https://integrate.api.nvidia.com/v1',run:runOpenAi};
if(an)return{name:'anthropic',model:env.ANTHROPIC_MODEL||env.LLM_MODEL||'claude-sonnet-5-5',key:env.ANTHROPIC_API_KEY,url:env.ANTHROPIC_URL||undefined,run:runAnthropic};
return null}
export const describeLlm=env=>{const l=selectLlm(env);return l?{ready:true,provider:l.name,model:l.model}:{ready:false}};
