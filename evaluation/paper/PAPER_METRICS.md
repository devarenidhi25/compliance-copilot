# Research paper — evaluation metrics pack

**Figures:** [`figures/`](figures/) (PNG) · regenerate: `python -m evaluation.paper.generate_figures`  
**FinBERT probe:** `python -m evaluation.paper.finbert_probe` → `figures/finbert_probe_report.json`  
**Recorded baselines:** [`../RESULTS.md`](../RESULTS.md)

> These numbers measure **retrieval quality, citation faithfulness, and offline probes**.  
> They are **not** legal accuracy or a compliance certification.

---

## 1. Models (trained here? / ready-made?)

| ID | Component | Model | Trained in this repo? | Role |
| --- | --- | --- | --- | --- |
| **A (primary GenAI)** | Generation + focus | `qwen3:8b` via Ollama | **No** (local inference) | Draft findings / answers / CAG focus |
| **A′ (retrieval)** | Embeddings | `BAAI/bge-m3` (Sentence Transformers) | **No** (download-only) | Semantic search |
| **A″ (lexical)** | BM25 | `rank_bm25` | N/A | Keyword search |
| **Gate** | Quote validator | Deterministic string match | Rule-based | Anti-hallucination |
| **B (optional)** | FinBERT | `ProsusAI/finbert` | **No** (ready-made) | Auxiliary financial sentiment / risk tone |

**Fine-tuning:** none in the current product. All neural models are **off-the-shelf**.

### Design weightage (for GenAI emphasis in paper figures)

| Layer | Weight |
| --- | ---: |
| GenAI (Ollama) | **0.35** |
| BGE-M3 semantic | 0.25 |
| BM25 | 0.15 |
| Hybrid RRF | 0.10 |
| Citation validator | 0.10 |
| FinBERT auxiliary | **0.05** |

See `figures/02_system_weightage.png`.

---

## 2. Retrieval metrics (LODR gold, k = 6, n = 12)

| Mode | Hit@6 | MRR@6 | Precision@6 | Recall@6 | F1@6 | nDCG@6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| BM25 | 0.833 | 0.750 | 0.375 | 0.646 | 0.445 | 0.824 |
| Semantic (BGE-M3) | **1.000** | **1.000** | **0.625** | **0.896** | **0.712** | **1.375** |
| Hybrid | **1.000** | 0.861 | 0.542 | 0.854 | 0.637 | 1.150 |

Figure: `figures/01_retrieval_modes.png`.

---

## 3. Faithfulness / hallucination

| Metric | Definition | Recorded (mock RAG) |
| --- | --- | ---: |
| **Citation acceptance rate** | accepted / (accepted + rejected) after quote check | **1.0** |
| **Hallucination proxy** | 1 − acceptance (items failing quote match) | **0.0** |
| **Hallucination (Y/N per item)** | Rejected if quote ∉ evidence chunk | Gate rejects → **No** for accepted items |

Figure: `figures/03_hallucination_citation_gate.png`.

Live GenAI runs: measure the same rate from `audit_log` / job `rejected_items`.

---

## 4. Validation suite (schema & citations)

| Metric | Value |
| --- | ---: |
| Cases | 6 |
| Passed | **6** |
| Failed | **0** |

Figure: `figures/07_validation_suite.png`.

---

## 5. Classification (gap labels) — methodology demo

Synthetic gold (n=12) comparing:

- **Model A:** GenAI-style gap labels  
- **Model B:** FinBERT-risk heuristic mapping  

Macro P/R/F1 written to `figures/04_gap_classification_ab.json` and chart `04_gap_classification_ab.png`.

Replace synthetic gold with labeled reg↔policy pairs before claiming real gap F1 in the paper.

---

## 6. Perplexity

| Metric | Status |
| --- | --- |
| **Perplexity** | **Not available** from Ollama chat API (no token log-probs) |
| `EVAL_PERPLEXITY=1` | Reserved; HF held-out path not implemented |

Figure: `figures/06_perplexity_status.png`.  
**Do not invent perplexity numbers** for the paper unless you add a HF causal LM eval path.

---

## 7. Latency / performance (illustrative local CPU)

GenAI draft dominates wall time (tens of seconds to minutes on CPU).  
Figure: `figures/05_latency_profile.png` (illustrative log-scale profile).

Measure live with `generation_seconds` / `focus_seconds` from audit entries.

---

## 8. FinBERT readiness

| Item | Status |
| --- | --- |
| Ready-made model | `ProsusAI/finbert` via Hugging Face Transformers |
| Integrated in product API | **Optional offline probe only** (`evaluation.paper.finbert_probe`) |
| Fine-tuned here | **No** |
| Suggested use | Auxiliary risk tone on snippets; Model B in offline A/B tables |

Run: `python -m evaluation.paper.finbert_probe` → `figures/08_finbert_probe.png`.

**Latest local probe (pretrained, 4 snippets):** tone agreement with expected labels = **0.75** (see `figures/finbert_probe_report.json`).

---

## 9. What to claim vs what not to claim

**Claim:** hybrid RAG + citation gate improves page-level retrieval and blocks unverified quotes on the LODR gold / validation suites.  
**Do not claim:** FinBERT or GenAI “accuracy” of legal interpretation without human-labeled gold and inter-annotator agreement.

---

## 10. Reproduce

```powershell
# Figures from committed baselines
python -m evaluation.paper.generate_figures

# Optional FinBERT download + probe (needs network first time)
python -m evaluation.paper.finbert_probe

# Core offline eval
python -m evaluation.run_validation
python -m evaluation.run_rag

# Retrieval (needs indexed LODR PDF in local corpus)
python -m evaluation.run_retrieval --modes bm25,semantic,hybrid
```
