# Syllabus AI Tutor

A full-stack RAG (Retrieval-Augmented Generation) application that lets you upload course syllabi and chat with an open-source AI about them.

## Architecture
- **Backend**: Python, FastAPI, LangChain, ChromaDB (Vector Store), HuggingFace (Embeddings)
- **Frontend**: React, Vite, TailwindCSS
- **LLM Engine**: Ollama (Running locally with `llama3.2`)

## Prerequisites
1. **Python 3.9+** installed.
2. **Node.js** installed.
3. **Ollama**: You must install Ollama from [ollama.com](https://ollama.com/) to run the open-source model locally.

## Setup & Running the Application

This project requires three terminals to run: Ollama, the Backend, and the Frontend.

### 1. Start Ollama (Open Source LLM)
Open a terminal and run the following command to download and start the Llama 3.2 model:
```bash
ollama run llama3.2
```
*Keep this terminal open. The first time you run this, it will download the model weights (a few gigabytes).*

### 2. Start the Backend
Open a new terminal, navigate to the `backend` folder, activate the virtual environment, and start the FastAPI server:
```powershell
# Navigate to backend
cd backend

# Activate virtual environment (Windows)
.\venv\Scripts\activate
# (On Mac/Linux, use: source venv/bin/activate)

# Run the backend server
uvicorn main:app --reload
```
*The backend API will run on `http://localhost:8000`.*

### 3. Start the Frontend
Open a third terminal, navigate to the `frontend` folder, and start the Vite development server:
```powershell
# Navigate to frontend
cd frontend

# Run the React app
npm run dev
```

### 4. Using the App
Open your browser and navigate to `http://localhost:5173`. 
1. Upload a PDF or Text syllabus.
2. Wait a few seconds for the document to be processed and indexed locally.
3. Start asking questions! "When is the midterm?", "What is the late policy?", etc.

## Data Privacy
All data processing, vector embeddings, and LLM generation happen **100% locally** on your machine. No data is sent to external APIs like OpenAI or Google.
