from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import shutil
import os
import tempfile
from pathlib import Path


def get_rag_functions():
    # Import lazily so the API can still boot if optional native deps fail at startup.
    from rag_pipeline import process_document, answer_question
    return process_document, answer_question

app = FastAPI(title="Syllabus QA API")

# Enable CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with specific frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    session_id: str
    question: str

@app.post("/upload")
async def upload_syllabus(file: UploadFile = File(...)):
    if not file.filename.endswith(('.pdf', '.txt')):
        raise HTTPException(status_code=400, detail="Only PDF and TXT files are supported.")
    
    try:
        process_document, _ = get_rag_functions()

        # Save uploaded file temporarily
        suffix = os.path.splitext(file.filename)[1]
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
            shutil.copyfileobj(file.file, temp_file)
            temp_path = temp_file.name
            
        # Process the document and get a session/collection ID
        session_id = process_document(temp_path, file.filename)
        
        # Clean up temp file
        os.remove(temp_path)
        
        return {"message": "Syllabus processed and indexed successfully.", "session_id": session_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing document: {str(e)}")

@app.post("/chat")
async def chat(request: QuestionRequest):
    try:
        _, answer_question = get_rag_functions()
        answer = answer_question(request.session_id, request.question)
        return {"answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating answer: {str(e)}")


# Serve frontend from FastAPI so Vite is optional.
project_root = Path(__file__).resolve().parent.parent
dist_dir = project_root / "frontend" / "dist"
source_static_dir = project_root / "frontend"

if dist_dir.exists():
    app.mount("/", StaticFiles(directory=str(dist_dir), html=True), name="frontend")
elif source_static_dir.exists():
    app.mount("/", StaticFiles(directory=str(source_static_dir), html=True), name="frontend")
