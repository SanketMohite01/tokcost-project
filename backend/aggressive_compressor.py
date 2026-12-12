"""Aggressive mode: ask Gemini to rewrite the prompt, then verify nothing important was lost."""
import logging
import os
import re
from collections import Counter

import google.generativeai as genai

from prompt_compressor import CODE_FENCE, NUMBER, compress_prompt

logger = logging.getLogger("tokcost.aggressive")

MAX_PROMPT_CHARS = 12000
REWRITE_MODEL = os.getenv("GEMINI_REWRITE_MODEL", os.getenv("GEMINI_MODEL", "gemini-2.0-flash"))

INSTRUCTION = (
    "Rewrite the user's prompt below so it uses as few tokens as possible while keeping "
    "exactly the same request. Rules: keep every number, unit, name, file name, and "
    "technical term unchanged; copy any ``` code blocks exactly; do not answer the prompt; "
    "do not add anything new. Return only the rewritten prompt.\n\n---\n"
)

KEY_TERM = re.compile(r"\b(?:[A-Z][A-Za-z0-9_]{2,}|[a-z]+[A-Z_][A-Za-z0-9_]*|[\w-]+\.\w{1,5})\b")


def _key_terms(text):
    plain = CODE_FENCE.sub(" ", text)
    words = KEY_TERM.findall(plain)
    first = re.findall(r"(?:^|[.!?]\s+)([A-Z][a-z]+)", plain)
    for w in first:
        if w in words:
            words.remove(w)
    return set(words)


def _check(original, rewritten):
    problems = []
    need = Counter(NUMBER.findall(original))
    have = Counter(NUMBER.findall(rewritten))
    if any(have[k] < v for k, v in need.items()):
        problems.append("a number was changed or removed")
    for block in CODE_FENCE.findall(original):
        if block not in rewritten:
            problems.append("a code block was changed")
            break
    lower = rewritten.lower()
    missing = [t for t in _key_terms(original) if t.lower() not in lower]
    if missing:
        problems.append("key terms were dropped: " + ", ".join(sorted(missing)[:5]))
    return problems


def compress_aggressive(text, count_fn, context_json=None):
    balanced = compress_prompt(text, count_fn, context_json=context_json, mode="balanced")
    if not text or not text.strip():
        return {**balanced, "mode": "aggressive", "fallback": False}

    def fallback(why):
        out = dict(balanced)
        out["mode"] = "aggressive"
        out["fallback"] = True
        out["summary"] = (
            f"AI rewrite not used ({why}). Showing the Balanced result instead. "
            + balanced["summary"]
        )
        return out

    if not os.getenv("GOOGLE_API_KEY", "").strip():
        return fallback("Gemini is not configured")
    if len(text) > MAX_PROMPT_CHARS:
        return fallback(f"prompt is longer than {MAX_PROMPT_CHARS:,} characters")

    try:
        model = genai.GenerativeModel(REWRITE_MODEL)
        resp = model.generate_content(INSTRUCTION + text, generation_config={"temperature": 0})
        rewritten = (resp.text or "").strip()
    except Exception as e:
        logger.warning("Gemini rewrite failed: %s", e)
        return fallback("Gemini request failed")

    if not rewritten:
        return fallback("Gemini returned nothing")

    problems = _check(text, rewritten)
    if problems:
        return fallback("; ".join(problems))

    raw = balanced["raw_tokens"]
    new = count_fn(rewritten)
    if new >= balanced["compressed_tokens"]:
        return fallback("the rewrite was not shorter than Balanced")

    saved = raw - new
    percent = round(saved / raw * 100, 1) if raw else 0.0
    return {
        **balanced,
        "mode": "aggressive",
        "fallback": False,
        "compressed": rewritten,
        "compressed_tokens": new,
        "saved_tokens": saved,
        "percent": percent,
        "summary": (
            f"Gemini rewrote the prompt and saved {saved} token(s) ({percent}%). "
            "Numbers, code blocks, and key terms were checked and kept. Read it before using it."
        ),
    }