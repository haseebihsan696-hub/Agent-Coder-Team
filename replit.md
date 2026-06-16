# AI Coding Assistant

A multi-agent AI coding assistant that converts natural language requests into complete, downloadable code projects using a LangGraph pipeline of Planner → Architect → Coder agents.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the Express API server (port 8080, proxies to Python agent)
- `python3 -m uvicorn artifacts.api-server.src.agent.server:app --host 0.0.0.0 --port 8001` — run the Python LangGraph agent service
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `GROQ_API_KEY` — Groq API key for LLM access

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite (artifacts/coding-assistant)
- API proxy: Express 5 (artifacts/api-server) — proxies /api/agent/* to Python
- Agent backend: Python FastAPI + LangGraph + langchain-groq (artifacts/api-server/src/agent/)
- LLM: Qwen QwQ-32B via Groq Cloud (free tier)
- Validation: Zod (zod/v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas
- `artifacts/api-server/src/agent/agents.py` — LangGraph multi-agent pipeline (Planner, Architect, Coder)
- `artifacts/api-server/src/agent/server.py` — FastAPI server wrapping the pipeline
- `artifacts/api-server/src/routes/agent.ts` — Express proxy to Python agent
- `artifacts/coding-assistant/src/pages/Home.tsx` — main UI page
- `artifacts/coding-assistant/src/components/AgentPipeline.tsx` — live pipeline status
- `artifacts/coding-assistant/src/components/FileViewer.tsx` — generated file browser

## Architecture decisions

- **Express proxies to Python**: The Node.js API server forwards `/api/agent/*` to a FastAPI Python service on port 8001. This keeps the LangGraph agents in Python while reusing the existing Express/TypeScript infrastructure.
- **In-memory job store**: Jobs are stored in a Python dict keyed by UUID. Suitable for dev; would need Redis for multi-process production.
- **LangGraph streaming**: The graph streams intermediate node updates so the frontend can show step-by-step progress as each agent completes.
- **Qwen QwQ-32B via Groq**: Used for all three agents — good at code generation and reasoning, free tier on Groq.

## Product

Users type a natural language project description and watch three AI agents work in sequence:
1. **Planner** — analyzes the request, creates a project name and high-level plan
2. **Architect** — breaks the plan into specific files to generate
3. **Coder** — writes complete, working code for each file

When complete, users can browse all generated files with syntax highlighting and download the entire project as a ZIP.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- The Python agent service must be running on port 8001 for `/api/agent/*` routes to work
- `http-proxy-middleware` is used in Express to forward requests to the Python FastAPI service
- LangGraph `.stream()` is synchronous so it runs in a background thread via `threading.Thread`
- `<think>...</think>` blocks from Qwen's reasoning mode are stripped from all LLM responses before parsing
- Always run codegen after OpenAPI spec changes: `pnpm --filter @workspace/api-spec run codegen`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
