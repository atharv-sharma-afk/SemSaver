<div align="center">
  <h1>🚀 SemSaver</h1>
  <p><strong>A Production-Grade Hybrid RAG Application for Academic Document Retrieval</strong></p>

  [![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
  [![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
  [![Neo4j](https://img.shields.io/badge/Neo4j-018bff?style=for-the-badge&logo=neo4j&logoColor=white)](https://neo4j.com/)
  [![Docker](https://img.shields.io/badge/Docker-2CA5E0?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
  [![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

</div>

---

## 📌 Problem Statement
Students and researchers spend countless hours manually searching through dense PDFs, lecture slides, and syllabi to find specific concepts or relationships. Standard keyword search is insufficient for complex academic queries, and generic LLMs hallucinate when asked about highly specific course materials.

## 💡 Motivation & Solution
**SemSaver** solves this by implementing a **Hybrid Retrieval-Augmented Generation (RAG)** system. By combining the semantic understanding of dense vector embeddings (FAISS) with the explicit relationship mapping of a Knowledge Graph (Neo4j), SemSaver provides highly accurate, hallucination-free answers based *strictly* on the uploaded documents.

---

## ✨ Features
- **Hybrid Retrieval Pipeline**: Combines FAISS (Vector DB) and Neo4j (Graph DB) for unparalleled retrieval precision.
- **Agentic Workflow**: Uses LangGraph to orchestrate complex query expansion, retrieval, and synthesis tasks.
- **Intelligent Chunking**: Semantic chunking with overlap via PyMuPDF ensures context isn't lost across page breaks.
- **Asynchronous FastAPI**: High-concurrency backend built on Starlette and Pydantic.
- **Dockerized**: Fully containerized environment using Docker Compose for 1-click deployments.

---

## 🏗️ Architecture

\\\mermaid
graph TD
    Client[React Frontend] -->|REST API| API[FastAPI Backend]
    API --> Ingestion[Ingestion Service]
    Ingestion --> OCR[PyMuPDF / OCR]
    OCR --> Embed[Local Embedding Model]
    Embed --> FAISS[(FAISS Vector Store)]
    OCR --> Extractor[KeyBERT]
    Extractor --> Neo4j[(Neo4j Graph DB)]
    
    API --> Retrieval[Retrieval Service]
    Retrieval -->|Vector Search| FAISS
    Retrieval -->|Graph Search| Neo4j
    Retrieval --> LLM[Groq LLaMA 3]
    LLM --> Client
\\\

---

## 🛠️ Technology Stack
- **Frontend**: React, TailwindCSS
- **Backend**: Python 3.11, FastAPI
- **AI/LLM**: LangGraph, Groq (LLaMA 3), sentence-transformers
- **Databases**: FAISS (Vector), Neo4j (Graph)
- **Infrastructure**: Docker, Docker Compose

---

## 🚀 Quick Start (Docker)

1. **Clone the repository**
   \\\ash
   git clone https://github.com/yourusername/semsaver.git
   cd semsaver
   \\\

2. **Configure Environment Variables**
   \\\ash
   cp .env.example .env
   # Edit .env and add your GROQ_API_KEY
   \\\

3. **Spin up the containers**
   \\\ash
   docker-compose up -d --build
   \\\

4. **Access the application**
   - Frontend: [http://localhost:3000](http://localhost:3000)
   - API Docs: [http://localhost:8001/docs](http://localhost:8001/docs)
   - Neo4j Browser: [http://localhost:7474](http://localhost:7474)

---

## 📂 Project Structure
\\\	ext
SemSaver/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI Routes
│   │   ├── core/         # Config & Security
│   │   ├── db/           # FAISS & Neo4j clients
│   │   ├── models/       # Pydantic Schemas
│   │   └── services/     # RAG, LLM, and Ingestion logic
│   ├── tests/            # Pytest test suite
│   ├── main.py           # Application Entrypoint
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   └── package.json
├── docs/                 # Extensive Architecture & API Documentation
├── docker-compose.yml
└── .env.example
\\\

---

## 📖 Documentation
For a deep dive into the architecture, deployment instructions, and API endpoints, please check the [docs/](docs/) directory:
- [Architecture](docs/Architecture.md)
- [Workflow](docs/Workflow.md)
- [API Endpoints](docs/API.md)
- [Deployment](docs/Deployment.md)
- [System Design Trade-offs](docs/SystemDesign.md)

---

## 📸 PPT Screenshot Generator

To generate high-resolution (`1440×900` @2x) presentation screenshots into `docs/screenshots/` (creating a sample PDF in `samples/` if missing):

```powershell
# 1. Install Playwright in backend/venv (first time only)
.\backend\venv\Scripts\pip.exe install playwright

# 2. Run the screenshot script (starts isolated backend + frontend automatically)
.\backend\venv\Scripts\python.exe scripts\capture_screenshots.py
```

Outputs saved to `docs/screenshots/`:
- `01_home.png` — empty dashboard
- `02_upload_document.png` — document uploaded
- `03_chunk_creation.png` — indexing summary & chunk previews
- `04_question_answer.png` — grounded structured answer
- `05_sources_chunks.png` — answer with Sources / Retrieved Chunks panel open

---

## 🤝 Contributing
Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Please read [Contributing.md](docs/Contributing.md) for details on our code of conduct and the process for submitting pull requests.

## 📄 License
This project is licensed under the MIT License.
