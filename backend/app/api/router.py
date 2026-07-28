import logging
import asyncio
from typing import List
from fastapi import APIRouter, Depends, File, Request, UploadFile
from pathlib import Path

from app.core.config import settings
from app.core import security
from app.db import graph_store, vector_store
from app.services import ingestion, chat, retrieval
from app.models.schemas import ChatRequest, ChatResponse, UploadResponse, StatusResponse, GraphSummaryResponse

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get('/health')
async def health():
    return {
        'status': 'ok',
        'total_chunks': vector_store.get_total_chunks(),
        'embedding_model': settings.EMBEDDING_MODEL,
        'generation_model': (
            settings.GROQ_MODEL if settings.GROQ_API_KEY else settings.GENERATION_MODEL
        ),
        'auth_enabled': bool(settings.API_KEY),
    }

@router.get('/status', response_model=StatusResponse)
async def status():
    return StatusResponse(
        status='ok',
        total_chunks=vector_store.get_total_chunks(),
        embedding_model=settings.EMBEDDING_MODEL,
        generation_model=(
            settings.GROQ_MODEL if settings.GROQ_API_KEY else settings.GENERATION_MODEL
        ),
    )

@router.get('/graph-summary', response_model=GraphSummaryResponse)
async def graph_summary():
    try:
        summary = await asyncio.to_thread(graph_store.get_summary)
    except Exception as e:
        logger.warning(f'graph-summary failed: {e}')
        summary = {'concepts': 0, 'relationships': 0}
    return GraphSummaryResponse(**summary)

@router.post('/upload', response_model=UploadResponse)
async def upload_files(
    request: Request,
    files: List[UploadFile] = File(...),
    _auth: None = Depends(security.verify_api_key),
):
    if not files:
        raise security.safe_error('No files provided.', 400)

    security.log_request(
        '/upload',
        extra={'file_count': len(files), 'file_names': [f.filename for f in files]},
    )

    summaries = []
    saved_names = []

    for file in files:
        content = await security.validate_upload(file)
        safe_name = security.sanitize_filename(file.filename or 'upload')
        dest = Path(settings.UPLOAD_DIR) / safe_name
        dest.write_bytes(content)
        saved_names.append(safe_name)
        logger.info(f'Saved upload: {safe_name} ({len(content)} bytes)')

        try:
            summary = ingestion.ingest_file(str(dest))
            summaries.append(summary)
        except Exception as e:
            logger.error(f'Ingestion failed for {safe_name}: {e}')
            summaries.append({
                'file': safe_name,
                'error': 'Ingestion failed. Check server logs.',
            })

    return UploadResponse(
        message=f'Ingested {len(saved_names)} file(s).',
        files=saved_names,
        summaries=summaries,
    )

@router.post('/chat', response_model=ChatResponse)
async def chat_endpoint(
    request: Request,
    req: ChatRequest,
    _auth: None = Depends(security.verify_api_key),
):
    query = req.query.strip()
    if not query:
        raise security.safe_error('Query cannot be empty.', 400)

    query = security.sanitize_query(query)
    security.log_request('/chat')

    try:
        result = await asyncio.to_thread(retrieval.retrieve, query)
    except Exception as e:
        logger.error(f'Retrieval error: {e}')
        raise security.safe_error('Retrieval failed. Please try again.', 500)

    try:
        response = await asyncio.to_thread(chat.generate_answer, query, result)
    except Exception as e:
        logger.error(f'Generation error: {e}')
        raise security.safe_error('Answer generation failed. Please try again.', 500)

    return ChatResponse(**response)
