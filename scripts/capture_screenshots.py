r"""
Capture 1440x900 @2x PPT screenshots of the SemSaver RAG dashboard using Playwright.

Starts isolated backend + frontend test instances (so your local FAISS index is
never modified), creates a sample Gen AI PDF in /samples if missing, walks
through the full RAG flow, and saves screenshots to docs/screenshots/:
  01_home.png
  02_upload_document.png
  03_chunk_creation.png
  04_question_answer.png
  05_sources_chunks.png

Usage:
  cd c:\SemSaver
  .\backend\venv\Scripts\python.exe scripts\capture_screenshots.py
"""
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"
SAMPLES_DIR = ROOT_DIR / "samples"
SCREENSHOTS_DIR = ROOT_DIR / "docs" / "screenshots"
SAMPLE_PDF = SAMPLES_DIR / "genai_rag_overview.pdf"

BACKEND_PORT = 8011
FRONTEND_PORT = 3011


def ensure_sample_pdf(pdf_path: Path) -> Path:
    """Create a multi-page Generative AI & RAG sample PDF if missing."""
    if pdf_path.exists():
        return pdf_path

    pdf_path.parent.mkdir(parents=True, exist_ok=True)

    # Import PyMuPDF from backend venv or current interpreter
    import fitz

    pages_content = [
        (
            "Generative Artificial Intelligence & RAG Overview",
            [
                "1. Introduction to Generative AI",
                (
                    "Generative Artificial Intelligence (GenAI) refers to machine learning models "
                    "capable of producing novel text, code, images, audio, and structured outputs "
                    "rather than merely classifying existing inputs. Modern text-based GenAI is "
                    "powered by Large Language Models (LLMs) built on the Transformer architecture."
                ),
                (
                    "Transformers replace sequential recurrent layers with Multi-Head Self-Attention, "
                    "allowing models to capture long-range dependencies in parallel across tokens. "
                    "Scaled dot-product attention computes relevance weights between Queries (Q), "
                    "Keys (K), and Values (V) using: Attention(Q, K, V) = softmax((Q * K^T) / sqrt(d_k)) * V."
                ),
            ],
        ),
        (
            "Retrieval-Augmented Generation (RAG) Architecture",
            [
                "2. Why Retrieval-Augmented Generation (RAG)?",
                (
                    "Standalone LLMs suffer from two core limitations: static training cutoffs and "
                    "hallucinations when asked about private or domain-specific documents. "
                    "Retrieval-Augmented Generation (RAG) resolves both issues by retrieving relevant "
                    "grounding passages from an external knowledge base before generating an answer."
                ),
                (
                    "A standard RAG pipeline has two phases: (1) Offline Ingestion - extracting text, "
                    "splitting documents into overlapping chunks, computing dense vector embeddings, "
                    "and storing them in a vector database such as FAISS; (2) Online Querying - "
                    "embedding the user question, retrieving top-k chunks, optionally reranking them "
                    "with a cross-encoder, and passing them as numbered context to the LLM."
                ),
            ],
        ),
        (
            "Document Chunking, Overlap, and Vector Indexing",
            [
                "3. Chunking Strategy and Overlap",
                (
                    "Chunking splits long documents into bounded passages (for example, 600 words per "
                    "chunk with 100 words of overlap). Chunk overlap preserves semantic continuity "
                    "across boundaries so definitions or multi-sentence explanations are not split "
                    "in half and lost during retrieval."
                ),
                (
                    "Each chunk is embedded into a normalized dense vector (such as 384-dimensional "
                    "BAAI/bge-small-en-v1.5 vectors) and indexed in FAISS using inner-product cosine "
                    "similarity. Metadata including chunk_id, source_file, page_number, and extracted "
                    "keywords is persisted in JSON (faiss_meta.json) alongside the binary FAISS index."
                ),
            ],
        ),
        (
            "Grounded Prompting, Reranking, and Citations",
            [
                "4. Grounded Generation and Evaluation",
                (
                    "To prevent hallucinations, the system prompt instructs the LLM to answer strictly "
                    "using the numbered context chunks [1], [2], ... and to respond with 'I couldn't "
                    "find this in the uploaded document.' when evidence is absent. Lower generation "
                    "temperatures (0.2 to 0.3) keep explanations deterministic while remaining readable."
                ),
                (
                    "Cross-encoder reranking (e.g., BAAI/bge-reranker-base) scores the query and each "
                    "candidate chunk jointly, improving top-k precision before prompt construction. "
                    "Exposing chunk numbers, page references, and similarity scores in the UI lets "
                    "users verify every claim directly against the original source material."
                ),
            ],
        ),
    ]

    doc = fitz.open()
    for title, paragraphs in pages_content:
        page = doc.new_page(width=595, height=842)
        y = 64
        page.insert_text((50, y), title, fontsize=16, fontname="helv")
        y += 32
        for para in paragraphs:
            rect = fitz.Rect(50, y, 545, y + 200)
            rc = page.insert_textbox(rect, para, fontsize=11.5, fontname="helv", lineheight=1.45)
            # Estimate consumed height cleanly
            lines = max(2, len(para) // 75 + 2)
            y += lines * 17 + 14

    doc.save(str(pdf_path))
    doc.close()
    print(f"Created sample PDF: {pdf_path}")
    return pdf_path


def wait_for_http(url: str, timeout: int = 90) -> None:
    deadline = time.time() + timeout
    last_err = None
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=3) as resp:
                if resp.status < 500:
                    return
        except Exception as exc:
            last_err = exc
        time.sleep(1.0)
    raise RuntimeError(f"Timed out waiting for {url}: {last_err}")


def kill_proc_tree(proc: subprocess.Popen) -> None:
    if proc is None or proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        os.killpg(os.getpgid(proc.pid), signal.SIGTERM)


def main() -> int:
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
    ensure_sample_pdf(SAMPLE_PDF)

    backend_python = BACKEND_DIR / "venv" / "Scripts" / "python.exe"
    if not backend_python.exists():
        backend_python = Path(sys.executable)

    tmp_dir = tempfile.TemporaryDirectory(prefix="semsaver_screenshots_")
    tmp_path = Path(tmp_dir.name)
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)

    backend_proc = None
    frontend_proc = None

    try:
        backend_env = os.environ.copy()
        backend_env.update(
            {
                "UPLOAD_DIR": str(upload_dir),
                "FAISS_INDEX_PATH": str(tmp_path / "faiss_index.bin"),
                "FAISS_META_PATH": str(tmp_path / "faiss_meta.json"),
                "ALLOWED_ORIGINS": (
                    f"http://localhost:{FRONTEND_PORT},http://127.0.0.1:{FRONTEND_PORT}"
                ),
            }
        )

        backend_log = open(tmp_path / "backend.log", "w", encoding="utf-8")
        frontend_log = open(tmp_path / "frontend.log", "w", encoding="utf-8")

        print(f"Starting isolated backend on port {BACKEND_PORT}...")
        backend_proc = subprocess.Popen(
            [
                str(backend_python),
                "-m",
                "uvicorn",
                "main:app",
                "--host",
                "127.0.0.1",
                "--port",
                str(BACKEND_PORT),
            ],
            cwd=str(BACKEND_DIR),
            env=backend_env,
            stdout=backend_log,
            stderr=subprocess.STDOUT,
        )

        frontend_env = os.environ.copy()
        frontend_env.update(
            {
                "BROWSER": "none",
                "PORT": str(FRONTEND_PORT),
                "REACT_APP_API_URL": f"http://127.0.0.1:{BACKEND_PORT}/api/v1",
            }
        )

        print(f"Starting frontend on port {FRONTEND_PORT}...")
        npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
        frontend_proc = subprocess.Popen(
            [npm_cmd, "start"],
            cwd=str(FRONTEND_DIR),
            env=frontend_env,
            stdout=frontend_log,
            stderr=subprocess.STDOUT,
        )

        wait_for_http(f"http://127.0.0.1:{BACKEND_PORT}/api/v1/health", timeout=120)
        wait_for_http(f"http://127.0.0.1:{FRONTEND_PORT}", timeout=120)
        print("Backend and frontend are ready.")

        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            try:
                browser = p.chromium.launch(channel="chrome", headless=True)
            except Exception:
                browser = p.chromium.launch(headless=True)

            context = browser.new_context(
                viewport={"width": 1440, "height": 900},
                device_scale_factor=2,
            )
            page = context.new_page()
            page.goto(f"http://127.0.0.1:{FRONTEND_PORT}", wait_until="networkidle")
            page.wait_for_timeout(600)

            # 1. Empty dashboard
            page.screenshot(path=str(SCREENSHOTS_DIR / "01_home.png"))
            print("Saved 01_home.png")

            # 2. Upload sample PDF
            page.set_input_files('[data-testid="file-input"]', str(SAMPLE_PDF))
            page.wait_for_selector('[data-testid="document-item"]', timeout=90000)
            page.wait_for_timeout(600)
            page.screenshot(path=str(SCREENSHOTS_DIR / "02_upload_document.png"))
            print("Saved 02_upload_document.png")

            # 3. Chunk creation / Indexing view
            page.click('text="View chunks →"')
            page.wait_for_selector('[data-testid="indexing-view"]', timeout=15000)
            page.wait_for_timeout(500)
            page.screenshot(path=str(SCREENSHOTS_DIR / "03_chunk_creation.png"))
            print("Saved 03_chunk_creation.png")

            # 4. Ask a question & wait for streaming to finish
            page.click('[data-testid="tab-chat"]')
            page.wait_for_selector('[data-testid="chat-input"]', timeout=10000)
            question = "What is Retrieval-Augmented Generation (RAG) and why is chunk overlap used?"
            page.fill('[data-testid="chat-input"]', question)
            page.click('[data-testid="send-button"]')

            # Wait for assistant message to finalize (streaming bubble disappears)
            page.wait_for_selector('[data-testid="assistant-message"]', timeout=90000)
            page.wait_for_function(
                "() => !document.querySelector('[data-testid=\"streaming-message\"]')",
                timeout=90000,
            )
            page.wait_for_timeout(500)
            page.screenshot(path=str(SCREENSHOTS_DIR / "04_question_answer.png"))
            print("Saved 04_question_answer.png")

            # 5. Open Sources / Retrieved Chunks panel
            page.click('[data-testid="toggle-sources-btn"]')
            page.wait_for_selector('[data-testid="sources-panel"]', timeout=10000)
            page.wait_for_timeout(500)
            page.screenshot(path=str(SCREENSHOTS_DIR / "05_sources_chunks.png"))
            print("Saved 05_sources_chunks.png")

            browser.close()

        print(f"All 5 screenshots saved in {SCREENSHOTS_DIR}")
        return 0
    finally:
        kill_proc_tree(frontend_proc)
        kill_proc_tree(backend_proc)
        for f in (locals().get("backend_log"), locals().get("frontend_log")):
            if f:
                try:
                    f.close()
                except Exception:
                    pass
        tmp_dir.cleanup()


if __name__ == "__main__":
    raise SystemExit(main())
