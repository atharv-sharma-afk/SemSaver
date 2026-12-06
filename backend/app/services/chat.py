"""
Chat module: LLM answer generation and token streaming.

Priority:
  1. OpenAI (if OPENAI_API_KEY is set)
  2. Groq   (if GROQ_API_KEY is set)
  3. Gemini (if GEMINI_API_KEY is set)

Prompt construction is delegated to prompt_builder.py.
"""
import json
import logging
import time
from statistics import mean
from typing import Iterator

from app.core.config import settings
from app.services.prompt_builder import build_prompt, clean_source_name

logger = logging.getLogger(__name__)

_FALLBACK_NOT_FOUND = "I couldn't find this in the uploaded document."

# ── Lazy clients ──────────────────────────────────────────────────────────────
_groq_client = None
_gemini_client = None
_openai_client = None


def _get_groq():
    global _groq_client
    if _groq_client is None:
        from groq import Groq
        _groq_client = Groq(api_key=settings.GROQ_API_KEY, timeout=15.0)
    return _groq_client


def _get_gemini():
    global _gemini_client
    if _gemini_client is None:
        try:
            from google import genai
            _gemini_client = genai.Client(api_key=settings.GEMINI_API_KEY)
        except ImportError:
            import google.generativeai as genai
            genai.configure(api_key=settings.GEMINI_API_KEY)
            _gemini_client = genai.GenerativeModel(settings.GENERATION_MODEL)
    return _gemini_client


def _get_openai():
    global _openai_client
    if _openai_client is None:
        from openai import OpenAI
        _openai_client = OpenAI(api_key=settings.OPENAI_API_KEY, timeout=15.0)
    return _openai_client


# ── Non-streaming provider calls ──────────────────────────────────────────────

def _call_openai(system_prompt: str, user_prompt: str) -> str:
    client = _get_openai()
    resp = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=settings.LLM_TEMPERATURE,
        max_tokens=1024,
    )
    return resp.choices[0].message.content.strip()


def _call_groq(system_prompt: str, user_prompt: str) -> str:
    client = _get_groq()
    resp = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=settings.LLM_TEMPERATURE,
        max_tokens=1024,
    )
    return resp.choices[0].message.content.strip()


def _call_gemini(system_prompt: str, user_prompt: str) -> str:
    client = _get_gemini()
    if hasattr(client, "models"):
        resp = client.models.generate_content(
            model=settings.GENERATION_MODEL,
            contents=user_prompt,
            config={
                "http_options": {"timeout": 20000},
                "system_instruction": system_prompt,
                "temperature": settings.LLM_TEMPERATURE,
                "max_output_tokens": 1024,
            },
        )
        return (resp.text or "").strip()

    prompt = f"{system_prompt}\n\n{user_prompt}"
    resp = client.generate_content(
        prompt,
        generation_config={
            "temperature": settings.LLM_TEMPERATURE,
            "max_output_tokens": 1024,
        },
        request_options={"timeout": 20.0},
    )
    return (resp.text or "").strip()


# ── Streaming provider calls ──────────────────────────────────────────────────

def _stream_openai(system_prompt: str, user_prompt: str) -> Iterator[str]:
    client = _get_openai()
    stream = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=settings.LLM_TEMPERATURE,
        max_tokens=1024,
        stream=True,
    )
    for event in stream:
        delta = event.choices[0].delta.content if event.choices else None
        if delta:
            yield delta


def _stream_groq(system_prompt: str, user_prompt: str) -> Iterator[str]:
    client = _get_groq()
    stream = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=settings.LLM_TEMPERATURE,
        max_tokens=1024,
        stream=True,
    )
    for event in stream:
        delta = event.choices[0].delta.content if event.choices else None
        if delta:
            yield delta


def _stream_gemini(system_prompt: str, user_prompt: str) -> Iterator[str]:
    client = _get_gemini()
    if hasattr(client, "models"):
        stream = client.models.generate_content_stream(
            model=settings.GENERATION_MODEL,
            contents=user_prompt,
            config={
                "http_options": {"timeout": 25000},
                "system_instruction": system_prompt,
                "temperature": settings.LLM_TEMPERATURE,
                "max_output_tokens": 1024,
            },
        )
        for chunk in stream:
            text = getattr(chunk, "text", None)
            if text:
                yield text
        return

    # Old SDK fallback
    yield _call_gemini(system_prompt, user_prompt)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _build_sources_payload(injected_chunks: list[dict]) -> tuple[list[dict], float]:
    """Format ordered chunks to match [1]..[N] citations in the answer."""
    sources: list[dict] = []
    for idx, c in enumerate(injected_chunks, start=1):
        raw_title = c.get("source_file") or c.get("file_name", "")
        if not raw_title:
            continue
        page = c.get("page_number") or c.get("page") or "?"
        content = (c.get("text_small") or c.get("text") or "").strip()
        score = float(c.get("similarity", 0.0))
        entry = {
            "chunk_num": idx,
            "title": clean_source_name(raw_title),
            "source_file": raw_title,
            "page": page,
            "content": content,
            "score": round(score, 4),
        }
        if "reranker_score" in c:
            entry["reranker_score"] = round(float(c["reranker_score"]), 4)
        sources.append(entry)

    confidence = (
        round(mean([c.get("similarity", 0.0) for c in injected_chunks]), 4)
        if injected_chunks
        else 0.0
    )
    return sources, confidence


# ── Public API ────────────────────────────────────────────────────────────────

def generate_answer(
    query: str,
    retrieval_result: dict,
    history: list[dict] | None = None,
) -> dict:
    """
    Generate the final answer from retrieval context.
    Priority: OpenAI -> Groq -> Gemini.
    """
    chunks: list[dict] = retrieval_result.get("chunks", [])
    graph_facts: str = retrieval_result.get("graph_facts", "")
    graph_path: list[str] = retrieval_result.get("graph_path", [])

    system_prompt, user_prompt, injected_chunks = build_prompt(
        query, chunks, graph_facts, history=history
    )
    sources, confidence = _build_sources_payload(injected_chunks)

    if not injected_chunks:
        return {
            "answer": _FALLBACK_NOT_FOUND,
            "sources": [],
            "confidence": 0.0,
            "graph_path": graph_path,
        }

    logger.info(
        f"System Prompt ~{len(system_prompt) // 4} tokens, "
        f"User Prompt ~{len(user_prompt) // 4} tokens, temp={settings.LLM_TEMPERATURE}"
    )

    answer: str | None = None

    if settings.OPENAI_API_KEY:
        t0 = time.time()
        try:
            logger.info("Calling OpenAI...")
            answer = _call_openai(system_prompt, user_prompt)
            logger.info(f"Answer generated via OpenAI in {time.time() - t0:.1f}s.")
        except Exception as e:
            logger.warning(f"OpenAI failed ({time.time() - t0:.1f}s): {e}")

    if answer is None and settings.GROQ_API_KEY:
        t0 = time.time()
        try:
            logger.info("Calling Groq...")
            answer = _call_groq(system_prompt, user_prompt)
            logger.info(f"Answer generated via Groq in {time.time() - t0:.1f}s.")
        except Exception as e:
            logger.warning(f"Groq failed ({time.time() - t0:.1f}s): {e}")

    if answer is None and settings.GEMINI_API_KEY:
        t0 = time.time()
        try:
            logger.info("Calling Gemini...")
            answer = _call_gemini(system_prompt, user_prompt)
            logger.info(f"Answer generated via Gemini in {time.time() - t0:.1f}s.")
        except Exception as e:
            logger.warning(f"Gemini failed ({time.time() - t0:.1f}s): {e}")

    if answer is None:
        answer = "No LLM available. Please check your API keys in backend/.env."

    return {
        "answer": answer,
        "sources": sources,
        "confidence": confidence,
        "graph_path": graph_path,
    }


def stream_answer_sse(
    query: str,
    retrieval_result: dict,
    history: list[dict] | None = None,
) -> Iterator[str]:
    """
    Yield Server-Sent Events (SSE) for glitch-free token streaming:
      1. meta  -> {sources, confidence, graph_path}
      2. token -> {text}
      3. done  -> {answer}
    """
    chunks: list[dict] = retrieval_result.get("chunks", [])
    graph_facts: str = retrieval_result.get("graph_facts", "")
    graph_path: list[str] = retrieval_result.get("graph_path", [])

    system_prompt, user_prompt, injected_chunks = build_prompt(
        query, chunks, graph_facts, history=history
    )
    sources, confidence = _build_sources_payload(injected_chunks)

    def _sse(payload: dict) -> str:
        return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"

    yield _sse({
        "type": "meta",
        "sources": sources,
        "confidence": confidence,
        "graph_path": graph_path,
    })

    if not injected_chunks:
        yield _sse({"type": "token", "text": _FALLBACK_NOT_FOUND})
        yield _sse({"type": "done", "answer": _FALLBACK_NOT_FOUND})
        return

    providers = []
    if settings.OPENAI_API_KEY:
        providers.append(("OpenAI", _stream_openai))
    if settings.GROQ_API_KEY:
        providers.append(("Groq", _stream_groq))
    if settings.GEMINI_API_KEY:
        providers.append(("Gemini", _stream_gemini))

    full_parts: list[str] = []
    for name, stream_fn in providers:
        emitted_any = False
        try:
            logger.info(f"Streaming via {name} (temp={settings.LLM_TEMPERATURE})...")
            for token in stream_fn(system_prompt, user_prompt):
                if token:
                    emitted_any = True
                    full_parts.append(token)
                    yield _sse({"type": "token", "text": token})
            if emitted_any:
                yield _sse({"type": "done", "answer": "".join(full_parts).strip()})
                return
        except Exception as e:
            logger.warning(f"{name} stream failed: {e}")
            if emitted_any:
                # Partial output already reached client; finalize cleanly.
                yield _sse({"type": "done", "answer": "".join(full_parts).strip()})
                return

    fallback = "No LLM available. Please check your API keys in backend/.env."
    yield _sse({"type": "token", "text": fallback})
    yield _sse({"type": "done", "answer": fallback})
