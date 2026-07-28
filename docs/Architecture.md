# SemSaver Architecture

## Overall System Architecture

SemSaver leverages a modern, decoupled architecture separating the React frontend from the FastAPI backend. It utilizes a hybrid retrieval approach (Vector + Graph) to achieve high-accuracy RAG (Retrieval-Augmented Generation).

`mermaid
graph TD
    Client[React Frontend] -->|REST API| API[FastAPI Backend]
    API -->|Auth| Security[Security Layer]
    Security --> Router[API Router]
    
    Router -->|Upload| Ingestion[Ingestion Service]
    Ingestion --> OCR[PyMuPDF / OCR]
    OCR --> Chunking[Semantic Chunking]
    Chunking --> Embed[Embedding Model]
    Embed --> FAISS[(FAISS Vector Store)]
    Chunking --> Extractor[Keyword Extractor]
    Extractor --> Neo4j[(Neo4j Graph DB)]
    
    Router -->|Chat| Retrieval[Retrieval Service]
    Retrieval -->|Vector Search| FAISS
    Retrieval -->|Graph Search| Neo4j
    Retrieval --> LLM[Groq / LLaMA 3]
    LLM --> Client
`

## Backend Architecture
- **FastAPI**: Handles high-concurrency requests with asynchronous endpoints.
- **LangGraph**: Orchestrates complex AI agent workflows.
- **FAISS**: Local, lightweight vector database for semantic search.
- **Neo4j**: Graph database for storing entity relationships, significantly improving complex reasoning tasks.

## RAG Pipeline (Hybrid)
1. **Semantic Search**: FAISS retrieves chunks based on dense vector similarity.
2. **Knowledge Graph Search**: Neo4j retrieves concepts mapped to the user query.
3. **Reranking**: A cross-encoder re-ranks the combined context to ensure only the most relevant chunks are sent to the LLM.

## Authentication (Future)
Future iterations will replace static API keys with OAuth2 + JWT tokens, managed via an identity provider (e.g., Auth0 or Clerk).
