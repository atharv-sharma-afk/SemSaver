"""
FastAPI application — SemSaver Backend

Endpoints:
  POST /api/v1/upload        — ingest PDF/PPTX files (fully local pipeline)
  POST /api/v1/chat          — hybrid RAG query (local retrieval + Groq/Gemini generation)
  GET  /api/v1/status        — system status + FAISS chunk count
  GET  /api/v1/graph-summary — Neo4j concept & relationship counts
  GET  /api/v1/health        — health check (internal diagnostics)

Security:
  - API key authentication (X-Api-Key header) via security.verify_api_key
  - Rate limiting via slowapi decorators (5/min upload, 30/min chat)
  - File validation (type, size, filename sanitation) via security.validate_upload
  - Prompt injection guard via security.sanitize_query
  - Safe error responses (no raw stack traces)
"""
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core import security
from app.db import graph_store
from app.api.router import router as api_router

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
)
logger = logging.getLogger(__name__)

_limiter = security.get_limiter()

@asynccontextmanager
async def lifespan(app: FastAPI):
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    try:
        graph_store.create_indexes()
        logger.info('Neo4j indexes ready.')
    except Exception as e:
        logger.warning(f'Neo4j not available (graph features disabled): {e}')

    if not settings.API_KEY:
        logger.warning(
            'API_KEY is not set — authentication is DISABLED. '
            'Set API_KEY in .env before deploying to production.'
        )

    try:
        from app.services import embeddings
        embeddings._get_model()
        logger.info('Embedding model pre-loaded successfully.')
    except Exception as e:
        logger.warning(f'Failed to pre-load embedding model: {e}')

    if settings.RERANKER_ENABLED:
        try:
            from app.services import reranker
            reranker._get_reranker()
        except Exception as e:
            logger.warning(f'Failed to pre-load reranker: {e}')
    else:
        logger.info('Reranker disabled — skipping pre-load.')

    yield
    graph_store.close_driver()

app = FastAPI(
    title='SemSaver API',
    description='Syllabus-specific AI study assistant — Hybrid Graph + Vector RAG',
    version='3.0.0',
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

if _limiter is not None:
    try:
        from slowapi import _rate_limit_exceeded_handler
        from slowapi.errors import RateLimitExceeded
        app.state.limiter = _limiter
        app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    except ImportError:
        pass

app.include_router(api_router, prefix='/api/v1')
