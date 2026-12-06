"""Optional server-side LLM adapter for the modules labelled "LLM optional".

Disabled unless LLM_PROVIDER and LLM_API_KEY are set. The key never leaves the server, inputs are
size-limited, and every call is audited. Only Anthropic's Messages API is wired in; other providers
can be added in `complete()`.
"""
from __future__ import annotations

import json
import urllib.error
import urllib.request

MAX_INPUT_CHARS = 8000

# Fixed task prompts: the client chooses a task, never the system prompt.
TASKS = {
    "plain_language_summary": "Rewrite the contract excerpt in plain English for a small-business owner in under 150 words. Do not give legal advice; say a lawyer must review it.",
    "tutor_rephrase": "Rephrase the lesson paragraph so a Level 200 student can understand it, in under 120 words, without adding facts that are not in the paragraph.",
    "course_outline_polish": "Improve the wording of these learning outcomes, keeping each one's verb and meaning.",
    "shop_assistant": "You are the Group 30 Marketplace assistant. Rewrite the drafted reply to the customer in a friendly tone in under 80 words, using only the order and product facts given. Do not add prices, dates or promises that are not in the facts.",
}


class LLMDisabled(RuntimeError):
    pass


class LLMError(RuntimeError):
    pass


def enabled(settings) -> bool:
    return bool(settings.llm_provider and settings.llm_api_key)


def complete(settings, task: str, text: str) -> str:  # pragma: no cover - needs network and a key
    if not enabled(settings):
        raise LLMDisabled("The optional LLM adapter is not configured; the platform uses its rule-based output.")
    if task not in TASKS:
        raise ValueError(f"Unknown task '{task}'")
    if not text or len(text) > MAX_INPUT_CHARS:
        raise ValueError(f"Text must be 1–{MAX_INPUT_CHARS} characters")
    if settings.llm_provider != "anthropic":
        raise LLMError(f"Provider '{settings.llm_provider}' is not supported")
    body = json.dumps({
        "model": settings.llm_model or "claude-haiku-5-5",
        "max_tokens": 400,
        "system": TASKS[task],
        "messages": [{"role": "user", "content": text}],
    }).encode()
    req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=body, method="POST", headers={
        "content-type": "application/json", "x-api-key": settings.llm_api_key, "anthropic-version": "2023-06-01"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.loads(r.read())
    except (urllib.error.URLError, TimeoutError) as e:
        raise LLMError("The LLM provider could not be reached") from e
    return "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text").strip()
