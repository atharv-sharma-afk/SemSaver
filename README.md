# SemSaver

SemSaver is an AI-powered study assistant designed for students to efficiently learn from their course materials. 

The system ingests unstructured documents (PDFs, PPTs, TXTs), extracts key concepts using NLP techniques, and builds a dual-store knowledge system:
- **Vector Database (FAISS)**: Stores semantic embeddings for fast and accurate document retrieval.
- **Graph Database (Neo4j)**: Stores extracted entities and maps the relationships between concepts for advanced reasoning.

Using a **Hybrid Graph-Vector RAG** (Retrieval-Augmented Generation) mechanism, SemSaver enables:
- Multi-hop reasoning (prerequisite chains and related concept graphs).
- Accurate, syllabus-aligned answers directly from your own materials.
- Context-aware response generation using top-tier LLMs (Groq Llama 3 or Gemini).

---

## 🏗️ Architecture

- **Frontend**: React + Tailwind CSS (Vite / Create React App). Sleek, dynamic, dark-mode UI.
- **Backend**: Python FastAPI.
- **AI/NLP**: 
  - Local Embeddings: `BAAI/bge-small-en-v1.5`
  - Local Reranker: `BAAI/bge-reranker-base`
  - Keyword Extraction: `KeyBERT` (`all-MiniLM-L6-v2`)
  - LLM Generation: `Groq` API (primary) / `Gemini` API (fallback)

---

## 🚀 Quickstart Guide

### 1. Backend Setup

Ensure you have Python 3.10+ installed.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

**Configure Environment:**
Copy `.env.example` to `backend/.env` and fill in the required keys.
- **GROQ_API_KEY**: Required for fast text generation.
- **NEO4J_PASSWORD**: Required for graph storage. Make sure Neo4j is running locally (or via AuraDB) and you have created the `semsaver` database.

**Run the Server:**
```powershell
# Run the FastAPI server on port 8001
uvicorn main:app --reload --host 0.0.0.0 --port 8001
```

### 2. Frontend Setup

Ensure you have Node.js installed.

```powershell
cd frontend
npm install

# Start the React development server
npm start
```
The frontend will start on `http://localhost:3000` (or `3001` if 3000 is occupied).

---

## 🛠️ Features

- **Course Material Upload**: Drag & drop UI for PDFs and PPTs (up to 50 MB).
- **Research Chat**: Ask conversational questions; the AI strictly uses your uploaded documents to answer.
- **Citations & Confidence**: Every answer includes clickable sources, page numbers, and an AI confidence score.
- **Knowledge Summary**: Real-time stats on chunk extraction, graph concepts, and relationships.

---

## 🔒 Security & CORS

The backend is configured to accept CORS from `localhost:3000` and `localhost:3001`. If you deploy the frontend elsewhere, remember to update `ALLOWED_ORIGINS` in `backend/.env`.

Never commit your `.env` files or API keys to version control!