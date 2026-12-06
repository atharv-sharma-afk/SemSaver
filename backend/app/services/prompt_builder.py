"""
Prompt builder for SemSaver.

All prompt templates and formatting rules live in this single module so they
can be edited and unit-tested independently of the LLM client layer.
"""
import logging
import re

logger = logging.getLogger(__name__)

# ── Single-source Prompt Constants ────────────────────────────────────────────

SYSTEM_PROMPT = """You are a precise document assistant. Answer ONLY using the provided context chunks.
Rules:
- If the answer is not in the context, say: 'I couldn't find this in the uploaded document.' Do not guess.
- Be concise and well structured. Use this format in Markdown:
  **Answer:** 1-2 sentence direct answer.
  **Explanation:** short paragraph or 3-5 bullet points.
  **Key Points:** bullets, only if useful.
  **Sources:** cite chunks as [1], [2] with page/section when available.
- Use simple language, no filler, no repeating the question.
- For code or formulas, use fenced code blocks."""

# Backward-compatible alias
SYSTEM_INSTRUCTION = SYSTEM_PROMPT

USER_PROMPT_TEMPLATE = """{history_section}{graph_section}Context Chunks:
{context_block}

Question: {query}"""

# Character budget for injected context (~5k tokens)
_MAX_CONTEXT_CHARS = 20_000

_FOLLOWUP_PATTERN = re.compile(
    r"\b(it|its|this|that|these|those|they|them|their|he|she|above|previous|"
    r"more|elaborate|example|examples|explain further|clarify|why|how does|"
    r"what about|tell me more|expand)\b",
    re.IGNORECASE,
)


def clean_source_name(name: str) -> str:
    """Strip the 32-hex UUID upload prefix if present for cleaner citations."""
    if not name:
        return "unknown_source"
    return re.sub(r"^[0-9a-f]{32}_", "", name)


def order_chunks(chunks: list[dict]) -> list[dict]:
    """
    Deterministically order retrieved chunks by combined similarity + reranker
    score (descending) so prompt numbering [1], [2]... matches UI sources.
    """
    if not chunks:
        return []
    seen_ids: set[str] = set()
    unique: list[dict] = []
    for c in chunks:
        cid = c.get("chunk_id")
        if cid and cid in seen_ids:
            continue
        if cid:
            seen_ids.add(cid)
        unique.append(c)

    return sorted(
        unique,
        key=lambda x: x.get("reranker_score", 0.0) + x.get("similarity", 0.0),
        reverse=True,
    )


def _should_include_history(query: str, history: list[dict] | None) -> bool:
    """Include recent chat history only when the query looks like a follow-up."""
    if not history:
        return False
    words = query.strip().split()
    if len(words) <= 6:
        return True
    return bool(_FOLLOWUP_PATTERN.search(query))


def _format_history_section(query: str, history: list[dict] | None) -> str:
    if not _should_include_history(query, history):
        return ""
    recent = [
        m for m in (history or [])
        if m.get("role") in ("user", "assistant") and str(m.get("text", "")).strip()
    ][-4:]
    if not recent:
        return ""
    lines = ["Conversation History (only for resolving follow-up references; facts must come ONLY from Context Chunks):"]
    for m in recent:
        role_label = "User" if m["role"] == "user" else "Assistant"
        snippet = str(m["text"]).strip().replace("\n", " ")[:240]
        lines.append(f"- {role_label}: {snippet}")
    lines.append("")
    return "\n".join(lines) + "\n"


def build_prompt(
    query: str,
    chunks: list[dict],
    graph_facts: str = "",
    history: list[dict] | None = None,
) -> tuple[str, str, list[dict]]:
    """
    Build the full LLM prompt and return the ordered chunks actually injected.

    Returns:
        system_prompt: Structured grounding instructions.
        user_prompt: Numbered context chunks [1], [2]... followed by the question.
        injected_chunks: Ordered list of chunks matching [1]..[N] in the prompt.
    """
    ordered = order_chunks(chunks)
    chunk_blocks: list[str] = []
    injected_chunks: list[dict] = []
    context_chars = 0

    for chunk in ordered:
        raw_source = chunk.get("source_file") or chunk.get("file_name", "unknown_source")
        source = clean_source_name(raw_source)
        page = chunk.get("page_number") or chunk.get("page") or "?"
        text = (chunk.get("text") or chunk.get("text_small") or "").strip()

        if not text:
            logger.warning(f"Chunk from {source} is empty; skipping.")
            continue

        remaining = _MAX_CONTEXT_CHARS - context_chars
        if remaining <= 100:
            break
        if len(text) > remaining:
            text = text[:remaining] + "..."

        idx = len(injected_chunks) + 1
        chunk_blocks.append(f"[{idx}] (Document: {source}, Page: {page})\n{text}")
        injected_chunks.append(chunk)
        context_chars += len(text)

    if chunk_blocks:
        context_block = "\n\n".join(chunk_blocks)
        logger.info(
            f"Prompt builder: injected {len(injected_chunks)} chunks ({context_chars} chars)."
        )
    else:
        logger.warning("Prompt builder: no chunks provided.")
        context_block = "(No relevant context chunks found.)"

    history_section = _format_history_section(query, history)
    graph_section = f"Related Graph Context:\n{graph_facts.strip()}\n\n" if graph_facts.strip() else ""

    user_prompt = USER_PROMPT_TEMPLATE.format(
        history_section=history_section,
        graph_section=graph_section,
        context_block=context_block,
        query=query.strip(),
    )
    return SYSTEM_PROMPT, user_prompt, injected_chunks
