# SemSaver Workflows

## Document Ingestion Lifecycle

`	ext
User 
 ↓
Frontend (Upload Panel)
 ↓
FastAPI (/api/v1/upload)
 ↓
Security (Validate file type, size, sanitize name)
 ↓
PDF / PPTX Extraction (PyMuPDF / python-pptx)
 ↓
Semantic Chunking (Overlapping chunks to preserve context)
 ↓
Local Embeddings (all-MiniLM-L6-v2)
 ↓
Vector Storage (FAISS) + Graph Storage (Neo4j concept extraction via KeyBERT)
`

## Chat & Retrieval Workflow

`	ext
User Query
 ↓
Query Sanitization (Prevent prompt injection)
 ↓
Query Expansion (LLM rewrites query for better recall)
 ↓
Concurrent Retrieval (FAISS + Neo4j)
 ↓
Cross-Encoder Reranking
 ↓
Prompt Construction
 ↓
LLM Generation (Groq LLaMA-3)
 ↓
Response sent to User
`

## Error Handling
- All endpoints use structured exception handling to prevent exposing internal stack traces.
- Rate limiting prevents abuse.
- LLM fallbacks ensure the system remains operational if the primary provider (Groq) is down.
