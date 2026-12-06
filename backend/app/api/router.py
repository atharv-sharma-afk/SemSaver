import asyncio
import logging
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, Request, UploadFile
from fastapi.responses import StreamingResponse

from app.core import security
from app.core.config import settings
from app.db import graph_store, vector_store
from app.models.schemas import (
    ChatRequest,
    ChatResponse,
    GraphSummaryResponse,
    StatusResponse,
    UploadResponse,
)
from app.services import chat, ingestion, retrieval
from app.services.prompt_builder import clean_source_name

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/health")
async def health():
    return {
        "status": "ok",
        "total_chunks": vector_store.get_total_chunks(),
        "embedding_model": settings.EMBEDDING_MODEL,
        "generation_model": (
            settings.GROQ_MODEL if settings.GROQ_API_KEY else settings.GENERATION_MODEL
        ),
        "auth_enabled": bool(settings.API_KEY),
    }


@router.get("/status", response_model=StatusResponse)
async def status():
    return StatusResponse(
        status="ok",
        total_chunks=vector_store.get_total_chunks(),
        embedding_model=settings.EMBEDDING_MODEL,
        generation_model=(
            settings.GROQ_MODEL if settings.GROQ_API_KEY else settings.GENERATION_MODEL
        ),
    )


@router.get("/graph-summary", response_model=GraphSummaryResponse)
async def graph_summary():
    try:
        summary = await asyncio.to_thread(graph_store.get_summary)
    except Exception as e:
        logger.warning(f"graph-summary failed: {e}")
        summary = {"concepts": 0, "relationships": 0}
    return GraphSummaryResponse(**summary)


@router.get("/documents")
async def list_documents():
    """Return summary metadata for documents currently indexed in FAISS."""
    all_meta = vector_store.get_all_metadata()
    docs: dict[str, dict] = {}
    for item in all_meta:
        src = item.get("source_file", "unknown")
        entry = docs.setdefault(
            src,
            {
                "source_file": src,
                "name": clean_source_name(src),
                "chunks": 0,
                "pages": set(),
            },
        )
        entry["chunks"] += 1
        if item.get("page_number"):
            entry["pages"].add(item["page_number"])

    result = []
    for entry in docs.values():
        result.append(
            {
                "source_file": entry["source_file"],
                "name": entry["name"],
                "chunks": entry["chunks"],
                "pages": len(entry["pages"]),
                "chunk_size": settings.CHUNK_SIZE,
                "chunk_overlap": settings.CHUNK_OVERLAP,
            }
        )
    return {"documents": result, "total_chunks": len(all_meta)}


@router.post("/upload", response_model=UploadResponse)
async def upload_files(
    request: Request,
    files: List[UploadFile] = File(...),
    _auth: None = Depends(security.verify_api_key),
):
    if not files:
        raise security.safe_error("No files provided.", 400)

    security.log_request(
        "/upload",
        extra={"file_count": len(files), "file_names": [f.filename for f in files]},
    )

    summaries = []
    saved_names = []

    for file in files:
        content = await security.validate_upload(file)
        original_name = file.filename or "upload"
        safe_name = security.sanitize_filename(original_name)
        dest = Path(settings.UPLOAD_DIR) / safe_name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(content)
        saved_names.append(safe_name)
        logger.info(f"Saved upload: {safe_name} ({len(content)} bytes)")

        try:
            summary = await asyncio.to_thread(ingestion.ingest_file, str(dest))
            summary["original_file"] = original_name
            summaries.append(summary)
        except Exception as e:
            logger.error(f"Ingestion failed for {safe_name}: {e}")
            summaries.append(
                {
                    "file": safe_name,
                    "original_file": original_name,
                    "error": "Ingestion failed. Check server logs.",
                }
            )

    return UploadResponse(
        message=f"Ingested {len(saved_names)} file(s).",
        files=saved_names,
        summaries=summaries,
    )


@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(
    request: Request,
    req: ChatRequest,
    _auth: None = Depends(security.verify_api_key),
):
    query = req.query.strip()
    if not query:
        raise security.safe_error("Query cannot be empty.", 400)

    query = security.sanitize_query(query)
    security.log_request("/chat")

    try:
        result = await asyncio.to_thread(retrieval.retrieve, query)
    except Exception as e:
        logger.error(f"Retrieval error: {e}")
        raise security.safe_error("Retrieval failed. Please try again.", 500)

    try:
        response = await asyncio.to_thread(
            chat.generate_answer, query, result, req.history
        )
    except Exception as e:
        logger.error(f"Generation error: {e}")
        raise security.safe_error("Answer generation failed. Please try again.", 500)

    return ChatResponse(**response)


@router.post("/chat/stream")
async def chat_stream_endpoint(
    request: Request,
    req: ChatRequest,
    _auth: None = Depends(security.verify_api_key),
):
    query = req.query.strip()
    if not query:
        raise security.safe_error("Query cannot be empty.", 400)

    query = security.sanitize_query(query)
    security.log_request("/chat/stream")

    try:
        result = await asyncio.to_thread(retrieval.retrieve, query)
    except Exception as e:
        logger.error(f"Retrieval error: {e}")
        raise security.safe_error("Retrieval failed. Please try again.", 500)

    return StreamingResponse(
        chat.stream_answer_sse(query, result, history=req.history),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
