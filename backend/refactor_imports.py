import os
import re

mapping = {
    'import config': 'from app.core import config',
    'from config import': 'from app.core.config import',
    'import security': 'from app.core import security',
    'from security import': 'from app.core.security import',
    'import vector_store': 'from app.db import vector_store',
    'from vector_store import': 'from app.db.vector_store import',
    'import graph_store': 'from app.db import graph_store',
    'from graph_store import': 'from app.db.graph_store import',
    'import chat': 'from app.services import chat',
    'from chat import': 'from app.services.chat import',
    'import chunking': 'from app.services import chunking',
    'from chunking import': 'from app.services.chunking import',
    'import embeddings': 'from app.services import embeddings',
    'from embeddings import': 'from app.services.embeddings import',
    'import extraction': 'from app.services import extraction',
    'from extraction import': 'from app.services.extraction import',
    'import ingestion': 'from app.services import ingestion',
    'from ingestion import': 'from app.services.ingestion import',
    'import keyword_extraction': 'from app.services import keyword_extraction',
    'from keyword_extraction import': 'from app.services.keyword_extraction import',
    'import keywords': 'from app.services import keywords',
    'from keywords import': 'from app.services.keywords import',
    'import prompt_builder': 'from app.services import prompt_builder',
    'from prompt_builder import': 'from app.services.prompt_builder import',
    'import query_expander': 'from app.services import query_expander',
    'from query_expander import': 'from app.services.query_expander import',
    'import reranker': 'from app.services import reranker',
    'from reranker import': 'from app.services.reranker import',
    'import retrieval': 'from app.services import retrieval',
    'from retrieval import': 'from app.services.retrieval import',
}

def process_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    new_content = content
    for old, new in mapping.items():
        pattern = r'^' + re.escape(old) + r'\b'
        new_content = re.sub(pattern, new, new_content, flags=re.MULTILINE)
        
    if new_content != content:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f'Updated {path}')

for root, _, files in os.walk('app'):
    for file in files:
        if file.endswith('.py'):
            process_file(os.path.join(root, file))

process_file('main.py')
