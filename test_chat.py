import requests

url = "http://localhost:8000/chat"
session_id = "syllabus-7cc30081b88a4f0f87ad9b754591b241"
question = "What is the late policy?"

payload = {
    "session_id": session_id,
    "question": question
}

response = requests.post(url, json=payload)

print(f"Status Code: {response.status_code}")
print(f"Response: {response.json()}")
