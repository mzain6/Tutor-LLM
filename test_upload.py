import requests

url = "http://localhost:8000/upload"
file_path = r"c:\Users\Mzain\OneDrive\Desktop\Tutor_LLM\sample_syllabus.txt"

with open(file_path, "rb") as f:
    files = {"file": ( "sample_syllabus.txt", f, "text/plain")}
    response = requests.post(url, files=files)

print(f"Status Code: {response.status_code}")
res_json = response.json()
print(f"Response: {res_json}")
session_id = res_json.get("session_id")
if session_id:
    print(f"Testing chat with session_id: {session_id}")
    chat_payload = {"session_id": session_id, "question": "What is the grading policy?"}
    chat_res = requests.post("http://localhost:8000/chat", json=chat_payload)
    print(f"Chat Status: {chat_res.status_code}")
    print(f"Chat Response: {chat_res.json()}")
