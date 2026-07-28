# Interview Guide: SemSaver

Use this guide to prepare for AI Engineer and Backend Software Engineer interviews using this project as your flagship portfolio piece.

## Elevator Pitch
"SemSaver is a production-grade Hybrid RAG application I built to help students query their syllabus documents. It uses FastAPI for a highly concurrent backend, LangGraph for orchestration, and a hybrid vector-graph retrieval system utilizing FAISS and Neo4j. By combining dense vector embeddings with knowledge graph concepts extracted via KeyBERT, I significantly reduced LLM hallucinations and improved query relevance. The entire stack is dockerized and built with scalable software engineering practices."

## Key Technologies and "Why?"

### 1. FastAPI (Backend)
- **Why**: Asynchronous natively, built on Starlette and Pydantic. Perfect for I/O bound LLM and database calls.
- **Alternatives**: Flask (synchronous, slower), Django (too heavy for a microservice API).

### 2. Neo4j (Graph Database)
- **Why**: Captures relationships between academic concepts that vector similarity misses. Crucial for "multi-hop" reasoning.
- **Alternatives**: Amazon Neptune, ArangoDB.

### 3. LangGraph & RAG
- **Why**: LangGraph allows for cyclical, agentic workflows rather than simple linear chains (like LangChain's LCEL). This enables reflection and query expansion.

### 4. FAISS (Vector Store)
- **Why**: Extremely fast, local, in-memory vector database. Avoids network latency and cost of cloud providers like Pinecone during development.
- **Scalability**: For production at massive scale, would migrate to Milvus or Qdrant.

## Potential Interview Questions & Answers

**Q: How did you handle document chunking?**
A: I used semantic chunking with overlap. Standard fixed-size chunking often splits sentences or paragraphs, losing context. I used PyMuPDF to extract text cleanly, then chunked by paragraph/sentence boundaries, ensuring a 10-15% overlap so context bridging is maintained.

**Q: Why a Hybrid approach (Graph + Vector)?**
A: Vector search (FAISS) is great for finding similar text (e.g., "What is photosynthesis?"). But it struggles with relational queries (e.g., "Which enzymes are involved in both the Krebs cycle and Glycolysis?"). Neo4j knowledge graphs map explicit relationships, so combining them yields the highest precision.

**Q: How would you scale this to 100,000 users?**
A: 
1. **Compute**: Deploy the FastAPI backend on Kubernetes (EKS) with Horizontal Pod Autoscaling based on CPU/Memory.
2. **Database**: Move from local FAISS to a distributed vector database like Qdrant or Pinecone. Use a managed Neo4j AuraDB cluster.
3. **Caching**: Implement Redis for semantic caching (caching exact or highly similar LLM responses to avoid re-generating).
4. **Async Tasks**: Offload document ingestion (OCR & Embedding) to Celery/RabbitMQ workers so it doesn't block the API web server.
