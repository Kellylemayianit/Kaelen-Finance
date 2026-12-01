import {run} from './openai.js';
// The chat uses one provider: NVIDIA's hosted models at build.nvidia.com. The key is the Worker secret NVIDIA_API_KEY; the model is NVIDIA_MODEL in wrangler.jsonc.
export const selectLlm=env=>env.NVIDIA_API_KEY?{name:'nvidia',model:env.NVIDIA_MODEL||'nvidia/nemotron-3-super-120b-a12b',key:env.NVIDIA_API_KEY,url:env.NVIDIA_URL||'https://integrate.api.nvidia.com/v1',run}:null;
export const describeLlm=env=>{const l=selectLlm(env);return l?{ready:true,provider:l.name,model:l.model}:{ready:false}};
export const NO_KEY='NVIDIA_API_KEY is not set on the Worker. Add it as a GitHub secret named exactly NVIDIA_API_KEY and check that .github/workflows/deploy.yml has the "Set the NVIDIA_API_KEY secret" step, or add it in Cloudflare under Workers, research-desk, Settings, Variables and Secrets (type Secret). Then redeploy.';
