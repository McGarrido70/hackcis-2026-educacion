# NextYou

NextYou is a Spanish-language career guidance RPG for secondary-school students. Players create a character, meet Professor Nova, explore initial career suggestions, or open any of the 40 original professional stories directly from the catalog.

## Local development

Use Node.js 24 and PowerShell. From the project folder run:

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

Vite prints the local URL. The regular RPG flow works locally. The local Vite server also runs the Nova API. An authorized operator may put server variables in .env.local; restart npm.cmd run dev after editing that file. Vite preview also serves the API locally after a build. A static host serving only dist/ must supply its own Nova function. The repository has no lint script.

## Official catalog and recommendations

The two Manantial CSVs under `src/orientador/data` are the original data source. They match the supplied copies byte for byte. Automated tests verify 40 unique careers, 10 fictional profiles and 40 independent story mappings. The local recommendation engine compares interests, strengths, work activities, subjects and aspirations against all catalog entries. It displays three suggestions only when there are at least three supported matches. Reference costs and requirements are displayed from the catalog. An affinity ranking is educational and does not measure psychological aptitude.

## Server-side fictional demonstration

`POST /api/nova` accepts only an official fictional profile ID and an authorized demo token. The server loads the profile and careers, strips avatar fields, and uses GPT-OSS 120B for adaptive questions and three Spanish recommendations. It validates the identifiers, deduplicates concurrent calls for the same profile, applies a per-instance rate limit and reports provider token totals. The browser never receives the Groq API key. The normal student flow sends neither student text nor audio. For a public service, replace the per-instance limiter with a shared rate-limit store.

Set `GROQ_API_KEY` and a private `GROQ_DEMO_TOKEN` (at least 16 characters) for the authorized fictional demo. The only configured model is `openai/gpt-oss-120b`. The normal flow asks for a nickname, opens the local text conversation, and offers the character editor before entering a story. The public AI integration remains disabled pending provider approval for the intended audience. The server adapter in `server/nova-provider.js` is the integration point for a future approved provider.

## Avatar and saves

Chico and Chica share a layered avatar renderer between the editor and the existing Phaser world. The editor offers hairstyles, skin color, dresses and other outfits, footwear and accessories. The profile appearance is applied when launching a professional story. Compatible older saves are still read from their original storage slots. Story progress remains independent. The pause menu supports foreground checkpoints, manual saving, and returning to the last saved checkpoint on exit. Browser saves are local to this device and can disappear when site data is cleared.

## Deployment and assets

Run the production build locally before requesting a Vercel deployment. Vercel uses the Vite output and the function settings in `vercel.json`. Public fonts are Press Start 2P, Pixelify Sans and VT323, with license files under `public/licenses`. The existing pixel art and story assets remain in the repository. The build continues to emit a warning about the shared Phaser chunk.

## Verification limits

Live Groq requests, token and latency measurements for all ten profiles, Vercel runtime and the requested desktop/mobile browser matrix are pending. Live adaptive dialogue are pending an authorized test.
## Adaptive Nova demo and evaluation

An authorized adult team member configures `GROQ_API_KEY` only in the server environment, sets a private random `GROQ_DEMO_TOKEN` (at least 16 characters), and uses an authorized Vercel development or preview runtime. Open Modo demostración from the title screen and select P01–P10. This opens the conversation immediately. Enter the authorized demo token and start the interview. Use Escuchar pregunta if the browser blocks automatic playback. The fixed provider model is `openai/gpt-oss-120b`. The Groq key is never entered in the browser. Consult the [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement) and [data controls](https://trust.groq.com/faq) before enabling external requests.

The model proposes follow-up questions. Each confirmed answer is read from the official fictional record, validated by type and checkpointed in signed, compact session state. Skipped fields stay separate. Optional fields absent from the CSV remain unknown. The interview sends no unrestricted text or real student profiles. The final step evaluates all 40 careers, validates exact catalog evidence and rejects duplicate or unknown IDs. The analysis includes the profile evidence, official catalog evidence, suggested skills and an independent affordability comparison.

For a live ten-profile run, an authorized adult sets `NOVA_EVAL_URL` to the preview or loopback URL ending in `/api/nova`, sets the same demo token in their shell, and runs `npm.cmd run evaluate:nova`. The JSON-lines report includes profile ID, variables considered, recommendation explanations and evidence, provider-reported tokens, server latency, client elapsed time and errors. Treat these measurements as observed results for that run. The offline suite uses intercepted provider responses and does not estimate production token use or verify semantic quality.


## Cloudflare Workers AI

Nova defaults to Cloudflare Workers AI for the authorized fictional demo. Configure the following in .env.local for Vite, or as server-side variables on Vercel. Restart Vite after changes.

- NOVA_PROVIDER=cloudflare
- CLOUDFLARE_ACCOUNT_ID (32 hexadecimal characters)
- CLOUDFLARE_API_TOKEN (restrict to Workers AI inference on the selected account)
- NOVA_DEMO_TOKEN (private, at least 16 characters, separate from the provider token)
- NOVA_EVAL_URL (the approved /api/nova URL, for the command-line evaluation only)

Select a fictional profile under Modo demostración and enter the demo token. Players need no provider account. The public student interview stays in guided mode, with student data kept local. Authorization to process real student data and any age, guardian consent, notice, retention and jurisdictional requirements must be confirmed before public cloud activation. This implementation accepts only official fictional records and reveal/skip actions. Cloudflare's no-training commitment does not imply zero retention. The request uses Workers AI directly, without AI Gateway logging.

The selected model is @cf/meta/llama-3.3-70b-instruct-fp8-fast, governed by the Meta Llama 3.3 Community License and acceptable use policy. The lower-cost Llama 3.2 1B was excluded because Cloudflare lists it as deprecated. Cloudflare documents 10,000 free neurons per day per account, resetting at 00:00 UTC. At the published rates for the selected model, 1,000 input plus 100 output tokens are about 47.1 neurons, or USD 0.0005183 at paid marginal rates. Actual usage varies. The server caps output tokens and concurrency, rate-limits requests per instance, and reserves an estimated daily neuron budget per instance. Use a dedicated Workers Free account to enforce the provider ceiling. A distributed quota would require a shared atomic store.

The adapter reads upstream SSE but validates the complete answer before releasing it as browser SSE. The browser never receives unchecked upstream tokens. Provider latency and time to first displayed text are different metrics. Run npm.cmd run evaluate:nova from a shell configured with NOVA_EVAL_URL and NOVA_DEMO_TOKEN to evaluate the ten official fictional profiles. Provider credentials are required for live results.

- Cloudflare pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare data handling: https://developers.cloudflare.com/workers-ai/platform/data-usage/
- Cloudflare privacy policy: https://www.cloudflare.com/privacypolicy/
- Cloudflare terms: https://www.cloudflare.com/terms/
- Meta license: https://github.com/meta-llama/llama-models/blob/main/models/llama3_3/LICENSE
- Meta acceptable use policy: https://github.com/meta-llama/llama-models/blob/main/models/llama3_3/USE_POLICY.md

Built with Llama

## Rumbo vocational guide

The public flow restores the NextYou questionnaire. Rumbo's synonym expansion is adapted from the MIT-licensed rumbo-agent branch at commit 30bba551. NextYou evaluates the official CSV and displays affordability separately from ranking. The Worker source did not list a deployed endpoint. Configure RUMBO_WORKER_URL with the HTTPS /api/chat URL approved by the Worker owner, and NOVA_DEMO_TOKEN for access to fictional testing. Set RUMBO_WORKER_TOKEN only if the owner provides a service token. These settings belong on the server. The proxy preserves upstream origin and access controls and only accepts replies labeled workers-ai. The expected Worker model is @cf/meta/llama-3.3-70b-instruct-fp8-fast. The UI labels deterministic answers and does not send public questionnaire responses to the Worker.

Upstream MIT notice: public/licenses/rumbo.txt.

### Deploy NextYou and Rumbo together

Source: McGarrido70/hackcis-2026-educacion, rumbo-agent branch, commit 30bba551. The branch originally named andree-cloudflare-agent was unavailable. NextYou reuses the MIT-licensed soul, catalog guardrails and security rules. The native Worker builds the recommended paths from the official CSVs and NextYou's Rumbo-derived scorer. Project license notices are in public/licenses/rumbo.txt.

For the authorized administrator: run npm.cmd ci and npm.cmd run build. With the approved Cloudflare account selected in Wrangler, create the Worker secret via npx.cmd wrangler secret put NOVA_DEMO_TOKEN (choose a strong private token), then use npx.cmd wrangler deploy when authorized. The existing frontend is served from dist/ by the same Worker. The browser calls /api/rumbo on that origin, and the Worker calls its AI binding. No external Rumbo URL or inference API key is needed in this topology. GET /api/health reports the binding, model and catalog count. A healthy binding does not test live inference. If keeping Vercel as frontend, optionally configure RUMBO_WORKER_URL with the new owned Worker HTTPS /api/chat address and RUMBO_WORKER_TOKEN with that Worker's demo secret. The Vercel-side NOVA_DEMO_TOKEN authenticates the browser to Vercel.

Public questionnaire responses and chat history remain on-device. Only the authorized fictional demo has online inference. The Worker loads the fictional profile itself, using its ID rather than trusting browser-supplied personal or career data. Its compact context includes the prior topic, approved profile variables and three verified choices. Rumbo's local opening explanation appears immediately. Activate the online demo with the authorized token for a model-generated explanation. The Worker has no logging enabled in Wrangler, checks same-origin when an Origin is present, and requires the demo token for all model calls. Before public student access, the team must approve age eligibility, guardian consent where applicable, disclosures, retention and escalation procedures, and verify Cloudflare terms and the model license.

Cloudflare data policy: https://developers.cloudflare.com/workers-ai/platform/data-usage/
Cloudflare terms: https://www.cloudflare.com/terms/
Cloudflare privacy policy: https://www.cloudflare.com/privacypolicy/

For private team access without a browser token, an authorized administrator must protect the deployment and preview URLs using Cloudflare Access, allow only teammate emails, and configure Worker variables RUMBO_ACCESS_TEAM (team hostname without scheme) and RUMBO_ACCESS_AUD (Access application audience). The Worker validates the signed Access assertion before allowing the fictional demo. The optional server-to-server token remains available for the Vercel proxy. Do not share the deployment URL until the Access policy has been tested.
