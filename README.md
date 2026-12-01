# Compliance Copilot

**Provenance-aware hybrid retrieval for financial regulatory intelligence**

Compliance Copilot (also referred to as **Comnet** in internal docs) is a local-first application that helps compliance, legal, risk, and audit teams work with **Indian financial regulation** (RBI, SEBI) and **internal policies**. It combines versioned document storage, **hybrid search** (BM25 + dense embeddings), **retrieval-augmented generation (RAG)** with **citation validation**, deterministic version comparison, and an organization-scoped audit trail.

Generated outputs are **review candidates**. The system does **not** certify compliance, determine legal applicability to a specific institution, or replace qualified professional judgment.

| | |
| --- | --- |
| **Demo (when deployed)** | [compliance-copilot-sandy.vercel.app](https://compliance-copilot-sandy.vercel.app) |
| **Repository** | [github.com/devarenidhi25/compliance-copilot](https://github.com/devarenidhi25/compliance-copilot) |

---

## Contents

- [Problem statement](#problem-statement)
- [Capabilities](#capabilities)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Quick start](#quick-start)
- [Authentication](#authentication)
- [Configuration](#configuration)
- [Day-to-day usage](#day-to-day-usage)
- [Indexing and models](#indexing-and-models)
- [Evaluation and research artifacts](#evaluation-and-research-artifacts)
- [Deployment](#deployment)
- [Testing](#testing)
- [Repository layout](#repository-layout)
- [Limitations](#limitations)
- [Further reading](#further-reading)

---

## Problem statement

Regulatory text is spread across lengthy PDF circulars, master directions, amendments, and notifications. Internal controls live in separate policy documents. Analysts routinely need to:

1. Locate **authoritative clauses** that support an interpretation  
2. Identify **what changed** between document versions  
3. Compare **regulation ↔ internal policy** with evidence on both sides  
4. Preserve **provenance** for audit and sign-off  

Fluent language-model summaries alone do not establish source correctness, version applicability, or whether a cited passage supports a claim. Compliance Copilot is built around an **evidence-first** workflow: retrieve, show sources, validate quotes against stored text, surface uncertainty, and keep humans in the loop.

---

## Capabilities

| Area | What you get |
| --- | --- |
| **Library** | Upload searchable PDFs; metadata and content hashes; version families; shared vs organization-private documents |
| **Search** | BM25 lexical search, BGE-M3 semantic vectors (Chroma), hybrid ranking via reciprocal rank fusion (RRF, k = 60) |
| **Ask** | Regulatory Q&A over selected indexed documents; citations resolved to chunk and page |
| **Changes** | Line-aligned deterministic diff between two versions; optional LLM summary of impact |
| **Gaps** | Candidate policy coverage labels with regulatory and internal evidence |
| **Checklists** | Draft action items from validated findings (reviewer-controlled) |
| **Audit** | History of jobs, questions, and outcomes scoped by organization |
| **Ingestion** | Direct PDF import from allowlisted RBI/SEBI hosts; optional bounded crawler (explicit CLI, not at startup) |

**Citation checks** verify that a quote appears in the stored passage sent to the model. They do **not** prove legal correctness or that retrieved excerpts are complete.

**Not in scope today:** OCR, reliable table extraction, continuous regulatory feeds, enterprise identity providers, formal approval workflows, or compliance certification.

---

## Architecture

Two paths keep ingestion inspectable and queries bounded:

```
Official sources / uploads  →  hash + metadata  →  page text (PyMuPDF)
       →  overlapping text chunks  →  BM25 index + Chroma (BGE-M3)

User question  →  hybrid retrieval  →  evidence prompt  →  Ollama (local LLM)
       →  JSON output  →  citation validation  →  optional focus pass (context layer)
       →  reviewer UI
```

| Term | Meaning in this repo |
| --- | --- |
| **RAG** | Retrieve → generate → validate (`backend/app/ai.py`) |
| **CAG (context layer)** | Optional second pass on **verified** statements only (`backend/app/cag.py`, `focus.py`); same Ollama model, not separate weights |

Chunking: **~1,200 characters** per window, **1,000 character** stride, page-scoped. Plain text extraction only—table layout is not preserved structurally.

Deep dive: [`evaluation/ARCHITECTURE.md`](evaluation/ARCHITECTURE.md) · [`docs/SOLUTION_AND_EVALUATION.md`](docs/SOLUTION_AND_EVALUATION.md)

---

## Technology stack

| Layer | Technologies |
| --- | --- |
| API & persistence | Python 3.10+, FastAPI, Uvicorn, SQLAlchemy, SQLite |
| PDF extraction | PyMuPDF |
| Lexical retrieval | `rank-bm25` |
| Dense retrieval | Sentence Transformers **BAAI/bge-m3**, ChromaDB |
| Generation | Ollama (default **`qwen3:8b`**) |
| Web UI | React 19, TypeScript, Vite, PDF.js |
| Quality | pytest (backend), Vitest (frontend) |

Embedding weights are downloaded explicitly (`index_cli download-model`), not during `pip install` or server startup.

---

## Quick start

Commands assume **PowerShell** from the repository root.

### 1. Backend environment

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

### 2. Secrets (local)

```powershell
$env:COPILOT_JWT_SECRET = "replace-with-a-long-random-secret"
```

For API tooling or legacy flows, organization and admin bearer maps remain supported:

```powershell
$env:COPILOT_ORG_TOKENS = '{"example-org":"org-bearer-token"}'
$env:COPILOT_ADMIN_TOKENS = '{"example-org":"admin-bearer-token"}'
```

### 3. Run API + built UI

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

| URL | Purpose |
| --- | --- |
| [http://127.0.0.1:8000](http://127.0.0.1:8000) | Main application |
| [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) | OpenAPI reference |
| [http://127.0.0.1:8000/console](http://127.0.0.1:8000/console) | Developer console |

### 4. Frontend development (optional)

Requires the API on port **8000** (Vite proxies `/api`):

```powershell
Set-Location frontend\app
npm ci
npm run dev       # http://localhost:5173
npm test
npm run build     # refreshes dist/ served by FastAPI
```

### 5. Semantic search and AI answers

```powershell
.\.venv\Scripts\python.exe -m backend.app.index_cli download-model
.\.venv\Scripts\python.exe -m backend.app.index_cli sync
```

Install and start [Ollama](https://ollama.com), then pull the configured chat model:

```powershell
ollama pull qwen3:8b
```

On laptops with **limited RAM**, prefer a smaller model:

```powershell
ollama pull qwen3:4b
$env:OLLAMA_MODEL = "qwen3:4b"
$env:OLLAMA_NUM_CTX = "8192"
$env:AI_CHUNKS_PER_DOCUMENT = "3"
$env:OLLAMA_TIMEOUT = "600"
```

Restart uvicorn after changing environment variables.

---

## Authentication

The web app uses **email signup and login** with **JWT** bearer sessions (`backend/app/auth.py`). Set `COPILOT_JWT_SECRET` in every non-throwaway deployment.

| Mode | When |
| --- | --- |
| **Account auth** | Sign up / sign in in the UI; JWT sent as `Authorization: Bearer …` |
| **Open auth** | `COPILOT_OPEN_AUTH=1` enables permissive demo sign-in (default off on Vercel) |
| **Legacy tokens** | `COPILOT_ORG_TOKENS` / `COPILOT_ADMIN_TOKENS` for org-scoped API access and administrator index operations |

Display **name** and **role** on sign-in are audit labels on requests; they are not a substitute for production identity management.

---

## Configuration

Runtime files live under `data/` (gitignored). Paths can be overridden with environment variables.

| Variable | Default | Purpose |
| --- | --- | --- |
| `COPILOT_JWT_SECRET` | — | JWT signing (required for account auth in production) |
| `COPILOT_OPEN_AUTH` | auto | Demo sign-in when `1` / `true` |
| `COPILOT_ORG_TOKENS` | `{}` | JSON map: organization → user bearer token |
| `COPILOT_ADMIN_TOKENS` | `{}` | JSON map: organization → admin bearer token |
| `COPILOT_DB` | `data/corpus.sqlite3` | SQLite document and evidence store |
| `CHROMA_PATH` | `data/chroma` | Chroma vector index |
| `EMBEDDING_MODEL` | `BAAI/bge-m3` | Hugging Face model id |
| `EMBEDDING_MODEL_PATH` | `data/models/bge-m3` | Local model directory |
| `EMBEDDING_DEVICE` | `cpu` | `cpu` or `cuda` |
| `OLLAMA_URL` | `http://localhost:11434` | Ollama base URL |
| `OLLAMA_MODEL` | `qwen3:8b` | Chat model name |
| `OLLAMA_NUM_CTX` | `16384` | Prompt context budget |
| `OLLAMA_TIMEOUT` | `300` | Generation timeout (seconds) |
| `OLLAMA_THINK` | `false` | Reasoning-mode flag for compatible models |
| `OLLAMA_PROMPT_CHARS` | derived | Character budget for evidence + instructions |
| `AI_CHUNKS_PER_DOCUMENT` | `6` | Max evidence chunks per document (1–20) |
| `AI_FOCUS` | `true` | Optional answer-first context pass on validated text |

Run **one** uvicorn worker while using in-app **Index now**, or stop the server before `index_cli sync` to avoid concurrent Chroma writes.

---

## Day-to-day usage

1. **Library** — Upload regulatory PDFs and internal policies; complete metadata. Wait until status is **indexed** (administrator: **Index now** if pending).  
2. **Ask** — Select indexed documents; ask natural-language questions; open citations and verify on the source page.  
3. **Changes** — Compare two versions in the same family.  
4. **Gaps** — Contrast a regulatory document with internal policy corpora.  
5. **Audit** — Review prior runs and evidence packages.

**Example questions** (when SEBI LODR material is indexed):

- When must a material event be disclosed to the stock exchanges?  
- What must happen when a statutory auditor resigns?  
- Which listed companies must confirm or deny market rumours?

Official-source registry, crawler bounds, and evaluation PDFs: [`datasets/README.md`](datasets/README.md).

Bounded crawler (explicit operator action):

```powershell
.\.venv\Scripts\python.exe -m backend.app.regulatory_ingest
```

Report: `data/ingestion-report.json`.

---

## Indexing and models

| Step | Command or UI |
| --- | --- |
| Download embeddings | `python -m backend.app.index_cli download-model` |
| Sync BM25 + vectors | `python -m backend.app.index_cli sync` |
| Rebuild after model change | `python -m backend.app.index_cli rebuild` |
| In-app | Administrator → **Library** → **Index now** |

BM25-only search works without the embedding model. **Semantic**, **hybrid**, and **AI workflows** require downloaded embeddings, a completed sync, and (for generation) a running Ollama instance.

---

## Evaluation and research artifacts

Offline measurement lives under **`evaluation/`**. Numbers characterize **retrieval and rule-level validation**, not legal accuracy.

| Resource | Description |
| --- | --- |
| [`evaluation/RESULTS.md`](evaluation/RESULTS.md) | Recorded hit/MRR/P/R/F1 and validation batch results |
| [`evaluation/baselines/`](evaluation/baselines/) | Committed JSON reports |
| [`evaluation/paper/`](evaluation/paper/) | Paper figures, `PAPER_METRICS.md`, figure generation scripts |
| [`datasets/eval/lodr_master_circular.json`](datasets/eval/lodr_master_circular.json) | 12-question LODR retrieval gold set |

```powershell
.\.venv\Scripts\python.exe -m evaluation.run_retrieval
.\.venv\Scripts\python.exe -m evaluation.run_validation
.\.venv\Scripts\python.exe -m evaluation.run_rag
.\.venv\Scripts\python.exe -m evaluation.record_baselines --all
.\.venv\Scripts\python.exe -m evaluation.paper.generate_figures
```

CLI equivalent for page metrics:

```powershell
.\.venv\Scripts\python.exe -m backend.app.eval_cli --modes bm25,semantic,hybrid
```

**Recorded LODR pilot (single document, k = 6):** BM25 hit@6 **0.833**; semantic and hybrid hit@6 **1.000** on the archived run—see `RESULTS.md` for full tables and commit references.

---

## Deployment

The repository includes a **Vercel** multi-service layout (`vercel.json`): FastAPI backend and Vite frontend with `/api` rewrites.

Set at minimum on the host:

- `COPILOT_JWT_SECRET`  
- Durable storage strategy for SQLite/Chroma if you move beyond ephemeral demo (not production-ready as shipped)

Generation still depends on an **Ollama** (or compatible) endpoint reachable from the backend via `OLLAMA_URL`. Local development remains the primary path for full RAG with a laptop-hosted model.

---

## Testing

```powershell
$env:PYTEST_DISABLE_PLUGIN_AUTOLOAD = "1"
.\.venv\Scripts\python.exe -m pytest -q
```

```powershell
Set-Location frontend\app
npm test
```

Tests use temporary databases, synthetic documents, deterministic embeddings where applicable, and mocked network/LLM unless noted. Passing tests do not establish real-world legal accuracy or production security.

Manual notes: [`TEST_REPORT.md`](TEST_REPORT.md).

---

## Repository layout

```
backend/app/           API, auth, store, retrieval, AI, index CLI, ingest
frontend/app/          React application (src/) and production build (dist/)
datasets/              Official sources registry, evaluation datasets, bundled PDFs
evaluation/            Harnesses, baselines, paper figures, JSON schemas
docs/                  Solution and evaluation narrative
tests/                 Backend tests and synthetic fixtures
data/                  Local corpus, Chroma, models (generated, not committed)
```

---

## Limitations

- **Prototype** for research and controlled review—not a regulated compliance product.  
- **PDF text only**; scanned documents and complex layouts may degrade recall.  
- **Fixed-size chunks** may split clauses and qualifications.  
- **Retriever scores** are ranking signals, not compliance probabilities.  
- **Jobs** run in-process; in-flight work is lost on restart.  
- **Identity and tenancy** are simplified compared to enterprise requirements.  

Always validate outcomes against official publications and internal policies before operational decisions.

---

## Further reading

| Document | Topic |
| --- | --- |
| [`datasets/README.md`](datasets/README.md) | Import limits, crawler, evaluation data |
| [`evaluation/README.md`](evaluation/README.md) | CLI entrypoints, RAG vs context layer |
| [`evaluation/ARCHITECTURE.md`](evaluation/ARCHITECTURE.md) | Ingestion, chunking, prompt assembly |
| [`docs/SOLUTION_AND_EVALUATION.md`](docs/SOLUTION_AND_EVALUATION.md) | ML stack summary |
| [`evaluation/paper/PAPER_METRICS.md`](evaluation/paper/PAPER_METRICS.md) | Manuscript metrics and figures |

---

## Contributors

Compliance Copilot — Pimpri Chinchwad College of Engineering, Pune, Maharashtra, India.

*Authors: Sonal Gore, Neha Chaudhari, Kalyani Patil, Nidhi Devare (and collaborators as listed in project submissions).*

---

## License

Specify project license in `LICENSE` when adopted for public distribution.