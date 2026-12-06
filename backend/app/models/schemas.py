from pydantic import BaseModel, Field
from typing import List, Optional

class ChatRequest(BaseModel):
    query: str
    history: List[dict] = Field(default_factory=list)

class ChatResponse(BaseModel):
    answer: str
    sources: List[dict]
    confidence: float
    graph_path: List[str]

class UploadResponse(BaseModel):
    message: str
    files: List[str]
    summaries: List[dict]

class StatusResponse(BaseModel):
    status: str
    total_chunks: int
    embedding_model: str
    generation_model: str

class GraphSummaryResponse(BaseModel):
    concepts: int
    relationships: int
