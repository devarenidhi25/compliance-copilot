"""Optional FinBERT auxiliary probe for research / GenAI weightage papers.

FinBERT (ProsusAI/finbert) is a **ready-made** financial-domain BERT classifier
(sentiment: positive / negative / neutral). It is **not fine-tuned** in this
repository. It does **not** replace BGE-M3 retrieval or Ollama generation.

Role in Compliance Copilot (proposed Model B / auxiliary):
  - Score risk polarity of retrieved regulatory snippets
  - Compare against GenAI gap labels (Model A) in offline evaluation
  - Document GenAI as the primary generator (~35% design weight) with FinBERT
    as a small auxiliary signal (~5%)

Usage:
  python -m evaluation.paper.finbert_probe
  python -m evaluation.paper.finbert_probe --download-only

Requires: transformers, torch (already common with sentence-transformers).
First run downloads ProsusAI/finbert from Hugging Face (~400MB).
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent / 'figures'
OUT.mkdir(parents=True, exist_ok=True)

FINBERT_ID = 'ProsusAI/finbert'

# Short regulatory / policy snippets for offline demo (public wording style).
DEMO_SNIPPETS = [
    {
        'id': 'disclosure-timeline',
        'text': 'The listed entity shall disclose material events to the stock exchange within thirty minutes of the board meeting.',
        'expected_tone': 'neutral',
    },
    {
        'id': 'penalty-risk',
        'text': 'Non-compliance with continuous disclosure obligations may attract regulatory action and monetary penalties.',
        'expected_tone': 'negative',
    },
    {
        'id': 'control-strength',
        'text': 'The organization maintains strong KYC controls and timely customer due diligence before account opening.',
        'expected_tone': 'positive',
    },
    {
        'id': 'gap-signal',
        'text': 'Material developments shall be reported to compliance within one business day, without specifying exchange timelines.',
        'expected_tone': 'negative',
    },
]


def load_pipeline(model_id: str = FINBERT_ID):
    from transformers import AutoModelForSequenceClassification, AutoTokenizer, pipeline

    tokenizer = AutoTokenizer.from_pretrained(model_id)
    model = AutoModelForSequenceClassification.from_pretrained(model_id)
    return pipeline('sentiment-analysis', model=model, tokenizer=tokenizer)


def score_snippets(pipe, snippets=None):
    snippets = snippets or DEMO_SNIPPETS
    rows = []
    for item in snippets:
        out = pipe(item['text'][:512])[0]
        rows.append({
            **item,
            'finbert_label': out['label'].lower(),
            'finbert_score': round(float(out['score']), 4),
            'tone_match': out['label'].lower() == item['expected_tone'],
        })
    return rows


def summary(rows):
    n = len(rows) or 1
    matches = sum(1 for r in rows if r['tone_match'])
    return {
        'model': FINBERT_ID,
        'trained_in_this_repo': False,
        'fine_tuned': False,
        'role': 'auxiliary_risk_sentiment',
        'primary_generator': 'Ollama GenAI (qwen3:8b) + citation validation',
        'embedding_model': 'BAAI/bge-m3',
        'n_snippets': len(rows),
        'tone_agreement_with_expected': round(matches / n, 3),
        'design_weight_in_system': 0.05,
        'genai_design_weight': 0.35,
        'rows': rows,
    }


def main():
    parser = argparse.ArgumentParser(description='Run FinBERT auxiliary probe')
    parser.add_argument('--download-only', action='store_true')
    parser.add_argument('--model', default=FINBERT_ID)
    args = parser.parse_args()

    print(f'Loading {args.model} (pretrained; not trained here)…')
    pipe = load_pipeline(args.model)
    if args.download_only:
        print('Download complete.')
        return

    rows = score_snippets(pipe)
    report = summary(rows)
    path = OUT / 'finbert_probe_report.json'
    path.write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps({k: v for k, v in report.items() if k != 'rows'}, indent=2))
    print(f'Wrote {path}')

    # Quick bar chart of FinBERT scores
    try:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt

        labels = [r['id'] for r in rows]
        scores = [r['finbert_score'] for r in rows]
        colors = ['#15803d' if r['finbert_label'] == 'positive' else '#b91c1c' if r['finbert_label'] == 'negative' else '#64748b' for r in rows]
        fig, ax = plt.subplots(figsize=(8, 4))
        ax.bar(labels, scores, color=colors)
        ax.set_ylim(0, 1.05)
        ax.set_ylabel('FinBERT confidence')
        ax.set_title('FinBERT auxiliary sentiment on regulatory snippets (pretrained)')
        fig.autofmt_xdate(rotation=20)
        fig.tight_layout()
        fig_path = OUT / '08_finbert_probe.png'
        fig.savefig(fig_path, dpi=160)
        plt.close(fig)
        print(f'Wrote {fig_path}')
    except Exception as exc:
        print(f'Figure skipped: {exc}')


if __name__ == '__main__':
    main()
