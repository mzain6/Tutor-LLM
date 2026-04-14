const fileInput = document.getElementById('syllabus');
const uploadBtn = document.getElementById('uploadBtn');
const uploadStatus = document.getElementById('uploadStatus');
const messagesEl = document.getElementById('messages');
const chatForm = document.getElementById('chatForm');
const questionInput = document.getElementById('question');
const sendBtn = document.getElementById('sendBtn');

let sessionId = '';

function addMessage(role, text) {
  const item = document.createElement('div');
  item.className = 'msg';
  item.innerHTML = `<strong>${role}:</strong> ${text}`;
  messagesEl.appendChild(item);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

uploadBtn.addEventListener('click', async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) {
    uploadStatus.className = 'error';
    uploadStatus.textContent = 'Please select a file first.';
    return;
  }

  uploadBtn.disabled = true;
  uploadStatus.className = 'muted';
  uploadStatus.textContent = 'Uploading...';

  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Upload failed');
    }

    const data = await response.json();
    sessionId = data.session_id;
    questionInput.disabled = false;
    sendBtn.disabled = false;
    questionInput.placeholder = 'Ask a question about your syllabus';

    uploadStatus.className = 'ok';
    uploadStatus.textContent = 'Upload complete. You can now ask questions.';
    addMessage('Assistant', `Uploaded "${file.name}". Ask your first question.`);
  } catch (error) {
    uploadStatus.className = 'error';
    uploadStatus.textContent = 'Upload failed. Please try again.';
  } finally {
    uploadBtn.disabled = false;
  }
});

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const question = questionInput.value.trim();
  if (!question || !sessionId) {
    return;
  }

  addMessage('You', question);
  questionInput.value = '';
  questionInput.disabled = true;
  sendBtn.disabled = true;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, question }),
    });

    if (!response.ok) {
      throw new Error('Chat failed');
    }

    const data = await response.json();
    addMessage('Assistant', data.answer);
  } catch (error) {
    addMessage('Assistant', 'Sorry, something went wrong. Please try again.');
  } finally {
    questionInput.disabled = false;
    sendBtn.disabled = false;
    questionInput.focus();
  }
});
