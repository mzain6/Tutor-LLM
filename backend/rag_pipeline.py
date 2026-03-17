import os
import uuid
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_ollama import OllamaLLM, OllamaEmbeddings
from langchain_core.prompts import PromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser

# Persistent ChromaDB directory
DB_DIR = "./chroma_db"

# Ollama base URL (default local)
OLLAMA_BASE_URL = "http://localhost:11434"

# ---------------------------------------------------------------------------
# Lazy singletons — created on first use, not at import time.
# ---------------------------------------------------------------------------
_embeddings = None
_llm = None

def get_embeddings():
    global _embeddings
    if _embeddings is None:
        print("[RAG] Loading Ollama embeddings model (nomic-embed-text)...")
        _embeddings = OllamaEmbeddings(
            model="nomic-embed-text",
            base_url=OLLAMA_BASE_URL
        )
        print("[RAG] Embeddings model ready.")
    return _embeddings

def get_llm():
    global _llm
    if _llm is None:
        try:
            print("[RAG] Connecting to Ollama LLM (llama3)...")
            _llm = OllamaLLM(
                model="llama3.2",
                base_url=OLLAMA_BASE_URL,
                temperature=0.1
            )
            print("[RAG] Ollama LLM ready.")
        except Exception as e:
            print(f"[RAG] Warning: Could not initialize Ollama LLM: {e}")
            _llm = None
    return _llm


def process_document(file_path: str, filename: str) -> str:
    """
    Loads a document, chunks it, and stores it in ChromaDB using a unique session ID.
    Returns the session ID.
    """
    # 1. Load the document
    if filename.lower().endswith('.pdf'):
        loader = PyPDFLoader(file_path)
    else:
        loader = TextLoader(file_path, encoding='utf-8')

    docs = loader.load()

    # 2. Split into chunks
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        add_start_index=True
    )
    chunks = text_splitter.split_documents(docs)

    # Unique collection name (ChromaDB rules: 3-63 chars, alphanumeric + dash)
    session_id = f"syllabus-{uuid.uuid4().hex}"[:60]

    # 3. Store in Vector Database
    Chroma.from_documents(
        documents=chunks,
        embedding=get_embeddings(),
        persist_directory=DB_DIR,
        collection_name=session_id
    )

    return session_id


def answer_question(session_id: str, question: str) -> str:
    """
    Retrieves context from ChromaDB and generates an answer via Ollama.
    """
    llm = get_llm()
    if llm is None:
        return "Error: Ollama LLM could not be initialized. Make sure Ollama is running (ollama serve) and llama3 is pulled."

    # 1. Load the vector store for this session
    vectorstore = Chroma(
        persist_directory=DB_DIR,
        embedding_function=get_embeddings(),
        collection_name=session_id
    )

    # 2. Retriever
    retriever = vectorstore.as_retriever(search_kwargs={"k": 4})

    # 3. Prompt
    template = """You are a helpful teaching assistant. Use ONLY the following syllabus context to answer the student's question.
If the answer is not in the context, say "I could not find the answer to this in the uploaded syllabus."
Keep the answer concise and well-formatted.

Context:
{context}

Question: {question}

Answer:"""
    prompt = PromptTemplate.from_template(template)

    def format_docs(docs):
        return "\n\n".join(doc.page_content for doc in docs)

    # 4. RAG chain
    rag_chain = (
        {"context": retriever | format_docs, "question": RunnablePassthrough()}
        | prompt
        | llm
        | StrOutputParser()
    )

    return rag_chain.invoke(question)
