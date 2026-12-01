# Research desk (chat-first)
An AI chat for your market research, on Cloudflare. A Worker serves the site and the API, a D1 database keeps your chats, theses, check-ins and CFTC positioning, and a language model answers using your own data through tools. Everything deploys from GitHub Actions. No local terminal.

## Secrets to add in GitHub (Settings, Secrets and variables, Actions)
- `CLOUDFLARE_API_TOKEN`: "Edit Cloudflare Workers" template plus Account, D1, Edit
- `CLOUDFLARE_ACCOUNT_ID`
- `WRITE_KEY`: a long passphrase you invent. The site asks for it on first visit.
- `NVIDIA_API_KEY`: the `nvapi-...` key from build.nvidia.com. This is the default chat model provider.
- `ANTHROPIC_API_KEY` (optional): use Claude instead, or as a second option.

Which model answers is set in `wrangler.jsonc`: `LLM_PROVIDER` (`nvidia` or `anthropic`), `NVIDIA_MODEL`, `ANTHROPIC_MODEL`. If the provider is left empty the Worker uses whichever key exists, NVIDIA first. The model name shows next to the send button, and Data status checks the key and that the model exists in your NVIDIA catalog.

NVIDIA note: the free build.nvidia.com endpoints are for prototyping and testing, with a rate limit of roughly 40 requests a minute per key (each tool lookup in an answer counts as a request). Using them in production needs an NVIDIA AI Enterprise licence, so check their terms before relying on this for anything beyond your own research.

Upload the project files to the repo root, commit to `main`, and watch the Actions tab. The pipeline runs a syntax check and the backend tests, applies the D1 migrations, deploys, sets the secrets, smoke tests, then runs a first CFTC sync.

## How the chat works
- You type a question. The Worker sends it to the model with a set of tools: prices (EUR/USD, calculated DXY, BTC, ETH, SOL), CFTC positioning, your thesis and check-ins, DefiLlama chains and protocols, and two display tools.
- Numbers come from tools, never from the model's memory. Charts and tables open in the side panel only when you ask to see something.
- FX | Crypto in the header sets the context. FX: the dollar, the euro, EUR/USD, and BTC, ETH, SOL as USD pairs, plus CFTC positioning. Crypto: chains, protocols, stablecoins, yields.
- Tools menu (the + in the composer): compare, add a check-in, write a thesis, type in EXY positions.
- Account menu: theme (Harbor, Ledger, Dusk, match device, or load your own JSON file), Data status, lock this browser.
- Data status checks every source and the AI key. Use it first when something looks off.

## Limits
Answers are capped at 1,600 tokens and 6 tool rounds. Reasoning models that print their thinking are filtered so only the answer reaches the screen. Model quality varies: test any new model with a few questions where you know the answer, and watch for invented numbers.

## Data
- Crypto prices: DefiLlama coins API. EUR/USD and the dollar index: ECB reference rates via Frankfurter, once per working day, not live. The dollar index is calculated from the public formula and can differ slightly from the ICE value.
- Positioning: CFTC Traders in Financial Futures, leveraged funds, net = long minus short. Markets: US dollar index (098662), Euro FX (099741). EXY is typed in by you.
- Crypto data: DefiLlama chains, protocols, stablecoins, yields.

## Layout
- `public/` the site (vanilla JS modules, no build step)
- `src/` the Worker: `routes/` API, `llm/` Claude streaming and tools, `data/` prices
- `migrations/` D1 schema. Add `000N_name.sql` for changes. Never edit an applied file
- `test/run.mjs` backend tests: `node --experimental-sqlite test/run.mjs`

To lock the whole site, put Cloudflare Access in front of the Worker.
