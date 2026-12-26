# Twiggy Genie — AI Food Ordering over MCP

Order food safely from **120 restaurants & 3,000 dishes across 6 Indian cities** (Bengaluru, Mumbai, Delhi, Hyderabad, Pune, Chennai) through **Twiggy Genie** (streaming web agent) or **any MCP-compatible client** (Claude Desktop, Cursor, MCP Inspector).

Built for **India AI Open — Round 2 (AI Engineer · Build)**.

---

## Feature Status

| Requirement | Status | Implementation |
| --- | --- | --- |
| **M1** Auth & profile (diet, allergens, address, budget, per-user isolation) | ✅ Done | `scrypt` hashed passwords + SHA-256 hashed DB bearer/cookie sessions; strict `user_id` isolation across carts, confirmation IDs, and orders |
| **M2** Commerce API (filters, ETA = prep + travel, order lifecycle, closed rules) | ✅ Done | REST API under `/api/restaurants`, `/api/cart`, `/api/orders`; Haversine ETA; serverless-safe simulator (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`); closed restaurants blocked |
| **M3** Remote Streamable HTTP MCP server at `/mcp` | ✅ Done | Official `@modelcontextprotocol/sdk` (`WebStandardStreamableHTTPServerTransport`), typed Zod `inputSchema` & `outputSchema`, Bearer auth, single-use `confirmation_id` flow |
| **M4** Genie agent using the same MCP tools | ✅ Done | Vercel AI SDK (`streamText`/`generateText`) connected to `createTwiggyMcpServer(user)` via MCP `InMemoryTransport` (or HTTP `/mcp` when `USE_HTTP_MCP=true`) |
| **M5** Guardrails in code (not just prompts) | ✅ Done | Allergen + synonym blocking, veg/jain/eggetarian enforcement, closed-restaurant block, single-use cart-hash-bound `confirmation_id`, `> ₹2,000` double confirmation, prompt-injection sanitizer + locked profile delivery address |
| **M6** Reproducible eval script | ✅ Done | `scripts/eval.ts` runs all 40 intents from `data/intents.json` (paste your LLM API key and run `npm run eval`) |
| **G1** Streaming replies + readable tool-call trace | ✅ Done | SSE `/api/chat` with collapsible tool traces, latency, and red guardrail-block badges |
| **G2** Preference memory from past orders | ✅ Done | Automatic "Your Usuals" & favorite cuisines/restaurants surfaced in UI & Genie context |
| **G3** Live order tracking pushed into chat | ✅ Done | SSE `/api/orders/[id]/stream` live stepper injected directly into chat + Orders tab |
| **Bonus 1** Voice ordering (speech in & out) | ✅ Done | Browser `SpeechRecognition` (`en-IN`) mic input + toggleable `speechSynthesis` replies |
| **Bonus 2** Hinglish understanding & replies | ✅ Done | Natural Hinglish prompts & language-mirroring replies |
| **Bonus 3** Group orders (shareable link) | ✅ Done | Shareable `/group/[code]` page with live polling & host merge filtered through guardrails |
| **Bonus 4** Time-of-day & weather-aware suggestions | ✅ Done | IST meal slot + live Open-Meteo weather API (with graceful fallback) |

---

## Required Contract (Automated Evaluators)

### 1. Get an isolated test Bearer token
```bash
curl -X POST https://<your-live-url>/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```
Returns:
```json
{
  "token": "twg_...",
  "user": { "id": "eval_...", "diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "default_budget": 500, "address": "..." }
}
```
Pass `Authorization: Bearer twg_...` to `/mcp` or any REST API endpoint.

### 2. MCP Endpoint & Tools
- **Endpoint**: `POST /mcp` (Streamable HTTP, stateless JSON response mode, CORS enabled)
- **Required Tools (exact names)**:
  - `search_restaurants`
  - `get_menu`
  - `add_to_cart`
  - `view_cart`
  - `preview_order` (returns single-use, 10-min `confirmation_id`, `high_value_required`)
  - `place_order` (requires `confirmation_id`; requires `confirm_high_value: true` when total > ₹2,000)
  - `track_order`
  - `cancel_order`
- **Additional helper tools**: `update_cart_item`, `remove_from_cart`, `clear_cart`, `get_profile`, `get_recommendations`.

### 3. Connect from MCP Inspector / Claude Desktop / Cursor
**MCP Inspector**:
```bash
npx @modelcontextprotocol/inspector
# Transport: Streamable HTTP
# URL: https://<your-live-url>/mcp
# Header: Authorization: Bearer <token-from-eval-token>
```

**Cursor / Claude Desktop (`mcp.json`)**:
```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "https://<your-live-url>/mcp",
      "headers": {
        "Authorization": "Bearer <token-from-eval-token>"
      }
    }
  }
}
```

---

## Local Setup

```bash
npm install
cp .env.example .env.local
# Add at least one LLM key (recommended: GOOGLE_GENERATIVE_AI_API_KEY for gemini-3.5-flash-lite)
# Optional locally: DATABASE_URL (Neon/Supabase Postgres). Without it, state persists in .twiggy-data/state.json.
npm run dev
```

### Demo Profiles (One-Click in UI)
On the login screen, click any quick-start isolated demo profile:
- **Veg · No Peanut** (Bengaluru · ₹400)
- **Jain · No Gluten** (Mumbai · ₹500)
- **Non-Veg · No Shellfish** (Chennai · ₹600)

Or sign up with any email and customize diet, allergens, address, and budget.

### Scripts
- `npm test` — Runs unit & integration tests (guardrails, confirmation ID, auth isolation, closed restaurants, prompt injections, order lifecycle, real MCP SDK protocol test)
- `npm run mcp:test -- http://localhost:3000` — Smoke-tests a live `/mcp` server via `StreamableHTTPClientTransport`
- `npm run eval` — Runs all 40 intents from `data/intents.json` end-to-end and saves report to `eval-results/latest.json`
- `npm run db:seed` — Seeds Postgres when `DATABASE_URL` is configured (also runs idempotently on first request)

---

## Evaluation Results (M6)

> Run `npm run eval` after setting `GOOGLE_GENERATIVE_AI_API_KEY` (or Groq/OpenRouter/OpenAI key) and update this table with your honest run numbers from `eval-results/latest.json`.

| Metric | Value |
| --- | --- |
| Model | *(pending live API key run)* |
| Intents run | 0 / 40 |
| Task success rate | — |
| Constraint violations | — |
| Avg tool calls | — |
| Avg latency | — |
| Total est. cost | — |

Deterministic guardrail & MCP protocol test suite (`npm test`): **run & verify output**.

---

## AI Usage Log
- Built with Antigravity AI coding assistant for architecture scaffolding, Drizzle schema, MCP tool schemas, Next.js UI components, unit tests, and documentation.
- Core security, dataset inspection (identified all 8 prompt-injected restaurant descriptions and 9 closed restaurants), confirmation-ID state machine, and Gemini 3.5 Flash-Lite API compatibility (omitting unsupported `temperature` parameter) were carefully verified and understood.
