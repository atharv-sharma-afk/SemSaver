from app.services.prompt_builder import (
    SYSTEM_PROMPT,
    USER_PROMPT_TEMPLATE,
    build_prompt,
    clean_source_name,
    order_chunks,
)


def test_prompt_constants_and_formatting():
    assert "You are a precise document assistant." in SYSTEM_PROMPT
    assert "I couldn't find this in the uploaded document." in SYSTEM_PROMPT
    assert "{context_block}" in USER_PROMPT_TEMPLATE
    assert "{query}" in USER_PROMPT_TEMPLATE


def test_build_prompt_orders_and_numbers_chunks():
    chunks = [
        {
            "chunk_id": "c1",
            "text": "Low score chunk",
            "source_file": "0123456789abcdef0123456789abcdef_notes.pdf",
            "page_number": 1,
            "similarity": 0.4,
        },
        {
            "chunk_id": "c2",
            "text": "High score chunk",
            "source_file": "0123456789abcdef0123456789abcdef_notes.pdf",
            "page_number": 2,
            "similarity": 0.9,
        },
    ]
    sys_prompt, user_prompt, injected = build_prompt(
        "What is RAG?", chunks, history=[{"role": "user", "text": "Hi"}]
    )
    assert sys_prompt == SYSTEM_PROMPT
    assert len(injected) == 2
    assert injected[0]["chunk_id"] == "c2"
    assert "[1] (Document: notes.pdf, Page: 2)" in user_prompt
    assert "[2] (Document: notes.pdf, Page: 1)" in user_prompt
    assert "Conversation History" in user_prompt  # short query triggers follow-up history


def test_build_prompt_skips_history_for_standalone_long_query():
    chunks = [
        {
            "chunk_id": "c1",
            "text": "Transformers use self-attention.",
            "source_file": "genai.pdf",
            "page_number": 3,
            "similarity": 0.85,
        }
    ]
    _, user_prompt, _ = build_prompt(
        "Explain how transformer self-attention works in large language models",
        chunks,
        history=[{"role": "user", "text": "Unrelated prior question"}],
    )
    assert "Conversation History" not in user_prompt


def test_clean_source_name():
    assert clean_source_name("ae65c1d38bdb4be8999311cb907b2faa_sample.pdf") == "sample.pdf"
    assert clean_source_name("plain.pdf") == "plain.pdf"
    assert len(order_chunks([])) == 0
