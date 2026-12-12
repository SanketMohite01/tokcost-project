"""
TokCost test runner. Put this file in the backend folder (next to main.py) and run:

    python run_tests.py

It needs a folder called test_inputs with:
    test_inputs/prompts.txt   one test prompt per line (use \\n for a line break inside a prompt)
    test_inputs/files/        your PDF, DOCX, code and image test files

It writes results.csv, which you can open in Excel.
Official Claude counts need ANTHROPIC_API_KEY in .env, the "anthropic" package
(pip install anthropic) and CLAUDE_COUNT_MODEL in .env (the exact Claude model name your
Anthropic account allows). If any of these is missing, those columns stay empty.
"""
import csv
import os
import time
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

import cost_engine
import estimator
from file_parser import extract_text_from_file
from prompt_compressor import compress_prompt
from token_counter import count_tokens_gpt

PROMPTS = Path("test_inputs/prompts.txt")
FILES = Path("test_inputs/files")
OUT = Path("results.csv")

client = None
CLAUDE_MODEL = os.getenv("CLAUDE_COUNT_MODEL", "").strip()
if os.getenv("ANTHROPIC_API_KEY", "").strip() and CLAUDE_MODEL:
    try:
        import anthropic

        client = anthropic.Anthropic()
    except ImportError:
        print("Package 'anthropic' not installed: official Claude counts will be empty.")
else:
    print("ANTHROPIC_API_KEY or CLAUDE_COUNT_MODEL missing: official Claude counts will be empty.")


def official_claude(text):
    """Official Claude token count for a text. Includes a few tokens of message formatting."""
    if client is None or not text or not text.strip():
        return ""
    try:
        r = client.messages.count_tokens(
            model=CLAUDE_MODEL,
            messages=[{"role": "user", "content": text}],
        )
        return r.input_tokens
    except Exception as e:
        print("Claude count failed:", e)
        return ""


HEADER = [
    "id", "type", "name",
    "tc_chatgpt", "tc_claude", "tc_gemini", "official_claude_text",
    "raw_tokens", "compressed_tokens", "saved_percent",
    "task_detected", "recommended",
    "cost_chatgpt", "cost_claude", "cost_gemini",
    "seconds",
]
rows = []


def cost_columns(totals, prompt, file_types):
    a = cost_engine.analyze(totals, prompt, file_types)
    costs = {p["platform"]: p["est_cost_usd"] for p in a["platforms"]}
    return a["task_type"], a["recommended"], costs


# ---- text prompts ----
if PROMPTS.exists():
    for i, line in enumerate(PROMPTS.read_text(encoding="utf-8").splitlines(), 1):
        prompt = line.replace("\\n", "\n").strip()
        if not prompt:
            continue
        t0 = time.perf_counter()
        toks = estimator.count_text(prompt)
        comp = compress_prompt(prompt, count_tokens_gpt)
        task, rec, costs = cost_columns(toks, prompt, [])
        secs = round(time.perf_counter() - t0, 3)
        rows.append([
            f"P{i}", "text", prompt[:40].replace("\n", " "),
            toks["chatgpt"], toks["claude"], toks["gemini"], official_claude(prompt),
            comp["raw_tokens"], comp["compressed_tokens"], comp["percent"],
            task, rec, costs.get("chatgpt"), costs.get("claude"), costs.get("gemini"), secs,
        ])
else:
    print("No test_inputs/prompts.txt found, skipping text prompts.")

# ---- files ----
if FILES.exists():
    for path in sorted(FILES.iterdir()):
        if not path.is_file():
            continue
        data = path.read_bytes()
        t0 = time.perf_counter()
        try:
            res = estimator.count_upload(path.name, data)
        except Exception as e:
            print("Skipped", path.name, "->", e)
            continue
        toks = res["tokens"]
        task, rec, costs = cost_columns(toks, "", [path.suffix.lstrip(".")])
        secs = round(time.perf_counter() - t0, 3)
        official = ""
        if path.suffix.lower() in {".docx", ".txt", ".py", ".java", ".js", ".cpp", ".c", ".html", ".css", ".pdf"}:
            try:
                official = official_claude(extract_text_from_file(str(path)))
            except Exception:
                official = ""
        rows.append([
            f"F{len(rows) + 1}", path.suffix.lstrip(".").lower(), path.name,
            toks["chatgpt"], toks["claude"], toks["gemini"], official,
            "", "", "",
            task, rec, costs.get("chatgpt"), costs.get("claude"), costs.get("gemini"), secs,
        ])
else:
    print("No test_inputs/files folder found, skipping files.")

with OUT.open("w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(HEADER)
    w.writerows(rows)

print(f"Done. {len(rows)} rows written to {OUT}.")
