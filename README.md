# Agentic Starter (Groq / Gemini / Mock)

Production-ready minimal agentic web app built with Next.js (App Router). It includes:

- LLM providers: Groq, Gemini, and a no-key Mock
- Simple multi-step orchestration (Planner → Coder → Critic → Finalizer)
- Optional web search via Serper (mocked if no key)
- Deploy-ready for Vercel

## Quick Start

### 1) Install

```bash
npm install
```

### 2) Run Dev

```bash
npm run dev
```

Open http://localhost:3000

### 3) (Optional) Add Keys

Create `.env.local` or pass keys in the UI inputs (stored in your browser only):

```bash
# .env.local
GROQ_API_KEY=...
GEMINI_API_KEY=...
SERPER_API_KEY=...
```

Without keys, the app still works using mock providers.

## Build

```bash
npm run build
```

## Deploy (Vercel)

Make sure your Vercel auth is configured via token. Then:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-c828c00c
```

After deployment, verify:

```bash
curl https://agentic-c828c00c.vercel.app
```

## Endpoints

- `POST /api/llm` → Unified LLM interface
- `POST /api/search` → Serper search (mocked if no key)
- `POST /api/agent` → Multi-step orchestrator

## Notes

- Runs on the Edge runtime for fast cold starts.
- Client UI allows selecting provider and models, entering API keys, and running an agent plan.
- This is a minimal foundation; extend with memory, tools, or vector search as needed.
