import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, MessageSquare, Send, BookOpen, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import axios from 'axios';

function App() {
  const [file, setFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('idle'); // 'idle', 'uploading', 'success', 'error'
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    console.log("State updated:", { file: file?.name, uploadStatus, sessionId });
  }, [file, uploadStatus, sessionId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleFileChange = (e) => {
    console.log("File change event:", e.target.files);
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      console.log("Selected file:", selectedFile.name, selectedFile.size, selectedFile.type);
      setFile(selectedFile);
      setUploadStatus('idle');
    }
  };

  const handleUpload = async () => {
    console.log("handleUpload called. Current file:", file);
    if (!file) {
      console.warn("No file selected for upload.");
      return;
    }

    setUploadStatus('uploading');
    const formData = new FormData();
    formData.append('file', file);

    try {
      console.log("Sending POST request to /api/upload using fetch...");
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Upload failed with status ${response.status}`);
      }

      const data = await response.json();
      console.log("Upload successful:", data);
      setSessionId(data.session_id);
      setUploadStatus('success');
      setMessages([{
        role: 'assistant',
        content: `I've successfully read "${file.name}". What would you like to know about the syllabus?`
      }]);
    } catch (error) {
      console.error("Upload failed details:", error);
      setUploadStatus('error');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || !sessionId) return;

    const userMsg = inputMessage.trim();
    setInputMessage('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsTyping(true);

    try {
      console.log("Sending POST request to /api/chat using fetch...");
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          question: userMsg
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Chat failed with status ${response.status}`);
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer }]);
    } catch (error) {
      console.error("Chat error:", error);
      if (error.message.includes("429") || error.message.includes("Rate Limit") || error.message.includes("Quota")) {
        setMessages(prev => [...prev, { role: 'assistant', content: "I'm currently receiving too many requests (Google API Free Tier limit). Please wait about 30-60 seconds and ask me again!" }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error communicating with Gemini. Please try again or check the backend console." }]);
      }
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans selection:bg-indigo-500/30">
      <header className="sticky top-0 z-10 backdrop-blur-md bg-slate-900/80 border-b border-white/10 px-6 py-4 flex items-center gap-3">
        <div className="p-2 bg-indigo-500/20 rounded-xl ring-1 ring-indigo-500/50">
          <BookOpen className="w-6 h-6 text-indigo-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            Syllabus AI
          </h1>
          <p className="text-xs text-slate-400">Your personal teaching assistant</p>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 grid md:grid-cols-[350px_1fr] gap-8">
        <div className="flex flex-col gap-6">
          <div className="bg-slate-900 border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

            <div className="relative z-10">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-indigo-400" />
              Upload Syllabus
            </h2>

            <div className="space-y-4">
              <label
                className={`relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-300
                  ${file ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-slate-700 bg-slate-800/50 hover:bg-slate-800 hover:border-slate-600'}
                `}
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6 px-4 text-center">
                  {file ? (
                    <>
                      <BookOpen className="w-8 h-8 text-indigo-400 mb-2" />
                      <p className="text-sm text-slate-300 font-medium truncate max-w-[200px]">{file.name}</p>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                      <p className="text-sm text-slate-400"><span className="font-semibold text-indigo-400">Click to upload</span> or drag and drop</p>
                      <p className="text-xs text-slate-500 mt-1">PDF or TXT (MAX. 10MB)</p>
                    </>
                  )}
                </div>
                <input id="dropzone-file" type="file" className="hidden" accept=".pdf,.txt" onChange={handleFileChange} />
              </label>

              <button
                id="process-document-button"
                type="button"
                onClick={handleUpload}
                disabled={!file || uploadStatus === 'uploading' || uploadStatus === 'success'}
                className="w-full py-3 px-4 rounded-xl font-medium text-white transition-all duration-300 flex items-center justify-center gap-2
                  disabled:opacity-50 disabled:cursor-not-allowed
                  bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 shadow-lg shadow-indigo-500/20"
              >
                {uploadStatus === 'idle' && 'Process Document'}
                {uploadStatus === 'uploading' && <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>}
                {uploadStatus === 'success' && <><CheckCircle2 className="w-5 h-5" /> Ready to Chat</>}
                {uploadStatus === 'error' && <><AlertCircle className="w-5 h-5" /> Failed. Retry?</>}
              </button>
            </div>
          </div>
        </div>

          <div className="bg-slate-900/50 border border-white/5 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">How it works</h3>
            <ul className="text-sm text-slate-400 space-y-3">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs">1</span>
                Upload your course syllabus PDF.
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs">2</span>
                The local AI models will chunk and index it natively.
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs">3</span>
                Chat naturally to find assignments or class dates.
              </li>
            </ul>
          </div>
        </div>

        <div className="bg-slate-900 border border-white/5 rounded-2xl shadow-xl flex flex-col overflow-hidden h-[600px] md:h-auto">
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 custom-scrollbar">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                <MessageSquare className="w-16 h-16 text-slate-500 mb-4" />
                <h3 className="text-lg font-medium text-slate-300 mb-2">No active session</h3>
                <p className="text-sm text-slate-400 max-w-sm">Please upload and process a syllabus first to start asking questions.</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-5 py-4 ${msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-slate-800 border border-white/5 text-slate-200 rounded-tl-none'
                    }`}>
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))
            )}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-slate-800 border border-white/5 rounded-2xl rounded-tl-none px-5 py-4 flex flex-col gap-2 w-full max-w-[85%]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-slate-900/80 border-t border-white/5">
            <form onSubmit={handleSendMessage} className="relative flex items-center">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={sessionId ? "Ask about grades, late policy, or schedule..." : "Upload a syllabus first..."}
                disabled={!sessionId || isTyping}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-4 pl-5 pr-14 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={!sessionId || !inputMessage.trim() || isTyping}
                className="absolute right-2 p-2 rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
